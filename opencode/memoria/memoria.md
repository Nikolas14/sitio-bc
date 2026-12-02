# Memória — Sitio BC

> Registro de sessões e estado do projeto para agentes de IA.
> Recriado do zero em **06/10/2026**. Contexto completo em `opencode/contexto/AGENTS.md`.
> NUNCA colar segredos (URLs, chaves, senhas) aqui — só nomes de variáveis.

## Estado do projeto — verificado em 02/12/2026

- `npx tsc --noEmit` → **limpo** (exit 0).
- `npm run lint` → **1 erro pré-existente** em `app/cobranca/components/ControlPanel/ControlPanel.tsx`
  (`NumberField`: `setDraft` dentro de `useEffect`). Já estava no `master`; corrigir antes do próximo PR.
- 24 páginas (`page.tsx`, incluindo o dashboard) + 1 API route (`POST /api/admin/verify`) + layout raiz.
- Toda página tem `page.module.css`. Não há `loading.tsx` / `error.tsx` / `not-found.tsx`.
- Sem framework de testes configurado. Os cálculos e a paginação da impressão foram conferidos
  com scripts e PDFs de teste (Edge headless), não com testes automatizados.
- Branch `master`, remoto `https://github.com/Nikolas14/sitio-bc.git`.
- Branch em aberto: `feat/cobranca-aeroportos-impressao` (3 commits, push feito, PR ainda não aberto).

## Arquitetura (forte — não mexer)

- Separação limpa: `app/` (rotas) · `components/` (UI) · `hooks/` (dados) · `utils/` · `types/`.
- Hooks de dados padronizados: `useXxx()` → dados + `loading` + `error` + `refresh`.
- Domínio tipado em `types/index.tsx` (`IProduct`, `ICustomer`, `ITransaction`, `IOperation`, `IReceiptItem`).
- Fluxo de venda sólido: EAN-13 de balança, F10, foco no input, kg por categoria.
- Cobrança: trava de edição por status + pagamento parcial com auto-status (`useCobrancaManager`).
- Recibo em imagem via `html-to-image` (`pixelRatio: 3`).
- Erros padronizados: `error` state nos hooks + `useToast()` na UI (sem `alert()`).
- Senha admin validada **no servidor** (`/api/admin/verify` + `timingSafeEqual`); não vai ao bundle.

## Pontos fracos / pendências

### ALTA prioridade

1. **Segurança real do banco (RLS + RPC)** — escritas ainda partem do cliente com a
   anon key (venda, entrada, cobrança, cadastros, projeções). Quem tiver a anon key
   escreve direto. A senha admin é trava operacional.
   - Ação: mapear tabelas, criar **RPCs transacionais** no Postgres e ativar **RLS**.
   - Só mexer no esquema com o dono.
2. **Escrita multi-tabela sem transação** — `finalizarVenda`/`finalizarEntrada` fazem
   insert em `ESTOQUE_transaction` e depois `ESTOQUE_operation`; falha no meio deixa
   dado órfão. Resolver junto com as RPCs.
3. **`.env.example` inseguro** — o arquivo atual contém **valores reais**
   (URL, anon key, `ADMIN_USER`, `ADMIN_PASSWORD`) e cita um `proxy.ts` que **não existe**.
   Mesmo estando no `.gitignore`, deve ser reescrito só com nomes/placeholders e
   alinhado ao README (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_PASSWORD`).
   Verificado em 02/12/2026: continua com valores reais (2 linhas com URL/JWT).

### MÉDIA prioridade

4. **Tipos duplicados** — `FinancialSummary` repetido em `app/mov/components` e
   `app/cobranca/components/{ControlPanel,ReceiptCard,PrintTemplate}`; `IProjection`
   (hook `useProjections`) × `IProjectionItem` (hook `useProjectionsList`);
   `AvailabilityRow` (hook) × `AvailabilityItem` (componente). Centralizar em `types/index.tsx`.
5. **Hooks quase duplicados** — `useProjections` / `useProjectionsList` / `useProjectionsManager`
   fazem consultas muito parecidas; `useCobranca` / `useCobrancas` / `useCobrancaManager` idem.
6. **`useHistory` e período `15d`** — o tipo `Period` inclui `'15d'`, mas a lógica só trata
   `3d`/`7d`; `15d` cai no fallback de 30 dias. Alinhar UI × lógica.

### BAIXA prioridade

7. **Testes** — nenhum framework configurado.
8. **Barcode hardcoded** — `utils/barcodeParser.ts` usa posições fixas e divisor 100,
   sem checksum. Documentar o padrão da balança.
9. **`DiscountInput` com `key={discountPercent}`** em `app/mov/venda` força remontagem.
10. **Imports inconsistentes** — mistura `@/components/...` e `../../../components/...`.
11. **Diretórios mortos** — `app/escritorio/fechamento/` e `app/api/environment/verify/`
    estão vazios; remover ou implementar.
12. **Commits** — várias mensagens sem padrão semântico (ex.: `fadaf`, `as`, `hgkgk`).
    Padronizar conventional commits.

## Decisões técnicas a lembrar

- Toast próprio (`components/Toast`) em vez de lib externa — evitar deps novas.
- Fetch em `useEffect` com `.then()` (não chamar `fetchX()` com `setLoading(true)` síncrono),
  por causa da regra `react-hooks/set-state-in-effect` do React 19.
- Casts Supabase: `as unknown as T[]` nos joins. Se um dia gerar tipos do banco
  (`supabase gen types`), remover os casts.
- `ADMIN_PASSWORD` é server-only, lida **somente** em `app/api/admin/verify/route.ts`.
  Nunca referenciar em código cliente nem recriar `NEXT_PUBLIC_ADMIN_PASSWORD`.
- `.env*` no `.gitignore` — nunca commitar.
- Documentos de contexto/regras dos agentes ficam em `opencode/`.

## Fluxo de venda/cobrança — alvo (TODOs)

> Fluxo alvo em 5 estágios documentado em `opencode/fluxos/venda.md`.
> O código hoje tem 4 status: `PENDENTE | ENVIADO | COBRADO | CONCLUIDO`.

- [ ] Criar status `FINALIZADO` (entre `COBRADO` e `CONCLUIDO`) em `types/index.tsx`.
- [ ] Quitação total deve ir para `FINALIZADO`, não direto para `CONCLUIDO`.
- [ ] Nova coluna para **data de conclusão dos pagamentos** (base do CÁLCULO de 1 mês).
- [ ] Job/cron: transação parada 1 mês após quitação vira `CONCLUIDO`.
- [ ] Stepper com 5 passos: labels **Isopor · Envio · Cobrado · Finalizado · Concluído**.
- [ ] **WhatsApp**: integração real de envio da cobrança (hoje só gera/baixa PNG);
      transição `ENVIADO → COBRADO` deve ocorrer no envio.
- [ ] Permitir **transição reversa** de status para correções (hoje trava de mão única).
- [ ] Definir se cria tabela de **histórico de pagamentos** (data/valor/forma).
- [ ] PENDENTE → ENVIADO: frete **não obrigatório** (pode zerar) — garantir na UI/validação.
- [x] Dar **baixa no estoque** ao lançar a venda — já acontece: a venda insere `ESTOQUE_operation` (`OUT`) e o saldo é derivado do livro (ver `estoque.md`).
- [ ] Exigir **cliente vinculado** em toda venda; remover o fallback `VENDA_AVULSA`.
- [ ] Cobrança **sem prazo/vencimento**; nota mantém o conteúdo atual (`PrintTemplate`).

## Fluxo de entrada/saída de estoque — alvo (TODOs)

> Rascunho aberto em `opencode/fluxos/estoque.md` (sessão de 07/10 — revisar com calma).

- [x] Colar/mapear o SQL das views `ESTOQUE_v_inventory_summary` e `ESTOQUE_v_estoque_vs_projecao`
- [x] Decidir a **fonte da verdade** do saldo → **ledger** (`ESTOQUE_operation`, `IN − OUT`);
      `ESTOQUE_product.current_stock` é coluna vestigial (ninguém lê).
- [x] Remover o ajuste manual de `current_stock` no `useDeleteTransaction` (redundante/instável).
- [x] **Congelar preço no movimento** (`unit_price` em `ESTOQUE_operation` + backfill) — recibo/cobrança não mudam mais com reajuste de preço.
- [ ] Decidir se estorno vira **movimento** (rastreável) em vez de delete (flag exige recriar as views)
- [ ] Definir **tipos de movimento** (ajuste, perda/quebra, inventário, devolução, transferência)
- [ ] Definir tratamento de **unidade** (kg × unidade: isopor, embalagem). **Custo de compra adiado pelo dono.**
- [ ] Desenhar **RPCs transacionais** de entrada/saída/estorno (SEM trava de saldo negativo — decisão do dono)
- [ ] `'ENTRADA'` não está no union `ITransaction['status']` (`types/index.tsx:40`) — dívida técnica

## Checklist para a próxima sessão

- [ ] Abrir o PR de `feat/cobranca-aeroportos-impressao` (`gh` precisa de login, ou usar o link de criação do GitHub)
- [ ] Corrigir o erro de lint em `ControlPanel.tsx` (`NumberField`) antes do PR
- [ ] Teste manual no navegador: soma em aberto, campo de valor recebido, taxa automática, cadastro de aeroportos, dropdown do cliente, configurações e impressão da folha
- [ ] Confirmar com o dono: taxa de VAL DE CAES (hoje R$ 0,01/kg), código e taxa de CATARATAS (IGU), destino de CARRETINHA (cliente de Belém) e se RACHEL ORTIZ volta para CATARATAS (IGU), pois hoje está em SANTOS DUMONT
- [ ] Revisar fluxo de entrada/saída de estoque (`opencode/fluxos/estoque.md`) com o dono
- [ ] Reescrever `.env.example` com placeholders (sem valores reais)
- [ ] Ativar RLS em `ESTOQUE_product_details` com políticas (a lista de preço depende dela)
- [ ] Mapear tabelas e criar RPCs transacionais de venda/entrada/cobrança
- [ ] Ativar RLS nas demais tabelas `ESTOQUE_*`, com políticas
- [ ] Unificar tipos duplicados em `types/index.tsx`
- [ ] Avaliar unificação de hooks duplicados
- [ ] Rodar `npm run lint` + `npx tsc --noEmit` após cada bloco
- [ ] Commitar em blocos lógicos com conventional commits (só quando o dono pedir)

## Padrão para atualizar esta documentação

Ao fechar uma entrega (feature ou correção), atualizar nesta ordem:

1. **Migração**: arquivo `supabase/<nome>.sql`, idempotente (`create ... if not exists`, `on conflict do nothing`). Aplicar no projeto `estoque-sitio` e confirmar com uma consulta. Anotar aqui o que foi aplicado.
2. **README.md**: a seção do módulo afetado; tabela de banco se houve tabela nova; lista de telas que pedem senha, se mudou.
3. **opencode/contexto/AGENTS.md**: rotas, tabelas, status e regras novas.
4. **docs/<funcionalidade>-progresso.md**: quando a funcionalidade tiver branch própria (commits, o que existe, pendências).
5. **Esta memória**: nova entrada em "Sessões" (data `DD/MM/AAAA`, o que mudou, arquivos, migrações, decisões do dono, pendências). Atualizar "Estado do projeto" e o checklist.
6. **Verificações**: `npx tsc --noEmit` e `npm run lint`. Registrar erros pré-existentes e testes manuais que ficaram pendentes.
7. **Git**: branch `feat/` ou `fix/` com descrição curta, PR para `master`, commit só quando o dono pedir. Nunca colar segredos.

## Sessões

### 02/12/2026 — Aeroportos, saldo em aberto, impressão e documentação

- **Cobrança:** total "A receber (em aberto)" na barra lateral. Soma o saldo de todas as cobranças não concluídas, sem depender dos filtros. O campo "Valor R$" zera só depois de um pagamento salvo com sucesso.
- **Cadastro de aeroportos** (`/cadastro/aeroporto`, a partir de Configurações › Cadastros): tabela `ESTOQUE_aeroporto` com `nome` no padrão `NOME (CÓDIGO)` (check no banco), `taxa_kg` e contagem de clientes. Excluir é bloqueado com cliente vinculado. Renomear atualiza os clientes que usavam o nome antigo.
- **Cliente:** o aeroporto vira dropdown com o cadastro. Valor antigo fora do cadastro aparece como "(fora do cadastro)" para ser corrigido.
- **Cobrança:** enquanto está PENDENTE, a taxa por kg vem do cadastro do aeroporto do cliente, e continua editável. A busca é pelo nome exato.
- **Migração aplicada** no `estoque-sitio`: `supabase/aeroportos.sql` (cria a tabela, cadastra GUARULHOS (GRU) a R$ 4,43 e remove a chave `taxas_aeroporto` de `ESTOQUE_configuracao`). Uma versão anterior, com a taxa dentro da configuração, foi desfeita antes de ir para o `master`.
- **Dados de clientes corrigidos** (só dados, sem migração): GUARULHOS (SP) → GUARULHOS (GRU), 8 clientes; CONGONHAS/SP → CONGONHAS (CGH); LUIZ EDUARDO MAGALHAES (SSA) → EDUARDO MAGALHAES (SSA), sem acento, seguindo o cadastro; EDUARDO GOMES (IOS) → JORGE AMADO (IOS), que é Ilhéus; GYN → SANTA GENOVEVA (GYN). Todas por decisão do dono.
- **Taxas por aeroporto** cadastradas pelo dono. Conferir na tela, porque mudam.
- **Impressão:** a folha de pagamento (`/funcionarios/frequencia`) e a lista de chamada passaram de 30 para 26 linhas por página. Com 30, cada seção transbordava a A4 e gerava páginas em branco. Teste em PDF (Edge): 31, 45 e 61 funcionários geram 2, 2 e 3 páginas.
- **Git:** branch `feat/cobranca-aeroportos-impressao` com `0172f97` (saldo e valor recebido), `a8b245d` (paginação) e `2cd240e` (aeroportos). Push feito. PR pendente: `gh` estava sem login.
- **Documentação:** README reescrito com todos os módulos, tabelas e senhas. `AGENTS.md` atualizado com rotas e tabelas. Este registro e o padrão de atualização foram criados. `docs/funcionarios-progresso.md`: 26 linhas.
- Verificado: `tsc` limpo. `lint` com 1 erro pré-existente. Teste manual no navegador: pendente.

### 14/10/2026 — Conferência de estoque (`/estoque/conferencia`)

- Nova tela: bipa etiquetas → soma kg por produto → compara com o saldo da view →
  lança a diferença. **Conferência total** (decisão do dono): produto não bipado vai a
  zero. **Sem tolerância**: qualquer diferença ajusta (arredondado a 3 casas só p/ tirar
  ruído de float).
- Grava até 2 transações `status: 'AJUSTE'` (`type IN` e `type OUT`), `customer_vendor`
  = `CONFERÊNCIA dd/mm/aa hh:mm`. Recalcula com saldo fresco na hora de aplicar →
  reaplicar após falha parcial só lança o que falta. Exige senha admin.
- Rascunho em `localStorage` (`sitio-bc:conferencia-estoque`) para não perder a contagem.
- Categoria **ISOPOR fica fora** da conferência (dono pediu): `TIPOS_FORA_CONFERENCIA` em
  `utils/stockCount.ts`; saldo não é comparado/zerado e a etiqueta é recusada ao bipar.
- Arquivos: `app/estoque/conferencia/*`, `hooks/useStockAdjustment.ts`, `utils/stockCount.ts`.
  `useCobrancas` exclui `AJUSTE`; `TransactionCard` mostra badge AJUSTE;
  `AdminPasswordModal` ganhou `subtitle` opcional; `ITransaction.status` inclui `ENTRADA | AJUSTE`.
- **Migração aplicada (14/10):** `supabase/transaction_status_ajuste.sql` (adiciona `AJUSTE` ao
  check `ESTOQUE_transaction_status_check`).
- Verificado no banco (projeto `estoque-sitio`): `unit_price` **já existe** em
  `ESTOQUE_operation` (SQL de 08/10 já rodado); RLS **está ativo** nas tabelas `ESTOQUE_*`
  exceto `ESTOQUE_product_details` (advisor crítico).

### 08/10/2026 — Fonte da verdade do estoque resolvida

- Dono colou o SQL das views `ESTOQUE_v_inventory_summary` e `ESTOQUE_v_estoque_vs_projecao`.
- **Confirmado: o saldo é derivado do livro `ESTOQUE_operation` (`IN − OUT`)**. A coluna
  `ESTOQUE_product.current_stock` é vestigial (nenhuma view/tela lê).
- Removido o ajuste manual de `current_stock` em `hooks/useDeleteTransaction.ts` — agora só
  apaga `ESTOQUE_operation` (e depois `ESTOQUE_transaction`); o saldo reverte sozinho.
  Assinatura simplificada para `deleteTransaction(transactionId)`; chamador em
  `app/transacoes/page.tsx` ajustado.
- Corrigida a nota desatualizada de "baixa no lançamento" em `venda.md`.
- **Congelamento de preço:** criado `supabase/operations_unit_price.sql` (coluna `unit_price`
  em `ESTOQUE_operation` + backfill). Escrita em `venda`/`entrada`; leitura com fallback em
  `useCobrancaManager`, `ReceiptTable`, `TransactionItemsTable`, `PrintTemplate`; tipos
  atualizados (`IOperation`, `IReceiptItem`). **Falta rodar o SQL no Supabase.**
- Decisão do dono: **sem trava de saldo negativo** (não bloquear venda); **custo adiado**.
- Verificado: `npm run lint` + `npx tsc --noEmit` limpos.
- Próximo: rodar o SQL; desenhar RPCs transacionais + decidir estorno como movimento;
  avaliar dropar a coluna `current_stock` com o dono.
