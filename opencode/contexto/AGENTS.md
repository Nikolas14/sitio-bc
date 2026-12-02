# AGENTS.md — Sitio BC

> Documentação/contexto para agentes de IA (opencode e afins).
> Esta pasta (`opencode/`) é o "cérebro" do projeto. Organização por tipo de documento:
> `contexto/` (este arquivo), `regras/` (checklist) e `memoria/` (histórico/estado).
> **NUNCA** colar segredos (URLs, chaves, senhas) aqui — só nomes de variáveis.

## Visão geral

Sistema de gestão de vendas e estoque de carnes do **Beit Chabad Belém**.
Módulos: caixa/venda, entrada de carga, histórico, cobrança, estoque e conferência,
projeções, funcionários (lista de chamada, frequência e histórico), contas a pagar,
cadastros (produtos, clientes, aeroportos, funcionários), configurações, catálogo de preços e pedidos.

## Stack

- **Next.js 16.1** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** (via `@tailwindcss/postcss`) e CSS Modules por página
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
| `npm run lint` | ESLint (sem `--fix`) |
| `npx tsc --noEmit` | Checagem de tipos — deve ficar limpa |

Rodar `npm run lint` + `npx tsc --noEmit` antes de finalizar/commitar.

## Estrutura

```
app/            rotas (App Router) — cada pasta é uma rota; page.tsx é client
  page.tsx                    dashboard (menu de atalhos)
  mov/venda                   caixa/venda
  mov/entrada                 entrada de carga
  transacoes                  histórico / recibos
  cobranca/                   lista de cobranças (com soma em aberto)
  cobranca/[id]               gestão de uma cobrança
  estoque/                    saldo geral
  estoque/detalhado           extrato por produto
  estoque/conferencia         conferência por etiqueta (gera AJUSTE)
  funcionarios/lista-chamada  lista de chamada semanal
  funcionarios/frequencia     frequência, diárias e relatório de pagamento
  funcionarios/historico      histórico por funcionário
  contas-pagar/               boletos
  configuracoes/              configurações do sistema e atalhos de cadastro
  cadastro/produto            CRUD produtos
  cadastro/cliente            CRUD clientes (aeroporto em dropdown)
  cadastro/aeroporto          CRUD aeroportos (nome, código, taxa por kg)
  cadastro/funcionarios       CRUD funcionários
  lista_preco/                catálogo de preços (impressão/PDF)
  pedidos/                    impressão de pedidos
  projecao/                   nova projeção
  projecao/lista              lista de projeções
  projecao/saldo              disponibilidade (estoque real × projetado)
  projecao/imprimir           impressão de pedido de projeção
  api/admin/verify/route.ts   POST que valida a senha admin (server)
components/     UI compartilhada (Toast, AdminPasswordModal, PageLayout, ...)
hooks/          hooks de dados no padrão useXxx()
utils/          regras e formatação (cobranca, aeroportos, configuracoes, diarias, boletos, stockCount, ...)
types/          interfaces compartilhadas (index.tsx)
api/            supabase.ts — cliente único do Supabase
supabase/       scripts SQL idempotentes das alterações no banco
docs/           progresso e especificações por funcionalidade
opencode/       este diretório — contexto/regras/memória dos agentes
```

> `app/escritorio/fechamento/` e `app/api/environment/verify/` existem como
> diretórios **vazios** (sem rota implementada).

## Rotas

| Rota | Função | Admin |
| --- | --- | --- |
| `/` | Dashboard com atalhos | — |
| `/mov/venda` | Venda: bipa EAN-13 de balança, carrinho, desconto %, F10 grava `transaction` OUT | — |
| `/mov/entrada` | Entrada de carga: bipagem, F10 grava `transaction` IN | — |
| `/transacoes` | Histórico, recibo, excluir com estorno de estoque | senha |
| `/cobranca` | Lista de cobranças (OUT, sem `AJUSTE`), filtro de status e total em aberto | — |
| `/cobranca/[id]` | Stepper de status, custos (kg × taxa do aeroporto + acréscimo), pagamento parcial, recibo em imagem | — |
| `/estoque` | Saldo agrupado por categoria | — |
| `/estoque/detalhado` | Histórico por produto e período | — |
| `/estoque/conferencia` | Conferência por etiqueta; grava transações `AJUSTE` | senha |
| `/funcionarios/lista-chamada` | Lista semanal por abate; impressão de 26 linhas por página | — |
| `/funcionarios/frequencia` | Presença por abate, diárias, extras, desconto de frango; impressão do relatório de pagamento | — |
| `/funcionarios/historico` | Semanas, abates e percentual de presença por pessoa | — |
| `/contas-pagar` | Boletos: cadastro, pagamento e ficha | editar/excluir |
| `/configuracoes` | Listas de empresas e bancos, dias "vence em breve", desconto de frango, acréscimo por kg, dados da empresa | salvar |
| `/cadastro/produto` | CRUD de produtos | bloqueia página |
| `/cadastro/cliente` | CRUD de clientes | salvar/excluir |
| `/cadastro/aeroporto` | CRUD de aeroportos, com contagem de clientes | salvar/excluir |
| `/cadastro/funcionarios` | CRUD de funcionários | salvar/excluir |
| `/lista_preco` | Catálogo de preços para impressão | — |
| `/pedidos` | Impressão de pedidos (cliente + texto colado) | — |
| `/projecao` | Nova projeção (`ESTOQUE_projection`, status `ABERTO`) | — |
| `/projecao/lista` | Lista/agrupa projeções, excluir por referência | excluir |
| `/projecao/saldo` | Disponibilidade: estoque real × projetado | — |
| `/projecao/imprimir` | Impressão de pedido de projeção | — |
| `POST /api/admin/verify` | Valida senha admin no servidor | — |

## Banco (Supabase, projeto `estoque-sitio`)

Cliente único em `api/supabase.ts` (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`).

| Tabela / view | Uso |
| --- | --- |
| `ESTOQUE_product` | produtos (`id`, `name`, `type`, `current_stock`, `price`, `weightAlt`) |
| `ESTOQUE_product_details` | descrição, peso aproximado, imagem e disponibilidade (catálogo) — **sem RLS** |
| `ESTOQUE_transaction` | transações IN/OUT (`customer_vendor`, `customer_id`, totais, `status`, `paid_amount`, frete, imposto, desconto) |
| `ESTOQUE_operation` | itens por `transaction_id` (`product_id`, `type`, `quant`, `unit_price`) + join `ESTOQUE_product` |
| `ESTOQUE_customer` | clientes, `airport` (nome do cadastro de aeroportos), `discount_percent`, dados de retirada |
| `ESTOQUE_aeroporto` | aeroportos (`nome` no padrão `NOME (CÓDIGO)`, `taxa_kg`) |
| `ESTOQUE_projection` | itens projetados (`reference`, `status`, `quant`) + join `ESTOQUE_product` |
| `ESTOQUE_employee` | funcionários (`name`, `group_name`, `phone`, `cpf`, `rg`, `pix_key`, `notes`) |
| `ESTOQUE_employee_attendance` | uma linha por funcionário e semana: `confirmed`, `frango`, `boi`, `received_chicken`, `present_frango`, `present_boi` |
| `ESTOQUE_abate_day` | uma linha por semana: `frango` e `boi` (há abate?) |
| `ESTOQUE_boleto` | boletos (`numero`, `empresa`, `vencimento`, `valor`, `paid_at`, `banco`) |
| `ESTOQUE_configuracao` | configurações (`chave` + `valor` em jsonb) |
| `ESTOQUE_v_inventory_summary` | view de estoque consolidado |
| `ESTOQUE_v_estoque_vs_projecao` | view estoque real × projetado |

- Status de cobrança: `PENDENTE | ENVIADO | COBRADO | CONCLUIDO`. O check do banco também aceita `CANCELADO`, `ENTRADA` e `AJUSTE`.
  - `AJUSTE` vem da conferência de estoque e fica fora da cobrança.
  - `ENTRADA` vem da entrada de carga e não está no union `ITransaction['status']` (dívida técnica).
- Tipos de produto: `FRANGO | CARNE | EMBUTIDOS | SORVETE | PEIXE | OUTROS | EXTRA | INTERNO | ISOPOR`.
- Saldo de estoque: derivado do livro `ESTOQUE_operation` (`IN − OUT`). `ESTOQUE_product.current_stock` não é lida por nenhuma tela.
- Aeroporto do cliente: o valor gravado é o nome do cadastro. A taxa da cobrança é buscada por nome exato.
- Joins do Supabase (client sem tipos gerados) exigem cast `as unknown as T[]`.
- Alterações no esquema: aplicar com migração idempotente em `supabase/`. Só com o dono.

## Convenções

- UI em **português**; identificadores em **inglês**.
- Páginas são `'use client'`; dados via hooks `useXxx()` → `{ dados, loading, error, refresh }`.
- Import do cliente: `@/api/supabase`; tipos: `@/types`.
- Nomes de produto, cliente e aeroporto gravados em **MAIÚSCULAS** (`toUpperCase().trim()`). Chave Pix não converte.
- Erros: `error: string | null` nos hooks + `useToast()` na UI. **Sem `alert()`** e sem `console.error` ativo.
- Fetch dentro de `useEffect` usa padrão `setTimeout` ou `.then()` (a regra `react-hooks/set-state-in-effect` sinaliza `setState` síncrono em efeito).
- Validar antes de pedir a senha admin: não incomodar o admin com algo que seria recusado.
- Sem comentários desnecessários. Não adicionar logs de debug.
- Toast/modal próprios — **não adicionar libs** de UI/notificação.

## Regras de ouro (nunca violar)

1. **Nunca** criar/recriar `NEXT_PUBLIC_ADMIN_PASSWORD`. A senha é server-only (`ADMIN_PASSWORD`), lida **somente** em `app/api/admin/verify/route.ts`.
2. **Nunca** commitar `.env*` (estão no `.gitignore`). `.env.example` deve ter só nomes/placeholders, sem valores reais.
3. **Nunca** colar segredos em `opencode/`, README ou código.
4. **Nunca** mexer no esquema Supabase sem o dono.
5. Rodar `npm run lint` + `npx tsc --noEmit` antes de finalizar.
6. Só commitar quando o usuário pedir explicitamente.

## Segurança — pendente (importante)

- `ESTOQUE_product_details` está **sem RLS**. Ativar exige políticas antes, porque o catálogo lê a tabela.
- As escritas ainda partem do **cliente** com a anon key. Falta ativar RLS nas demais tabelas e mover venda/entrada/cobrança/estoque para **RPCs** transacionais no Postgres.
- A senha admin é trava **operacional**, não proteção total.

Detalhes e prioridades em `opencode/memoria/memoria.md`.
