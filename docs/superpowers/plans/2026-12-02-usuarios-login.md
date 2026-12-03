# Usuários, login e permissões: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Login por usuário com sessão de 15 dias, um master que define as telas e a permissão de excluir/editar de cada usuário, e registro de quem lançou cada transação de estoque.

**Architecture:** Supabase Auth guarda as senhas; a tabela `ESTOQUE_usuario` diz quem é do estoque, as telas e as permissões. `@supabase/ssr` guarda a sessão em cookies; `proxy.ts` (Next 16) barra quem não logou, quem passou de 15 dias, quem foi desativado e rotas não permitidas. Um provider `useUsuario` entrega o usuário logado às telas. `ESTOQUE_transaction.usuario_id` é preenchido pelo banco com `auth.uid()`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, `@supabase/supabase-js` 2.x + `@supabase/ssr`, CSS Modules, `node --test` (Node 24) para as regras puras.

**Spec:** `docs/superpowers/specs/2026-12-02-usuarios-login-design.md`

## Global Constraints

- Branch nova `feat/usuarios-login` a partir de `master` (a branch atual `feat/cobranca-aeroportos-impressao` tem PR pendente; não misturar).
- Sem commit até o usuário pedir (CLAUDE.md). As tasks terminam em verificação, não em commit.
- Supabase: só o projeto `ifosphpesybwpegbdgqb`. Nunca o `junik`. Migrações idempotentes em `supabase/*.sql`, aplicadas com `apply_migration`; conferir com `list_tables` antes de alterar tabela existente.
- **Proteção do banco (RLS) fica para depois:** as políticas existentes não mudam; `ESTOQUE_usuario` recebe a mesma política aberta das outras tabelas.
- Sessão: **15 dias contados do login**, cookie `estoque_login_em` (httpOnly), sem "lembrar de mim".
- Login digitado (`joao`) vira e-mail interno `joao@estoque.local`. O usuário nunca vê o e-mail.
- **Um único master**, criado à mão. Nenhuma tela ou rota de API altera `is_master`. O master só pode trocar a própria senha pela tela de Usuários.
- `SUPABASE_SERVICE_ROLE_KEY` só no servidor (nunca `NEXT_PUBLIC_`).
- Interface em português.

## Review Focus

- Login digitado com maiúsculas ou espaços (`" Joao "`) deve entrar como `joao`. Caracteres fora de `[a-z0-9._-]` são recusados no cadastro com mensagem clara. → teste em Task 2, verificação em Task 4.
- Usuário que existe no `auth.users` mas não em `ESTOQUE_usuario` (ex.: usuários do tzedacoin) é recusado no login com "Usuário sem acesso ao sistema", e a sessão dele é encerrada. → Task 4.
- Cookie `estoque_login_em` ausente, inválido ou com mais de 15 dias conta como sessão expirada (ex.: alguém que já tinha sessão antes do deploy). 14 dias passa, 15 dias e 1 minuto não. → Task 2.
- Rotas aninhadas: com só `estoque`, `/estoque/detalhado` e `/estoque/conferencia` são bloqueadas; com `cobranca`, `/cobranca/123` é liberada; `/usuarios` só para o master; `/` sempre liberada para quem está logado. → Task 2.
- Master desativa um usuário logado: a próxima navegação desse usuário leva a `/login?motivo=inativo`. Uma chamada PATCH com `is_master` no corpo, ou mirando o próprio master (exceto senha), é recusada com 403. → Tasks 5 e 7.

## Verificação sem framework de testes

O projeto não tem runner. Regras puras (`utils/telas.ts`, `utils/sessao.ts`) são testadas com o runner nativo do Node 24 (`node --test`, que já entende TypeScript), sem nova dependência. O resto: `npx tsc --noEmit`, `npm run lint` e teste manual no navegador (`npm run dev`).

---

### Task 1: Banco e tipo

**Files:**
- Create: `supabase/usuarios.sql`
- Modify: `types/index.tsx` (adicionar tipos)

**Interfaces:**
- Produces: tabela `public."ESTOQUE_usuario"`; coluna `ESTOQUE_transaction.usuario_id`; tipo `Usuario`.

- [ ] **Step 1: Conferir a estrutura atual**

Rodar `list_tables` no projeto `ifosphpesybwpegbdgqb` e confirmar que `ESTOQUE_transaction` não tem `usuario_id` e que `ESTOQUE_usuario` não existe.

- [ ] **Step 2: Escrever `supabase/usuarios.sql`** no estilo de `supabase/aeroportos.sql`:
  - `create table if not exists public."ESTOQUE_usuario"` com `id uuid primary key references auth.users(id) on delete cascade`, `login text not null unique`, `nome text not null`, `is_master boolean not null default false`, `telas text[] not null default '{}'`, `pode_excluir boolean not null default false`, `ativo boolean not null default true`, `created_at`/`updated_at timestamptz not null default now()`.
  - `create unique index if not exists "ESTOQUE_usuario_um_master" on public."ESTOQUE_usuario" ((true)) where is_master;`
  - RLS ligado + política `"Usuários disponíveis no sistema"` `for all to anon, authenticated using (true) with check (true)`, dentro do `do $$ ... if not exists` igual aos outros arquivos.
  - `alter table public."ESTOQUE_transaction" add column if not exists usuario_id uuid default auth.uid() references public."ESTOQUE_usuario"(id) on delete set null;` — *Desvio pequeno do spec:* a FK aponta para `ESTOQUE_usuario` (não `auth.users`) para o Supabase conseguir embutir `usuario:ESTOQUE_usuario(nome)` na consulta do Histórico. Só usuários do estoque conseguem logar, então o efeito é o mesmo.

- [ ] **Step 3: Aplicar** com `apply_migration` (nome `usuarios_login`) e conferir com `list_tables`.

- [ ] **Step 4: Tipos** em `types/index.tsx`:

```ts
export type TelaChave =
  | 'venda' | 'entrada' | 'cobranca' | 'contas_pagar'
  | 'func_chamada' | 'func_frequencia' | 'func_historico'
  | 'saldo' | 'estoque' | 'estoque_detalhado'
  | 'projecao' | 'projecao_lista' | 'projecao_imprimir'
  | 'configuracoes' | 'lista_preco' | 'conferencia' | 'historico';

export interface Usuario {
  id: string;
  login: string;
  nome: string;
  is_master: boolean;
  telas: TelaChave[];
  pode_excluir: boolean;
  ativo: boolean;
}
```

- [ ] **Step 5: Verificar** — `npx tsc --noEmit` sem erros. Abrir `/mov/venda` em `npm run dev` e confirmar que uma venda ainda grava (sem login, `usuario_id` fica nulo).

---

### Task 2: Regras puras (telas e sessão) com testes

**Files:**
- Create: `utils/telas.ts`, `utils/telas.test.ts`, `utils/sessao.ts`, `utils/sessao.test.ts`
- Modify: `package.json` (script `test`), `tsconfig.json` (`"allowImportingTsExtensions": true`, permitido porque já há `noEmit`)

**Interfaces:**
- Consumes: `TelaChave`, `Usuario` (Task 1). Os arquivos de teste importam com extensão (`./telas.ts`) e usam apenas `import type` de `@/types` dentro de `telas.ts` (o Node apaga imports só de tipo).
- Produces:
  - `TELAS: { chave: TelaChave; titulo: string; secao: string; rotas: string[] }[]` — a tabela do spec, na ordem das seções de `app/page.tsx`.
  - `telaDaRota(pathname: string): TelaChave | 'usuarios' | 'livre' | null` — `'livre'` para `/`; `null` para rota desconhecida. Casa a rota mais específica (`/estoque/detalhado` antes de `/estoque`); `/x` casa `/x` e `/x/...`, nunca `/xy`.
  - `podeAcessar(usuario: Pick<Usuario,'is_master'|'telas'>, pathname: string): boolean` — master: tudo; `'livre'`: true; `'usuarios'`: só master; `null`: false para não-master.
  - `LOGIN_COOKIE = 'estoque_login_em'`, `SESSAO_DIAS = 15`, `SESSAO_MAX_AGE_SEGUNDOS = 15 * 24 * 60 * 60`.
  - `sessaoExpirada(loginEm: string | undefined, agora: Date): boolean` — ausente/inválido/futuro além de 1 min → true; `agora - loginEm > 15 dias` → true.
  - `normalizarLogin(bruto: string): string` (trim + minúsculas) e `loginValido(login: string): boolean` (`/^[a-z0-9._-]{2,30}$/`).
  - `loginParaEmail(login: string): string` → `` `${normalizarLogin(login)}@estoque.local` ``.

- [ ] **Step 1: Escrever os testes** com `node:test` e `node:assert/strict`:

```ts
// utils/telas.test.ts
test('rota mais específica ganha', () => {
  assert.equal(telaDaRota('/estoque/detalhado'), 'estoque_detalhado');
  assert.equal(telaDaRota('/estoque/conferencia'), 'conferencia');
  assert.equal(telaDaRota('/estoque'), 'estoque');
  assert.equal(telaDaRota('/cobranca/123'), 'cobranca');
  assert.equal(telaDaRota('/cadastro/cliente'), 'configuracoes');
  assert.equal(telaDaRota('/pedidos'), 'projecao');
  assert.equal(telaDaRota('/usuarios'), 'usuarios');
  assert.equal(telaDaRota('/'), 'livre');
  assert.equal(telaDaRota('/estoquexyz'), null);
});
test('podeAcessar', () => {
  const u = { is_master: false, telas: ['estoque', 'cobranca'] as TelaChave[] };
  assert.equal(podeAcessar(u, '/estoque'), true);
  assert.equal(podeAcessar(u, '/estoque/detalhado'), false);
  assert.equal(podeAcessar(u, '/cobranca/9'), true);
  assert.equal(podeAcessar(u, '/usuarios'), false);
  assert.equal(podeAcessar(u, '/'), true);
  assert.equal(podeAcessar({ is_master: true, telas: [] }, '/usuarios'), true);
});
test('toda rota da página inicial tem tela', () => {
  for (const r of ['/mov/venda','/mov/entrada','/cobranca','/contas-pagar','/funcionarios/lista-chamada','/funcionarios/frequencia','/funcionarios/historico','/projecao/saldo','/estoque','/estoque/detalhado','/projecao','/projecao/lista','/projecao/imprimir','/configuracoes','/lista_preco','/estoque/conferencia','/transacoes'])
    assert.notEqual(telaDaRota(r), null, r);
});

// utils/sessao.test.ts
const agora = new Date('2026-12-20T12:00:00Z');
test('sessaoExpirada', () => {
  assert.equal(sessaoExpirada(undefined, agora), true);
  assert.equal(sessaoExpirada('lixo', agora), true);
  assert.equal(sessaoExpirada('2026-12-06T12:00:00Z', agora), false); // 14 dias
  assert.equal(sessaoExpirada('2026-12-05T11:59:00Z', agora), true);  // 15 dias e 1 min
});
test('login', () => {
  assert.equal(normalizarLogin('  Joao '), 'joao');
  assert.equal(loginValido('joao.silva'), true);
  assert.equal(loginValido('joão'), false);
  assert.equal(loginValido('a'), false);
  assert.equal(loginParaEmail(' Joao '), 'joao@estoque.local');
});
```

- [ ] **Step 2: Rodar e ver falhar** — adicionar `"test": "node --test \"utils/**/*.test.ts\""` e rodar `npm test`. Esperado: FAIL (módulos não existem).

- [ ] **Step 3: Implementar** `utils/telas.ts` e `utils/sessao.ts` com as assinaturas acima. Sem imports de runtime com `@/` nesses arquivos.

- [ ] **Step 4: Rodar e ver passar** — `npm test` (todos PASS), `npx tsc --noEmit`, `npm run lint`.

---

### Task 3: Clientes Supabase com sessão em cookie

**Files:**
- Modify: `api/supabase.ts`, `package.json` (dependência), `.env.local` (nova variável)
- Create: `utils/supabaseServer.ts`

**Interfaces:**
- Consumes: `SESSAO_MAX_AGE_SEGUNDOS` (Task 2).
- Produces:
  - `supabase` em `api/supabase.ts` continua exportado com o mesmo nome (todas as telas seguem importando igual), agora `createBrowserClient(url, anonKey, { cookieOptions: { maxAge: SESSAO_MAX_AGE_SEGUNDOS } })`.
  - `criarSupabaseServidor(): Promise<SupabaseClient>` — `createServerClient` com `cookies()` do `next/headers` (para route handlers), mesmo `maxAge`.
  - `criarSupabaseAdmin(): SupabaseClient` — `createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })`. Só importar em rotas de API.

- [ ] **Step 1:** `npm install @supabase/ssr` (versão atual estável).
- [ ] **Step 2:** Implementar as três funções acima.
- [ ] **Step 3:** Pedir ao usuário que coloque `SUPABASE_SERVICE_ROLE_KEY=...` no `.env.local` (pegar em Supabase → Project Settings → API). Não pedir para colar a chave no chat.
- [ ] **Step 4: Verificar** — `npx tsc --noEmit`, `npm run lint`, `npm run build`. Em `npm run dev`, abrir `/estoque` e `/transacoes` e confirmar que os dados carregam como antes.

---

### Task 4: Login e logout

**Files:**
- Create: `app/login/page.tsx`, `app/login/page.module.css`, `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`

**Interfaces:**
- Consumes: `criarSupabaseServidor` (Task 3); `normalizarLogin`, `loginParaEmail`, `LOGIN_COOKIE`, `SESSAO_MAX_AGE_SEGUNDOS` (Task 2).
- Produces:
  - `POST /api/auth/login` body `{ login: string; senha: string }` → `200 { ok: true }` ou `401 { erro: string }`. Faz `signInWithPassword`; depois lê `ESTOQUE_usuario` pelo `id`; se não existe → `signOut` + `"Usuário sem acesso ao sistema"`; se `ativo = false` → `signOut` + `"Usuário desativado. Fale com o administrador."`; senha errada → `"Usuário ou senha incorretos"`. Em sucesso grava `LOGIN_COOKIE = new Date().toISOString()` (httpOnly, sameSite lax, path `/`, `maxAge: SESSAO_MAX_AGE_SEGUNDOS`, `secure` em produção).
  - `POST /api/auth/logout` → `signOut` + apaga `LOGIN_COOKIE` → `200 { ok: true }`.
  - `/login?motivo=expirada|inativo` mostra a mensagem correspondente ("Sua sessão expirou, entre novamente." / "Usuário desativado. Fale com o administrador.").

- [ ] **Step 1:** Implementar as duas rotas.
- [ ] **Step 2:** Implementar a página: campos Usuário e Senha, botão Entrar (Enter envia), erro abaixo do botão; em sucesso, `window.location.replace('/')` (recarga completa, para o cliente do navegador ler os cookies novos). Visual no padrão das telas atuais.
- [ ] **Step 3: Verificar** — `npx tsc --noEmit`, `npm run lint`. Com um usuário de teste criado no painel (Auth → Add user, `teste@estoque.local`, auto-confirm) e a linha em `ESTOQUE_usuario` via SQL: login com `" Teste "` entra; senha errada mostra erro; apagar a linha em `ESTOQUE_usuario` e tentar de novo mostra "Usuário sem acesso ao sistema". Após o login, os cookies `sb-...` e `estoque_login_em` existem com validade de 15 dias.

---

### Task 5: `proxy.ts` (barreira)

**Files:**
- Create: `proxy.ts` (raiz do projeto)

**Interfaces:**
- Consumes: `podeAcessar`, `sessaoExpirada`, `LOGIN_COOKIE`, `SESSAO_MAX_AGE_SEGUNDOS` (Task 2).
- Produces: `export async function proxy(request: NextRequest)` + `export const config = { matcher: [...] }` que exclui `_next/static`, `_next/image`, `favicon.ico`, `images/`, `/login` e `/api/` (as rotas de API se protegem sozinhas).

Ordem dentro de `proxy`:
1. `createServerClient` lendo `request.cookies` e escrevendo na `NextResponse` (padrão `updateSession` do `@supabase/ssr`, com `maxAge` de 15 dias), depois `supabase.auth.getUser()`.
2. Sem usuário → redirect `/login`.
3. `sessaoExpirada(request.cookies.get(LOGIN_COOKIE)?.value, new Date())` → `signOut`, apagar cookie, redirect `/login?motivo=expirada`.
4. Ler `ESTOQUE_usuario` (`is_master, telas, ativo`) pelo id; ausente ou `ativo = false` → `signOut`, apagar cookie, redirect `/login?motivo=inativo`.
5. `!podeAcessar(usuario, pathname)` → redirect `/`.
6. Senão, devolve a resposta (com os cookies renovados).

- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Verificar** — `npx tsc --noEmit`, `npm run build`. No navegador:
  - sem login, abrir `/estoque` → vai para `/login`;
  - usuário de teste com `telas = '{estoque}'`: `/estoque` abre, `/estoque/detalhado` e `/usuarios` voltam para `/`;
  - editar o cookie `estoque_login_em` no DevTools para 16 dias atrás → próxima navegação vai para `/login?motivo=expirada`;
  - `update "ESTOQUE_usuario" set ativo = false` com o usuário logado → próxima navegação vai para `/login?motivo=inativo`.

---

### Task 6: Usuário logado no app e página inicial

**Files:**
- Create: `hooks/useUsuario.tsx`
- Modify: `app/layout.tsx`, `app/page.tsx`, `app/page.module.css`

**Interfaces:**
- Consumes: `supabase` (Task 3), `TELAS` (Task 2), `POST /api/auth/logout` (Task 4).
- Produces: `UsuarioProvider` e `useUsuario(): { usuario: Usuario | null; carregando: boolean; podeExcluir: boolean; pode(tela: TelaChave): boolean; sair(): Promise<void> }`.
  - `podeExcluir = usuario?.is_master || usuario?.pode_excluir`; `pode(t) = is_master || telas.includes(t)`.
  - Carrega com `supabase.auth.getUser()` + select em `ESTOQUE_usuario`; na tela `/login` não carrega nada.
  - `sair()` chama a rota de logout e faz `window.location.replace('/login')`.

- [ ] **Step 1:** Implementar o provider no modelo de `hooks/useConfiguracoes.tsx` e envolver `children` em `app/layout.tsx` (dentro do `ToastProvider`).
- [ ] **Step 2:** Página inicial: os atalhos passam a vir de `TELAS` (mesmos títulos, ícones e seções de hoje; os ícones ficam num mapa `chave → ícone` em `app/page.tsx`), filtrados por `pode()`. Seções vazias somem. Master vê um atalho extra "Usuários" (`/usuarios`) na seção Sistema. No cabeçalho: "Olá, {nome}" e botão **Sair**. Sem nenhuma tela liberada: mensagem "Nenhuma tela liberada para o seu usuário. Fale com o administrador."
- [ ] **Step 3: Verificar** — `npx tsc --noEmit`, `npm run lint`. No navegador: usuário de teste com `{estoque,cobranca}` vê só esses dois atalhos; master vê todos + Usuários; Sair leva ao login, e voltar com o botão do navegador não reabre a tela.

---

### Task 7: Tela de Usuários (master)

**Files:**
- Create: `app/api/usuarios/route.ts`, `app/api/usuarios/[id]/route.ts`, `utils/exigirMaster.ts`, `hooks/useUsuariosManager.ts`, `app/usuarios/page.tsx`, `app/usuarios/page.module.css`

**Interfaces:**
- Consumes: `criarSupabaseServidor`, `criarSupabaseAdmin` (Task 3); `TELAS`, `normalizarLogin`, `loginValido`, `loginParaEmail` (Task 2); `useUsuario` (Task 6).
- Produces:
  - `exigirMaster(): Promise<{ ok: true; id: string } | { ok: false; resposta: NextResponse }>` — 401 sem sessão, 403 se quem chama não é master ativo.
  - `GET /api/usuarios` → `Usuario[]` (master primeiro, depois por nome).
  - `POST /api/usuarios` body `{ login, nome, senha, telas: TelaChave[], pode_excluir: boolean }` → cria com `admin.auth.admin.createUser({ email: loginParaEmail(login), password: senha, email_confirm: true })` e insere a linha (`is_master` sempre false). Erros 400: login inválido ("Use só letras sem acento, números, ponto, hífen ou _"), login repetido ("Já existe um usuário com esse login"), senha com menos de 6 caracteres, nome vazio. Se o insert da linha falhar, apaga o usuário do Auth criado.
  - `PATCH /api/usuarios/[id]` body parcial `{ nome?, telas?, pode_excluir?, ativo?, senha? }` → 403 se o corpo tiver `is_master` ou `login`; 403 se o alvo é master e o corpo tem algo além de `senha`. Senha via `admin.auth.admin.updateUserById`. Filtra `telas` para chaves existentes em `TELAS`.
  - `useUsuariosManager()` no modelo de `hooks/useEmployeeManager.ts`, chamando essas rotas.

- [ ] **Step 1:** Implementar `exigirMaster` e as rotas.
- [ ] **Step 2:** Implementar hook e página no layout de `app/cadastro/funcionarios/page.tsx` (lista lateral + ficha). Ficha: Nome, Login (só no cadastro; depois somente leitura), Senha (no cadastro obrigatória; na edição, campo "Nova senha" opcional), Ativo, "Pode excluir/editar", e as telas como checkboxes agrupadas pelas seções de `TELAS`, com "marcar todas" por seção. O master aparece na lista com a etiqueta "Master" e na ficha só o campo de nova senha.
- [ ] **Step 3: Verificar** — `npx tsc --noEmit`, `npm run lint`. No navegador como master: criar usuário `maria` com 2 telas, logar com ela em outra janela anônima e ver só as 2; desativar e confirmar que a janela dela cai no login na próxima navegação; login repetido e `joão` dão os erros acima. Com `curl`/DevTools como usuário comum, `PATCH /api/usuarios/<id>` retorna 403; como master, `PATCH` no próprio id com `{ "ativo": false }` ou `{ "is_master": false }` retorna 403.

---

### Task 8: "Pode excluir/editar" no lugar da senha de admin

**Files (modificar):**
- `app/cadastro/produto/page.tsx`, `hooks/useProductManager.ts`
- `app/cadastro/cliente/page.tsx`, `app/cadastro/aeroporto/page.tsx`, `app/cadastro/funcionarios/page.tsx`
- `app/configuracoes/page.tsx`, `app/contas-pagar/page.tsx`, `app/estoque/conferencia/page.tsx`
- `app/projecao/lista/page.tsx`, `hooks/useProjectionsManager.ts`
- `app/transacoes/page.tsx`
- `components/ProjecoesClienteModal/ProjecoesClienteModal.tsx`, `hooks/useProjecoesCliente.ts`
- Delete: `components/AdminPasswordModal/` (pasta), `utils/adminAuth.ts`, `app/api/admin/verify/route.ts`

**Interfaces:**
- Consumes: `useUsuario().podeExcluir` (Task 6).

Regra para cada ponto:
- Sem `podeExcluir`: os botões/ações que hoje abrem o `AdminPasswordModal` não aparecem (salvar e excluir nos cadastros, configurações e contas a pagar; excluir transação; ações protegidas da conferência e das projeções). Onde o modo admin destrava a tela inteira (`isAdmin` em `useProductManager`), `isAdmin` passa a ser `podeExcluir`.
- Com `podeExcluir`: a ação roda direto. Onde a senha era a única confirmação de uma **exclusão**, usar `components/ModalConfirmacao` ("Tem certeza?"); salvar não pede confirmação.
- Os hooks deixam de receber/guardar senha (`adminPassword`, `setAdminPassword`, `handleAdminConfirm` e equivalentes saem da interface do hook e das páginas que os usam).

- [ ] **Step 1:** Aplicar a regra arquivo por arquivo (`grep -rn "AdminPasswordModal\|verifyAdminPassword\|adminPassword" app components hooks` guia a lista).
- [ ] **Step 2:** Apagar os três itens de "Delete" e remover `ADMIN_USER`/`ADMIN_PASSWORD` do `.env.local` (pedir ao usuário, que é quem edita o `.env`).
- [ ] **Step 3: Verificar** — o grep acima não retorna nada; `npx tsc --noEmit`, `npm run lint`, `npm run build`. No navegador: com `pode_excluir = true`, excluir uma transação de teste (pede "Tem certeza?" e estorna); com `false`, o botão de excluir não aparece em `/transacoes`, `/contas-pagar` e `/cadastro/cliente`.

---

### Task 9: Quem lançou no Histórico

**Files:**
- Modify: `hooks/useTransactions.ts`, `types/index.tsx` (campo na transação), `app/transacoes/components/TransactionCard/TransactionCard.tsx`, `app/transacoes/components/TransactionReceiptHeader/TransactionReceiptHeader.tsx`

**Interfaces:**
- Consumes: coluna `usuario_id` com FK para `ESTOQUE_usuario` (Task 1).
- Produces: o tipo de transação usado em `/transacoes` ganha `usuario: { nome: string } | null` (select com `usuario:ESTOQUE_usuario(nome)`).

- [ ] **Step 1:** Ajustar o select em `useTransactions` e o tipo.
- [ ] **Step 2:** Card: linha pequena "por {nome}" ou "sem usuário". Recibo: "Lançado por: {nome}" ou "Lançado por: sem usuário".
- [ ] **Step 3: Verificar** — `npx tsc --noEmit`, `npm run lint`. Logado como `maria`, fazer uma venda e uma entrada de teste e uma conferência com ajuste: as três aparecem "por Maria" no Histórico; transações antigas aparecem "sem usuário".

---

### Task 10: Primeiro master, documentação e verificação final

**Files:**
- Modify: `README.md`, `opencode/contexto/AGENTS.md` (seção sobre login e permissões)

- [ ] **Step 1: Criar o master** — perguntar ao usuário o login e o nome do master. O usuário cria no painel (Auth → Add user → `<login>@estoque.local`, senha dele, auto-confirm). Depois inserir via `execute_sql`: `insert into "ESTOQUE_usuario" (id, login, nome, is_master) select id, '<login>', '<nome>', true from auth.users where email = '<login>@estoque.local';`. Apagar o usuário de teste das Tasks 4–7 (pedir confirmação antes).
- [ ] **Step 2: README** — como criar o master, variáveis de ambiente (`SUPABASE_SERVICE_ROLE_KEY`; `ADMIN_*` removidas), regra dos 15 dias, onde fica a lista de telas (`utils/telas.ts`) e o aviso de que a proteção do banco (RLS) ainda é pendente.
- [ ] **Step 3: Verificação final** — `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`. Repassar no navegador os cinco itens do Review Focus. Relatar ao usuário o que foi testado e o que não foi. Perguntar se quer commitar e abrir PR.
