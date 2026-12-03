# Sitio BC — Gestão de vendas e estoque de carnes

Sistema do **Beit Chabad Belém** para caixa/venda, entrada de carga, cobrança, estoque, cadastros, catálogo de preços e projeções de envio.

## Funcionalidades

- **Caixa / Venda** (`/mov/venda`) — leitura de código de barras EAN-13 de balança, atalho F10, desconto, resumo por categoria (kg)
- **Entrada de Carga** (`/mov/entrada`) — conferência de peso por bipagem
- **Histórico** (`/transacoes`) — recibo detalhado, quem lançou cada transação, exclusão com estorno de estoque (quem pode excluir)
- **Cobrança** (`/cobranca`) — status `PENDENTE → ENVIADO → COBRADO → CONCLUIDO`, trava de edição, pagamento parcial, recibo em imagem (`html-to-image`)
- **Estoque** (`/estoque`, `/estoque/detalhado`) — saldo geral e extrato por produto
- **Cadastros** (`/cadastro/produto`, `/cadastro/cliente`) — produtos e clientes; salvar/excluir exigem a permissão "pode excluir/editar"
- **Usuários** (`/usuarios`, só o master) — cadastro de usuários, telas liberadas e permissão de excluir/editar
- **Catálogo** (`/lista_preco`) — tabela de preços por categoria, pronta para impressão
- **Projeções** (`/projecao`, `/projecao/lista`, `/projecao/saldo`) — cargas projetadas e disponibilidade (estoque real × projetado)
- **Pedidos / Avisos** — impressão de pedidos e murais

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** + **lucide-react**
- **Supabase** (`@supabase/supabase-js`) como banco
- Toasts e modais próprios (sem libs extras)

## Como rodar

Pré-requisitos: Node 20+ e um projeto no Supabase.

```bash
npm install
```

Crie o arquivo `.env.local` na raiz (ele está no `.gitignore`, nunca commite):

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

| Variável | Onde usar | Observação |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + `.env.local` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + `.env.local` | Chave anon (pública por natureza) |
| `SUPABASE_SERVICE_ROLE_KEY` | **somente servidor** (Vercel, sem expor ao browser; nunca `NEXT_PUBLIC_`) | Usada só nas rotas de `/api/usuarios` para criar e trocar senha de usuários |

As variáveis `ADMIN_USER` e `ADMIN_PASSWORD` foram removidas: a senha de admin deu lugar ao login por usuário.

```bash
npm run dev     # http://localhost:3000
npm run lint    # ESLint — deve estar zerado
npm run build   # build de produção
npm run start   # serve o build
```

## Estrutura

```
app/            rotas (cada pasta é uma rota) + /api/auth (login/logout) + /api/usuarios (master)
components/     UI por módulo (Toast, ModalConfirmacao, InventoryCart, ...)
hooks/          dados no padrão useXxx() → dados + loading + error + refresh; useUsuario (quem está logado)
proxy.ts        barreira de todas as páginas: login, sessão de 15 dias, usuário ativo e telas
utils/          barcodeParser.ts, telas.ts (lista de telas), sessao.ts (regras de login), exigirMaster.ts
types/          IProduct, ITransaction, IOperation, ICustomer, IReceiptItem
api/            supabase.ts — cliente único do Supabase
supabase/       scripts SQL auxiliares
```

## Banco (Supabase)

| Tabela / view | Uso |
| --- | --- |
| `ESTOQUE_product` | produtos (`id`, `name`, `type`, `current_stock`, `price`, `weightAlt`) |
| `ESTOQUE_transaction` | transações IN/OUT (cliente, totais, status, pagamento) |
| `ESTOQUE_operation` | itens vinculados a `transaction_id` (`product_id`, `type`, `quant`) |
| `ESTOQUE_customer` | clientes e dados de retirada |
| `ESTOQUE_projection` | itens projetados (`reference`, `status`) |
| `ESTOQUE_v_inventory_summary` | view de estoque consolidado |
| `ESTOQUE_v_estoque_vs_projecao` | view estoque real × projetado |
| `ESTOQUE_usuario` | usuários do sistema: login, nome, telas liberadas, pode excluir/editar, ativo, master |

`ESTOQUE_transaction.usuario_id` é preenchido pelo banco com quem estava logado (`auth.uid()`). Transações antigas ficam sem usuário.

## Login e permissões

- **Login:** cada pessoa entra com usuário e senha. O login digitado vira um e-mail interno (`<usuario>@estoque.local`) no Supabase Auth; o usuário nunca vê esse e-mail. Maiúsculas e espaços no login são ignorados.
- **Sessão de 15 dias**, contados do login (não renova com o uso). Passou disso, a pessoa entra de novo. Não há "lembrar de mim".
- **Usuário desativado** (ativo = desmarcado) cai no login na próxima navegação. Usuário que existe no Auth mas não em `ESTOQUE_usuario` não entra.
- **Telas:** cada usuário vê só as telas marcadas. A lista de telas e suas rotas fica em `utils/telas.ts`. A página inicial mostra só os atalhos liberados.
- **Excluir/editar:** a permissão "pode excluir/editar" libera salvar e excluir nos cadastros, transações, projeções e contas a pagar. Exclusões pedem confirmação ("Tem certeza?"). Sem essa permissão, os botões não aparecem.
- **Master:** existe um único master, criado à mão (veja abaixo). Ele vê todas as telas e a tela de Usuários. Pela tela de Usuários, o master cria e desativa usuários e troca a senha de cada um; não consegue alterar o próprio cadastro, exceto a senha, nem criar outro master.

### Criar o master (primeira vez)

1. No painel do Supabase: **Authentication → Users → Add user**, e-mail `<login>@estoque.local`, senha escolhida, marcando *Auto Confirm User*.
2. No SQL Editor:

```sql
insert into "ESTOQUE_usuario" (id, login, nome, is_master)
select id, '<login>', '<nome>', true from auth.users where email = '<login>@estoque.local';
```

O índice `ESTOQUE_usuario_um_master` impede que exista um segundo master.

> ⚠️ Nunca crie `NEXT_PUBLIC_ADMIN_PASSWORD` nem outra variável com prefixo `NEXT_PUBLIC_` que contenha segredo: esse prefixo expõe o valor no bundle.

## Convenções

- UI em português; identificadores em inglês
- Páginas `'use client'`; dados via hooks `useXxx()`
- Erros: `error state` nos hooks + toast na UI (`useToast()`); sem `alert()`
- `npm run lint` + `npx tsc --noEmit` limpos antes de commitar
- Commits em conventional commits (`feat:`, `fix:`…)

## Segurança — pendente

As escritas ainda partem do cliente com a anon key, e as políticas de RLS das tabelas `ESTOQUE_*` continuam abertas. Falta: ativar **RLS** de verdade nas tabelas e mover venda/cobrança/estoque para **RPCs** transacionais no Postgres. Até lá, as telas e a permissão de excluir/editar são trava de uso, não proteção do banco: quem tem a chave anon consegue ler e gravar direto.
