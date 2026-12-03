# Usuários, login e permissões: design

Data: 2026-12-02. Branch sugerida: `feat/usuarios-login` (a partir de `master`).

## Intenção

Hoje o sistema não tem login: qualquer pessoa com o endereço abre todas as telas, e a única proteção é uma senha de admin única (`ADMIN_PASSWORD`) pedida para excluir/editar. O dono quer:

1. Que cada pessoa entre com o próprio usuário e senha.
2. Que um **usuário master** defina o que cada usuário pode ver no sistema.
3. Registrar **quem fez** cada entrada e saída de estoque.
4. Não ficar pedindo login toda hora: logar **uma vez a cada 15 dias**.

## Objetivos

- Tela de login (`/login`) com usuário e senha. Sem login, nenhuma tela abre (redireciona para `/login`).
- Sessão salva no navegador (cookie) que dura **15 dias contados do login**. Fechar a aba ou desligar o computador não pede login de novo. Depois de 15 dias, volta para `/login`.
- Botão **Sair** visível (na página inicial e/ou no cabeçalho padrão). Cada computador é usado por uma pessoa só; se alguém precisar usar o computador de outra, o Sair serve para trocar de usuário. Não há fluxo separado de "trocar usuário".
- Tela de **Usuários** (`/usuarios`), só para o master: criar usuário (nome, login, senha), trocar senha, ativar/desativar, marcar as telas que ele pode abrir e marcar "pode excluir/editar".
- A página inicial mostra só os atalhos das telas permitidas ao usuário. Acessar a rota direto de uma tela não permitida também é bloqueado (redireciona para a página inicial).
- Mudanças feitas pelo master (desativar, mudar telas) valem no próximo carregamento de página, sem esperar os 15 dias.
- Cada transação nova em `ESTOQUE_transaction` (venda, entrada, ajuste da conferência) grava o usuário que a lançou. O nome aparece no Histórico (`/transacoes`) e no detalhe da transação.
- A senha de admin deixa de existir: no lugar do `AdminPasswordModal` entra a permissão "pode excluir/editar" do usuário. Quem não tem essa permissão não vê os botões/ações que hoje pedem a senha.

## Não objetivos

- **Proteção do banco (RLS) fica para depois.** As políticas atuais das tabelas `ESTOQUE_` continuam liberadas. Consequência aceita pelo dono: o login protege as telas, não os dados; alguém com a chave pública do Supabase ainda consegue ler/alterar o banco direto. O design deve deixar esse passo fácil depois (por isso o login do Supabase, ver Abordagens).
- Não registrar quem editou, mudou status de cobrança ou excluiu. Só quem **criou** a transação.
- Não há "esqueci minha senha" por e-mail: o master troca a senha na tela de Usuários.
- Não há log de acessos (quem entrou e quando).
- Não há perfis prontos (Admin/Caixa etc.). O master marca as telas usuário a usuário.

## Antimetas

- Não pedir login de novo antes dos 15 dias (a menos que a pessoa clique em Sair ou seja desativada). Isso é o mais importante para o dono no uso diário.
- Usuários do outro app no mesmo projeto Supabase (`tzedacoin`, que já tem usuários no `auth.users`) **não podem** entrar no estoque.
- Não quebrar telas existentes: um usuário com todas as telas marcadas e "pode excluir/editar" deve conseguir fazer tudo o que se faz hoje.

## Restrições

- Next.js 16 (App Router), React 19, `@supabase/supabase-js` 2.x. Todas as páginas são client components que falam direto com o Supabase via `api/supabase.ts` (chave anon).
- Em Next 16 o middleware se chama `proxy.ts` (na raiz do projeto).
- Supabase: projeto `estoque-sitio` (ref `ifosphpesybwpegbdgqb`). O `auth.users` é compartilhado com o `tzedacoin`. Cadastro público do Auth não pode ser desligado sem afetar o outro app.
- Tabelas novas com prefixo `ESTOQUE_`, migrações idempotentes em arquivos `supabase/*.sql`, no estilo dos existentes.
- O recurso do Supabase para limitar a duração da sessão ("time-box") é do plano pago, então o limite de 15 dias é controlado pelo próprio app.
- Interface em português.

## Abordagens

1. **Login do Supabase (Auth) + tabela `ESTOQUE_usuario`** — *escolhida.* A senha fica com o Supabase (hash, tokens, renovação). A tabela diz quem é usuário do estoque, se é master, quais telas vê. Quem não está na tabela (ex.: usuários do tzedacoin) não entra. O banco passa a saber quem está logado (`auth.uid()`), o que dá o registro de "quem lançou" de forma confiável e deixa a futura proteção do banco quase pronta.
2. **Tabela própria com senha criptografada + cookie próprio.** Independente do tzedacoin, mas a segurança do login seria toda nossa e a proteção futura do banco viraria retrabalho. Descartada.
3. **Usuário/senha fixos no `.env` (Basic Auth).** Não permite master criar usuários nem marcar telas. Descartada.

O dono escolheu a 1.

## Como funciona (decidido)

### Login e usuário

- O usuário digita um **login** simples (ex.: `joao`) e senha. *Chamada minha:* por baixo, o Supabase Auth exige e-mail, então o login vira um e-mail interno fixo, ex.: `joao@estoque.local`. O usuário nunca vê esse e-mail.
- Tabela `ESTOQUE_usuario`:
  - `id uuid` primary key, referência a `auth.users(id)` (on delete cascade)
  - `login text unique not null`
  - `nome text not null`
  - `is_master boolean not null default false`
  - `telas text[] not null default '{}'` — chaves das telas permitidas (ver lista abaixo)
  - `pode_excluir boolean not null default false` — substitui a senha de admin
  - `ativo boolean not null default true`
  - `created_at`, `updated_at`
- Master vê todas as telas e tem `pode_excluir` implícito, independentemente das colunas.
- **Existe um único master**, definido à mão. A tela de Usuários não mostra nem altera `is_master`, e as rotas de API recusam qualquer alteração nesse campo. O master não aparece como editável na tela (não pode ser desativado nem ter as telas mudadas por ali); trocar a própria senha pode, pela mesma tela. *Chamada minha:* um índice único parcial (`create unique index ... on "ESTOQUE_usuario" ((true)) where is_master`) garante no banco que só existe um master.

### Criação de usuários

- Criar usuário e trocar senha precisam da **chave de serviço** do Supabase (`SUPABASE_SERVICE_ROLE_KEY`, só no servidor, nunca `NEXT_PUBLIC_`). Isso é feito por rotas de API (`app/api/usuarios/...`) que antes conferem se quem chamou é master.
- O **primeiro master** é criado uma vez à mão (pelo painel do Supabase ou script), com a linha correspondente em `ESTOQUE_usuario`.

### Sessão de 15 dias

- Usar `@supabase/ssr` para a sessão ficar em cookies (lidos pelo `proxy.ts` e pelo navegador). `api/supabase.ts` passa a usar o cliente de navegador do `@supabase/ssr`, para que as consultas já existentes enviem a sessão do usuário.
- No login, gravar um cookie com a data do login (ex.: `estoque_login_em`, httpOnly) com validade de 15 dias, e os cookies de sessão do Supabase também com validade de 15 dias.
- O `proxy.ts`, em toda navegação: sem sessão, ou data de login ausente/com mais de 15 dias → encerra a sessão e redireciona para `/login`.
- Sem opção "lembrar de mim": sempre 15 dias.

### Permissão por tela

- `proxy.ts` também lê a linha do usuário em `ESTOQUE_usuario`: se não existe ou `ativo = false` → encerra a sessão e vai para `/login` com mensagem. Se a rota não está nas telas permitidas → redireciona para `/`.
- Lista de telas (chave → rotas), seguindo a página inicial (`app/page.tsx`) e os cadastros de Configurações:

| Chave | Tela | Rotas |
|---|---|---|
| `venda` | Caixa / Venda | `/mov/venda` |
| `entrada` | Entrada de Carga | `/mov/entrada` |
| `cobranca` | Cobrança | `/cobranca`, `/cobranca/*` |
| `contas_pagar` | Boletos | `/contas-pagar` |
| `func_chamada` | Lista de chamada | `/funcionarios/lista-chamada` |
| `func_frequencia` | Frequência | `/funcionarios/frequencia` |
| `func_historico` | Histórico de frequência | `/funcionarios/historico` |
| `saldo` | Resumo / Saldo | `/projecao/saldo` |
| `estoque` | Estoque Geral | `/estoque` |
| `estoque_detalhado` | Estoque Detalhado | `/estoque/detalhado` |
| `projecao` | Nova Projeção | `/projecao` |
| `projecao_lista` | Lista projeção | `/projecao/lista` |
| `projecao_imprimir` | Imprimir pedido | `/projecao/imprimir` |
| `configuracoes` | Configurações e cadastros | `/configuracoes`, `/cadastro/*` |
| `lista_preco` | Catálogo de Preços | `/lista_preco` |
| `conferencia` | Conferência | `/estoque/conferencia` |
| `historico` | Histórico de transações | `/transacoes` |
| — (só master) | Usuários | `/usuarios` |

  A comparação de rotas precisa casar a mais específica primeiro (ex.: `/estoque/detalhado` antes de `/estoque`). `/pedidos` só redireciona para `/projecao` e segue a chave `projecao`.
- A lista acima fica num único arquivo (ex.: `utils/telas.ts`) usado pela página inicial, pelo `proxy.ts` e pela tela de Usuários.

### "Pode excluir/editar" no lugar da senha de admin

- Todos os pontos que hoje usam `AdminPasswordModal` / `verifyAdminPassword` (cadastros de produto, cliente, aeroporto, funcionários; configurações; contas a pagar; conferência; lista de projeção; transações; `ProjecoesClienteModal`; hooks `useProductManager`, `useProjecoesCliente`, `useProjectionsManager`) passam a checar a permissão do usuário logado.
- Com permissão: a ação acontece direto (mantendo a confirmação "tem certeza?" onde já existir `ModalConfirmacao`). Sem permissão: os botões/ações ficam escondidos.
- Remover `AdminPasswordModal`, `utils/adminAuth.ts`, `app/api/admin/verify/route.ts` e `ADMIN_PASSWORD`/`ADMIN_USER` do `.env` ao final.
- Os dados do usuário logado (nome, master, telas, pode_excluir) ficam disponíveis no app por um provider/hook (ex.: `useUsuario`), carregado no `app/layout.tsx`, como já é feito com `ConfiguracoesProvider`.

### Quem lançou

- Migração: `alter table "ESTOQUE_transaction" add column if not exists usuario_id uuid default auth.uid() references "ESTOQUE_usuario"(id) on delete set null;` (FK para `ESTOQUE_usuario`, para o Histórico conseguir trazer o nome na mesma consulta.)
- O banco preenche sozinho com quem está logado (por isso o cliente precisa enviar a sessão). O front não envia esse campo. Todas as inserções de transação acontecem no navegador (`app/mov/venda`, `app/mov/entrada`, `hooks/useStockAdjustment.ts`), então o `default auth.uid()` funciona sem mudar esses inserts.
- Transações antigas ficam com `usuario_id` nulo e aparecem como "sem usuário".
- Histórico (`/transacoes`) mostra o nome (via `ESTOQUE_usuario`), tanto na lista quanto no recibo/detalhe que abre dentro da própria tela.
- `ESTOQUE_operation` não ganha coluna: os itens herdam o usuário da transação.

## Fica a cargo do builder

- Visual da tela de login e da tela de Usuários (seguir o padrão visual das telas atuais, `PageLayout`/`HeaderPadrao`).
- Onde exatamente fica o botão Sair e o nome do usuário logado.
- Formato da mensagem de "usuário desativado" / "sessão expirada" no login.
- Como criar o primeiro master (painel ou script), desde que documentado no README.
- Política de RLS mínima da própria `ESTOQUE_usuario` (seguir o padrão atual das outras tabelas, já que a proteção do banco fica para depois).
- Ordem de implementação e testes.
