# Documentos timbrados Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tela "Documentos", na seção Contas a pagar, que monta uma folha com o papel timbrado da empresa (vindo das Configurações), data por extenso, texto livre e linha de assinatura, e a imprime.

**Architecture:** Duas funções puras em `utils/documentos.ts` (data por extenso e linhas do cabeçalho). Os dois campos novos (`cabecalho` e `cidade`) entram no objeto `empresa` da configuração que já existe, sem migração. A tela `/documentos` segue o padrão das outras telas de funcionários: sidebar com o formulário, main com a folha, e uma folha escondida na tela para impressão.

**Tech Stack:** Next.js 16 (App Router), React, TypeScript, Supabase (`ESTOQUE_configuracao`, chave `empresa` em jsonb), testes com `node:test` (`npm test`).

**Spec:** `docs/superpowers/specs/2026-12-17-documentos-timbrados-design.md`

## Global Constraints

- Sem migração de banco e sem tabela nova: os campos novos ficam dentro do objeto `empresa` da chave `empresa` em `ESTOQUE_configuracao`.
- Interface em português. Campos de texto em maiúsculas (nome de quem assina, data por extenso), como no resto do sistema.
- Testes em `utils/**/*.test.ts`. Funções puras não importam nada de runtime com alias `@/`; só `import type`.
- Commits só quando o usuário pedir (CLAUDE.md). Este plano não tem passos de commit.
- Não aplicar nada no projeto Supabase `junik`.

## Review Focus

1. **Cabeçalho vazio nas Configurações:** a folha sai sem timbre, sem erro, e a tela avisa para configurar. Teste: `linhasDoCabecalho('')` devolve `[]`.
2. **Cidade vazia:** a data sai sem cidade, sem quebrar. Teste: `dataPorExtenso('2026-03-05', '')` devolve `5 DE MARÇO 2026`.
3. **Dia 1 e meses com acento:** formato do modelo, sem zero à esquerda. Teste: `dataPorExtenso('2026-03-01', 'Belém')` devolve `BELÉM 1 DE MARÇO 2026`.
4. **Configuração antiga, sem os campos novos:** a configuração continua carregando, com os campos vazios. Teste: `montarConfiguracoes` com `empresa` só com `nome` e `cnpj` devolve `cabecalho: ''` e `cidade: ''`.
5. **Texto longo com quebras de linha:** a área de texto mantém as quebras na folha impressa. Verificação manual com CSS `white-space: pre-wrap`.

---

### Task 1: Funções puras da folha (data por extenso e linhas do cabeçalho)

**Files:**
- Create: `utils/documentos.ts`
- Test: `utils/documentos.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces:
  ```ts
  // Data no formato do modelo: "CIDADE D DE MÊS AAAA" em maiúsculas. Sem cidade, só a data.
  export function dataPorExtenso(iso: string, cidade: string): string;
  // Uma entrada por linha impressa do cabeçalho. Ignora linhas vazias e espaços nas pontas.
  export function linhasDoCabecalho(texto: string): string[];
  ```

**Regras:**
- Meses em português, sem acento no mês de março (MARÇO tem cedilha; manter). Usar a lista `['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO']`.
- Dia sem zero à esquerda (`2026-03-01` vira `1`).
- Cidade vai em maiúsculas com acento preservado (`Belém` vira `BELÉM`). Cidade só com espaços conta como vazia.
- Data no formato `AAAA-MM-DD`; separar as partes em vez de usar `new Date()`, como em `utils/dates.ts`.

- [ ] **Step 1: Escrever os testes**

Em `utils/documentos.test.ts`, com `node:test` e `node:assert/strict`:
- `dataPorExtenso('2026-12-16', 'Belém')` é `'BELÉM 16 DE DEZEMBRO 2026'`.
- `dataPorExtenso('2026-03-01', 'Belém')` é `'BELÉM 1 DE MARÇO 2026'`.
- `dataPorExtenso('2026-03-05', '')` é `'5 DE MARÇO 2026'`.
- `dataPorExtenso('2026-03-05', '   ')` é `'5 DE MARÇO 2026'`.
- `linhasDoCabecalho('B"H\n  Sociedade Israelita  \n\n Beit Chabad de Belém\n')` é `['B"H', 'Sociedade Israelita', 'Beit Chabad de Belém']`.
- `linhasDoCabecalho('')` é `[]`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL com `Cannot find module` para `utils/documentos.ts`.

- [ ] **Step 3: Implementar `utils/documentos.ts`**

Só as duas funções da seção Interfaces.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: todos os testes passam, inclusive os que já existiam.

---

### Task 2: Campos de cabeçalho e cidade nas Configurações

**Files:**
- Modify: `utils/configuracoes.ts` (interface `DadosEmpresa`, função `montarConfiguracoes`)
- Test: `utils/configuracoes.test.ts`
- Modify: `app/configuracoes/page.tsx` (interface `Rascunho`, função `rascunhoParaConfig`, aba Empresa, carregamento do rascunho)

**Interfaces:**
- Consumes: `linhasDoCabecalho` não é usada aqui; só o texto bruto é guardado.
- Produces:
  ```ts
  // utils/configuracoes.ts
  export interface DadosEmpresa {
    nome: string;
    cnpj: string;
    cabecalho: string; // texto de várias linhas, uma por linha impressa; '' se não configurado
    cidade: string;    // usada na data por extenso; '' se não configurada
  }
  ```

**Regras:**
- `montarConfiguracoes` aceita `empresa` sem `cabecalho` nem `cidade` (configurações antigas) e preenche `''`. Continua exigindo `nome` e `cnpj` como antes.
- Na aba Empresa, dois campos novos: "CABEÇALHO DO DOCUMENTO" (área de texto, uma linha por linha impressa) e "CIDADE". Ficam abaixo de CNPJ. Não são obrigatórios.
- `rascunhoParaConfig` guarda `cabecalho` (sem espaços nas pontas) e `cidade` (sem espaços nas pontas) dentro de `empresa`.

- [ ] **Step 1: Escrever os testes**

Em `utils/configuracoes.test.ts`:
- `montarConfiguracoes` com linhas de todas as chaves e `empresa: { nome: 'X', cnpj: '1' }` (sem os campos novos) devolve `empresa` com `cabecalho: ''` e `cidade: ''`.
- `montarConfiguracoes` com `empresa: { nome: 'X', cnpj: '1', cabecalho: 'B"H\nSociedade', cidade: 'Belém' }` devolve os mesmos valores.
- `montarConfiguracoes` com `empresa` sem `nome` devolve `null`, como antes.

Para montar as linhas de teste, usar as chaves de `CHAVES` (`empresas`, `bancos`, `dias_vence_em_breve`, `desconto_frango`, `acrescimo_frete_kg`, `empresa`) com valores válidos (`empresas: []`, `bancos: []`, números, e o objeto de empresa). Conferir os nomes exatos em `utils/configuracoes.ts` antes de escrever.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL nos dois testes que esperam `cabecalho` e `cidade`.

- [ ] **Step 3: Implementar em `utils/configuracoes.ts` e `app/configuracoes/page.tsx`**

Em `utils/configuracoes.ts`: ampliar `DadosEmpresa` e preencher os campos novos em `montarConfiguracoes`.
Em `app/configuracoes/page.tsx`: acrescentar `empresaCabecalho` e `empresaCidade` ao `Rascunho`, carregá-los a partir de `config.empresa`, gravá-los em `rascunhoParaConfig`, e renderizar os dois campos na aba Empresa, no mesmo estilo dos campos NOME e CNPJ.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test` e `npx tsc --noEmit`
Expected: testes passam; `tsc` sem erros.

---

### Task 3: Tela "Documentos" nas permissões e no menu

**Files:**
- Modify: `types/index.tsx` (tipo `TelaChave`)
- Modify: `utils/telas.ts` (array `TELAS`)
- Modify: `utils/telas.test.ts` (lista de rotas da página inicial)
- Modify: `app/page.tsx` (objeto `ICONES` e import de ícone)

**Interfaces:**
- Consumes: nada.
- Produces: a chave `'documentos'` em `TelaChave`, com rota `/documentos` na seção `Contas a pagar`.

**Regras:**
- `TelaChave` ganha `'documentos'`.
- `TELAS` ganha `{ chave: 'documentos', titulo: 'Documentos', secao: 'Contas a pagar', rotas: ['/documentos'] }`, logo depois de `contas_pagar`.
- `ICONES` ganha `documentos: <FileSignature size={24} />`. Se `FileSignature` não existir no `lucide-react` instalado, usar outro ícone de documento que exista e registrar no ledger.

- [ ] **Step 1: Escrever o teste**

Em `utils/telas.test.ts`, acrescentar `'/documentos'` à lista de rotas do teste `toda rota da página inicial tem tela`. O teste já existe e falha enquanto a rota não estiver em `TELAS`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL: `telaDaRota('/documentos')` devolve `null`.

- [ ] **Step 3: Implementar**

Alterar `types/index.tsx`, `utils/telas.ts` e `app/page.tsx` conforme a seção Regras.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test` e `npx tsc --noEmit`
Expected: testes passam; `tsc` sem erros (o `Record<TelaChave, ReactNode>` de `app/page.tsx` acusa se faltar ícone).

---

### Task 4: Página `/documentos`

**Files:**
- Create: `app/documentos/page.tsx`
- Create: `app/documentos/page.module.css`

**Interfaces:**
- Consumes: `dataPorExtenso`, `linhasDoCabecalho` (Task 1); `config.empresa.cabecalho` e `config.empresa.cidade` (Task 2); `todayISO`, `formatLongDate` de `@/utils/dates`; `useConfiguracoes` de `@/hooks/useConfiguracoes`; `PageLayout`, `Sidebar`, `Main` de `@/components/PageLayout/PageLayout`; `HeaderPadrao` de `@/components/HeaderPadrao/HeaderPadrao`.
- Produces: nada para outras tarefas.

**Comportamento:**
- Sidebar: `HeaderPadrao` com título "Documentos"; campo "ASSINADO POR" (texto, valor em maiúsculas ao digitar); campo "DATA" (`type="date"`, começa com `todayISO()`).
- Main: área de texto "Texto do documento" (livre, sem limite, não salva) e, abaixo, a folha em A4 com:
  1. cabeçalho: cada linha de `linhasDoCabecalho(config.empresa.cabecalho)` centralizada, em negrito, como no modelo;
  2. espaço para o texto, com as quebras de linha preservadas (`white-space: pre-wrap`);
  3. `dataPorExtenso(data, config.empresa.cidade)` centralizada;
  4. linha de assinatura em branco, com o nome de quem assina embaixo.
- Se `linhasDoCabecalho(...)` devolver `[]`, mostrar um aviso acima da folha: "Configure o cabeçalho do documento em Configurações, aba Empresa."
- Botão **Imprimir** na sidebar. A folha impressa fica num bloco escondido na tela (`display: none`) e aparece só na impressão, como nas outras telas. Imprime a mesma folha, sem a área de texto nem o aviso.
- Página com `'use client'`.

- [ ] **Step 1: Criar `app/documentos/page.module.css`**

Classes para a folha (`.folha` em A4, `.cabecalhoLinha` centralizada em negrito, `.corpo` com `white-space: pre-wrap`, `.assinatura` com a linha), e a regra `@media print` que esconde a tela e mostra só a folha. Seguir o padrão de `app/funcionarios/funcionarios.module.css` (classes `printSheet`, `printPage` com `break-after: page`).

- [ ] **Step 2: Criar `app/documentos/page.tsx`**

Seguir a estrutura da página de sorteio (`app/funcionarios/sorteio/page.tsx`): `useEffect` com `window.print()` e `afterprint` para o botão Imprimir.

- [ ] **Step 3: Verificar tipos e lint**

Run: `npx tsc --noEmit` e `npx eslint app/documentos utils/documentos.ts`
Expected: sem erros nem avisos nos arquivos novos.

---

### Task 5: Verificação final

- [ ] **Step 1: Testes**

Run: `npm test`
Expected: todos passam.

- [ ] **Step 2: Tipos e lint**

Run: `npx tsc --noEmit` e `npm run lint`
Expected: sem erros nos arquivos alterados. Erros que já existiam em `master` são citados e não corrigidos.

- [ ] **Step 3: Revisar o diff**

Run: `git status` e `git diff --stat`
Expected: só os arquivos listados nas tarefas, mais o design e este plano. Nada commitado.

- [ ] **Step 4: Verificação manual (usuário)**

Abrir `/documentos` numa conta com permissão, configurar o cabeçalho e a cidade em Configurações, e conferir: folha com o timbre, data por extenso, texto com quebras de linha, linha de assinatura, impressão com só a folha. Esta verificação não é feita pelo executor.
