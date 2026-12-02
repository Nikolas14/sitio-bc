# Sitio BC — Gestão de vendas e estoque de carnes

Sistema do **Beit Chabad Belém** para caixa e vendas, entrada de carga, cobrança, estoque, funcionários, contas a pagar, cadastros, catálogo de preços e projeções de envio.

## Módulos

### Vendas
- **Caixa / Venda** (`/mov/venda`): leitura de EAN-13 da balança, atalho F10, desconto por cliente, resumo por categoria (kg).
- **Entrada de Carga** (`/mov/entrada`): conferência de peso por bipagem.
- **Histórico** (`/transacoes`): recibo detalhado; excluir pede senha admin e estorna o estoque.
- **Catálogo** (`/lista_preco`): tabela de preços por categoria, pronta para impressão.
- **Pedidos** (`/pedidos`): impressão de pedidos a partir do cliente e do texto colado.

### Cobrança
- **Lista** (`/cobranca`): filtros por status e busca; na barra lateral, o total **A receber (em aberto)** — soma do saldo de todas as cobranças que não estão concluídas, sem depender dos filtros.
- **Gestão** (`/cobranca/[id]`): status `PENDENTE → ENVIADO → COBRADO → CONCLUIDO`, com trava de edição. Em cobrança pendente, a taxa por kg vem do cadastro do aeroporto do cliente. Pagamento parcial (o campo de valor zera após registrar), recibo em imagem.

### Estoque
- **Saldo** (`/estoque`) e **extrato por produto** (`/estoque/detalhado`). O saldo é derivado do livro `ESTOQUE_operation` (IN − OUT).
- **Conferência** (`/estoque/conferencia`): bipa etiquetas, compara com o saldo e lança ajuste (`AJUSTE`). Isopor fica fora da conferência.

### Projeções
- **Nova projeção** (`/projecao`), **lista** (`/projecao/lista`), **disponibilidade** (`/projecao/saldo`: estoque real × projetado) e **impressão de pedido** (`/projecao/imprimir`).

### Funcionários
- **Lista de chamada** (`/funcionarios/lista-chamada`): lista por semana, com frango e boi. Impressão de 26 linhas por página (A4).
- **Frequência / folha de pagamento** (`/funcionarios/frequencia`): falta ou presença por abate, diárias de frango e boi, extras, desconto de quem recebeu frango e relatório impresso.
- **Histórico** (`/funcionarios/historico`): semanas, abates e percentual de presença de cada pessoa.

### Contas a pagar
- **Boletos** (`/contas-pagar`): cadastro, vencimento, status em aberto ou pago, banco e data de pagamento.

### Cadastros
- **Produtos** (`/cadastro/produto`) e **clientes** (`/cadastro/cliente`): o aeroporto do cliente é escolhido num dropdown, a partir do cadastro de aeroportos.
- **Aeroportos** (`/cadastro/aeroporto`): nome no padrão `NOME (CÓDIGO)`, taxa por kg de cada um e quantidade de clientes. Não deixa excluir aeroporto com cliente vinculado.
- **Funcionários** (`/cadastro/funcionarios`): nome, grupo de abate, contato, CPF, RG e chave Pix.

### Configurações (`/configuracoes`)
- **Sistema**: listas de empresas e bancos dos boletos, dias para "vence em breve", desconto de quem recebeu frango e acréscimo por kg no frete.
- **Empresa**: nome e CNPJ que aparecem no recibo.
- Atalhos para os cadastros.

## Stack

- **Next.js 16.1** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** (via PostCSS) e CSS Modules por página
- **Supabase** (`@supabase/supabase-js`) como banco
- **lucide-react** (ícones), **html-to-image** (recibo em imagem), **xlsx** (planilhas)
- Toasts e modais próprios, sem bibliotecas de UI

## Como rodar

Pré-requisitos: Node 20+ e um projeto no Supabase.

```bash
npm install
```

Crie o arquivo `.env.local` na raiz. Ele está no `.gitignore`: nunca commite.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
ADMIN_PASSWORD=
```

| Variável | Onde usar | Observação |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + `.env.local` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + `.env.local` | Chave anon (pública por natureza) |
| `ADMIN_PASSWORD` | **somente servidor** (Vercel, sem expor ao browser) | Senha de administrador (ver abaixo) |

```bash
npm run dev     # http://localhost:3000
npm run lint    # ESLint
npx tsc --noEmit  # checagem de tipos
npm run build   # build de produção
npm run start   # serve o build
```

## Estrutura

```
app/            rotas (cada pasta é uma rota) + POST /api/admin/verify
components/     UI compartilhada (Toast, AdminPasswordModal, PageLayout, ...)
hooks/          dados no padrão useXxx() → dados + loading + error + refresh
utils/          regras e formatação (cobrança, aeroportos, configurações, diárias, boletos, ...)
types/          interfaces compartilhadas (ITransaction, ICustomer, IOperation, ...)
api/            supabase.ts — cliente único do Supabase
supabase/       scripts SQL (idempotentes) das alterações no banco
opencode/       contexto, regras e memória para agentes de IA
docs/           progresso e especificações por funcionalidade
```

## Banco (Supabase, projeto `estoque-sitio`)

| Tabela / view | Uso |
| --- | --- |
| `ESTOQUE_product` | produtos |
| `ESTOQUE_product_details` | descrição, peso aproximado da embalagem, imagem e disponibilidade de cada produto, usados no catálogo (**sem RLS**, ver segurança) |
| `ESTOQUE_transaction` | vendas (OUT) e entradas (IN), com status, pagamento, frete, imposto e cliente |
| `ESTOQUE_operation` | itens de cada transação, com `unit_price` congelado no lançamento |
| `ESTOQUE_customer` | clientes, aeroporto (nome do cadastro), desconto e dados de retirada |
| `ESTOQUE_aeroporto` | aeroportos (`nome` no padrão `NOME (CÓDIGO)`, `taxa_kg`) |
| `ESTOQUE_projection` | itens projetados por referência |
| `ESTOQUE_employee` | funcionários |
| `ESTOQUE_employee_attendance` | presença por funcionário e semana, por abate |
| `ESTOQUE_abate_day` | dias de abate da semana (frango e boi) |
| `ESTOQUE_boleto` | contas a pagar |
| `ESTOQUE_configuracao` | configurações do sistema (uma linha por chave, valor em jsonb) |
| `ESTOQUE_v_inventory_summary` | view de estoque consolidado |
| `ESTOQUE_v_estoque_vs_projecao` | view de estoque real × projetado |

Tabelas `kaparot`, `responsaveis` e `tzedacoin_*` existem no mesmo projeto, mas não são usadas por este repositório.

Alterações no banco ficam em `supabase/*.sql`, idempotentes, e são aplicadas no projeto.

## Senha admin

A verificação acontece **no servidor** (`POST /api/admin/verify`, comparação com `timingSafeEqual`). A senha nunca vai para o JavaScript do navegador.

Pedem senha: salvar e excluir cadastros (produtos, clientes, aeroportos e funcionários), salvar configurações, excluir transações e projeções, editar e excluir boletos, e aplicar a conferência de estoque.

> ⚠️ Nunca crie `NEXT_PUBLIC_ADMIN_PASSWORD`: o prefixo `NEXT_PUBLIC_` expõe o valor no bundle. Se existir essa variável na Vercel, apague-a.

## Convenções

- Interface em português; identificadores em inglês.
- Páginas `'use client'`; dados via hooks `useXxx()`.
- Erros: `error` nos hooks e toast na UI (`useToast()`). Sem `alert()`.
- `npm run lint` e `npx tsc --noEmit` limpos antes de commitar.
- Commits em conventional commits (`feat:`, `fix:`…), só quando o dono pedir.

## Segurança — pendente

- **RLS desligado em `ESTOQUE_product_details`.** Como a chave anon é pública, qualquer pessoa com ela consegue ler e alterar a tabela. Ativar o RLS sem políticas bloqueia a lista de preço, então precisa de políticas antes.
- As tabelas novas usam a mesma política aberta para `anon` e `authenticated` das demais.
- As escritas ainda partem do cliente com a chave anon. Falta mover venda, cobrança e estoque para **RPCs** transacionais no Postgres. Até lá, a senha admin é uma trava operacional, não uma proteção total.

## Documentação

- `README.md`: visão geral e como rodar.
- `opencode/contexto/AGENTS.md`: rotas, banco e convenções, para agentes de IA.
- `opencode/memoria/memoria.md`: estado atual, pendências e histórico de sessões.
- `docs/`: progresso e especificações de cada funcionalidade.
