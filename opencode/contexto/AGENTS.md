# AGENTS.md — Sitio BC

> Documentação/contexto para agentes de IA (opencode e afins).
> Esta pasta (`opencode/`) é o "cérebro" do projeto. Organização por tipo de documento:
> `contexto/` (este arquivo), `regras/` (checklist) e `memoria/` (histórico/estado).
> **NUNCA** colar segredos (URLs, chaves, senhas) aqui — só nomes de variáveis.

## Visão geral

Sistema de gestão de vendas e estoque de carnes do **Beit Chabad Belém**.
Dashboard com caixa/venda, entrada de carga, histórico de transações, cobrança,
estoque, cadastros, catálogo de preços, pedidos e projeções.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** (via `@tailwindcss/postcss`)
- **Supabase** (`@supabase/supabase-js`) — banco de dados
- **lucide-react** — ícones
- **html-to-image** — gerar recibo/imagem
- **xlsx** — planilhas
- Fontes **Geist** / **Geist Mono** via `next/font`
- ESLint 9 (`eslint-config-next`, core-web-vitals + typescript)

## Comandos

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Dev server (http://localhost:3000) |
| `npm run build` | Build de produção |
| `npm run start` | Serve o build (`next start`) |
| `npm run lint` | ESLint (sem `--fix`) — deve ficar zerado |
| `npx tsc --noEmit` | Checagem de tipos — deve ficar limpa |

Sempre rodar `npm run lint` + `npx tsc --noEmit` antes de finalizar/commitar.

## Estrutura

```
app/            rotas (App Router) — cada pasta é uma rota; page.tsx é client
  page.tsx        dashboard (menu de atalhos)
  mov/venda       caixa/venda
  mov/entrada     entrada de carga
  transacoes      histórico / recibos
  cobranca/       lista de cobranças
  cobranca/[id]   gestão de uma cobrança
  estoque/        estoque geral
  estoque/detalhado  extrato por produto
  cadastro/produto   CRUD produtos (exige permissão pode excluir/editar)
  cadastro/cliente   CRUD clientes (permissão pode excluir/editar para salvar/excluir)
  usuarios/       cadastro de usuários e permissões (só master)
  login/          tela de login
  lista_preco/    catálogo de preços (impressão/PDF)
  pedidos/        impressão de pedidos
  projecao/       nova projeção
  projecao/lista  lista de projeções (excluir exige permissão pode excluir/editar)
  projecao/saldo  disponibilidade (estoque real × projetado)
  api/auth/       login e logout (cookie de sessão de 15 dias)
  api/usuarios/  criar, listar e editar usuários (só master)
proxy.ts        barreira de todas as páginas (login, sessão, ativo, telas)
components/     UI compartilhada (Toast, ModalConfirmacao, InventoryCart, ...)
hooks/          hooks de dados no padrão useXxx(); useUsuario = quem está logado
utils/          barcodeParser.ts, telas.ts (lista de telas), sessao.ts, exigirMaster.ts
types/          interfaces compartilhadas (index.tsx)
api/            supabase.ts — cliente único do Supabase
supabase/       scripts SQL auxiliares
opencode/       este diretório — contexto/regras/memória dos agentes
```

> `app/escritorio/fechamento/` e `app/api/environment/verify/` existem como
> diretórios **vazios** (sem rota implementada).

## Rotas

| Rota | Função | Permissão |
| --- | --- | --- |
| `/` | Dashboard com atalhos (só as telas liberadas) | — |
| `/mov/venda` | Venda: bipa EAN-13 de balança, carrinho, desconto %, F10 grava `transaction` OUT | tela `venda` |
| `/mov/entrada` | Entrada de carga: bipagem, F10 grava `transaction` IN | tela `entrada` |
| `/transacoes` | Histórico, recibo, quem lançou, excluir com estorno de estoque | tela `historico`; excluir: pode excluir/editar |
| `/cobranca` | Lista de cobranças (transações OUT) com filtro de status | — |
| `/cobranca/[id]` | Stepper de status, custos, pagamento parcial, recibo em imagem | — |
| `/estoque` | Saldo agrupado por categoria | — |
| `/estoque/detalhado` | Histórico por produto e período | — |
| `/cadastro/produto` | CRUD de produtos | pode excluir/editar (sem ela, aviso na tela) |
| `/cadastro/cliente` | CRUD de clientes | pode excluir/editar para salvar/excluir |
| `/lista_preco` | Catálogo de preços para impressão | — |
| `/pedidos` | Impressão de pedidos (cliente + texto colado) | — |
| `/projecao` | Nova projeção (`ESTOQUE_projection`, status `ABERTO`) | — |
| `/projecao/lista` | Lista/agrupa projeções, excluir por referência | excluir: pode excluir/editar |
| `/projecao/saldo` | Disponibilidade: estoque real × projetado | — |
| `/usuarios` | Usuários, telas e permissão de excluir/editar | só master |
| `/login` | Entrar com usuário e senha | — |

## Login e permissões

- Login por usuário no Supabase Auth (e-mail interno `<login>@estoque.local`); perfil em `ESTOQUE_usuario`.
- Sessão de 15 dias contados do login (cookie `estoque_login_em`). `proxy.ts` barra quem não logou, expirou, foi desativado ou não tem a tela.
- Um único master, criado à mão. Nenhuma tela ou rota de API altera `is_master`.
- Lista de telas e rotas: `utils/telas.ts`. Regras de sessão e login: `utils/sessao.ts`.
- Detalhes para pessoas: README, seção "Login e permissões".

## Banco (Supabase)

Cliente único em `api/supabase.ts` (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`).

| Tabela / view | Uso |
| --- | --- |
| `ESTOQUE_product` | produtos (`id`, `name`, `type`, `current_stock`, `price`, `weightAlt`) |
| `ESTOQUE_transaction` | transações IN/OUT (`customer_vendor`, totais, `status`, `paid_amount`, frete, imposto, desconto) |
| `ESTOQUE_operation` | itens por `transaction_id` (`product_id`, `type`, `quant`) + join `ESTOQUE_product` |
| `ESTOQUE_customer` | clientes e dados de retirada |
| `ESTOQUE_projection` | itens projetados (`reference`, `status`, `quant`) + join `ESTOQUE_product` |
| `ESTOQUE_v_inventory_summary` | view de estoque consolidado |
| `ESTOQUE_v_estoque_vs_projecao` | view estoque real × projetado |

- Status de cobrança: `PENDENTE | ENVIADO | COBRADO | CONCLUIDO`.
- Tipos de produto: `FRANGO | CARNE | EMBUTIDOS | SORVETE | PEIXE | OUTROS | EXTRA | INTERNO | ISOPOR`.
- Joins do Supabase (client sem tipos gerados) exigem cast `as unknown as T[]`.
- ⚠️ Só alterar o **esquema** do banco com conhecimento do dono.

## Convenções

- UI em **português**; identificadores em **inglês**.
- Páginas são `'use client'`; dados via hooks `useXxx()` → `{ dados, loading, error, refresh }`.
- Import do cliente: `@/api/supabase`; tipos: `@/types`.
- Nomes de produto gravados em **MAIÚSCULAS** (`name.toUpperCase().trim()`).
- Erros: `error: string | null` nos hooks + `useToast()` na UI. **Sem `alert()`** e sem `console.error` ativo.
- Fetch dentro de `useEffect` usa padrão `.then()` (a regra `react-hooks/set-state-in-effect` do React 19 sinaliza `setState` síncrono em efeito).
- Sem comentários desnecessários. Logs de debug em português já existentes podem ficar; não adicionar novos.
- Toast/modal próprios — **não adicionar libs** de UI/notificação.

## Regras de ouro (nunca violar)

1. **Nunca** colocar `SUPABASE_SERVICE_ROLE_KEY` em variável `NEXT_PUBLIC_` ou importar `criarSupabaseAdmin` fora de rotas de API (`utils/supabaseServer.ts`).
2. **Nunca** commitar `.env*` (estão no `.gitignore`). `.env.example` deve ter só nomes/placeholders, sem valores reais.
3. **Nunca** colar segredos em `opencode/`, README ou código.
4. **Nunca** mexer no esquema Supabase sem o dono.
5. Rodar `npm run lint` + `npx tsc --noEmit` antes de finalizar.
6. Só commitar quando o usuário pedir explicitamente.

## Segurança — pendente (importante)

As escritas ainda partem do **cliente** com a anon key: quem souber o endpoint
escreve direto no Supabase. As permissões de tela são trava **operacional**, não proteção total.
Falta:

- Ativar **RLS** nas tabelas `ESTOQUE_*`.
- Mover venda/entrada/cobrança/estoque para **RPCs** transacionais no Postgres.

Detalhes e prioridades em `opencode/memoria/memoria.md`.
