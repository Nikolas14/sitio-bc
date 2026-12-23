# Tela de entradas em /cobranca/entrada — Plano de implementação

> **For agentic workers:** execução inline nesta sessão (executing-plans). Passos com checkbox (`- [ ]`).

**Goal:** tela de consulta que lista só as entradas, busca por referência/número, filtra por data e mostra os produtos de cada entrada.

**Architecture:** lógica de filtro pura em `utils/entradas.ts` (testada com `node --test`); hook `useEntradas` faz a busca no Supabase; página em `app/cobranca/entrada/` reaproveita `TransactionItemsTable`, `TransactionReceiptHeader` e `useTransactionItems`.

**Tech Stack:** Next.js (app router), React, Supabase JS, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-23-cobranca-entrada-design.md`

## Global Constraints

- Entradas = `ESTOQUE_transaction` com `type = 'IN'` e `status = 'ENTRADA'`. Nunca incluir `AJUSTE`.
- Tela só de leitura: nenhuma escrita no banco.
- Interface em português. Sem commit (CLAUDE.md).

## Review Focus

- Busca com acento/maiúscula diferente do cadastro (ex.: "frango" x "FRANGO") deve achar a entrada.
- Busca por número de cupom (`serial_number`) deve achar a entrada.
- Data sem entradas naquele dia deve mostrar lista vazia, não erro.
- Entrada sem `usuario` (lançamento antigo) deve mostrar "sem usuário".
- Entrada sem itens deve mostrar tabela vazia, não quebrar.

---

### Task 1: Filtro puro das entradas

**Files:**
- Create: `utils/entradas.ts`
- Test: `utils/entradas.test.ts`

**Interfaces:**
- Produces: `filtrarEntradas(entradas: ITransaction[], busca: string, data: string): ITransaction[]`
  - `busca`: casa com `customer_vendor` ou `serial_number`, sem diferenciar maiúsculas/minúsculas e sem espaços das pontas. Vazia = sem filtro.
  - `data`: `YYYY-MM-DD`; casa com `created_at` por `startsWith`, como em `hooks/useTransactions.ts`. Vazia = sem filtro.

- [ ] **Step 1: Escrever o teste que falha**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import type { ITransaction } from '@/types';
import { filtrarEntradas } from './entradas.ts';

const e = (over: Partial<ITransaction>) => ({
  id: 'x', type: 'IN', status: 'ENTRADA', customer_vendor: '', serial_number: '1',
  created_at: '2026-12-21T14:30:00', ...over,
}) as ITransaction;

const lista = [
  e({ id: 'a', customer_vendor: 'ABATE JOÃO', serial_number: '1234', created_at: '2026-12-21T14:30:00' }),
  e({ id: 'b', customer_vendor: 'ENTRADA_AVULSA', serial_number: '1235', created_at: '2026-12-20T09:00:00' }),
];

test('sem filtro devolve tudo', () => {
  assert.equal(filtrarEntradas(lista, '', '').length, 2);
});

test('busca por referência ignora caixa e espaços', () => {
  assert.deepEqual(filtrarEntradas(lista, '  joão ', '').map(t => t.id), ['a']);
});

test('busca por número de cupom', () => {
  assert.deepEqual(filtrarEntradas(lista, '1235', '').map(t => t.id), ['b']);
});

test('filtra por data', () => {
  assert.deepEqual(filtrarEntradas(lista, '', '2026-12-20').map(t => t.id), ['b']);
});

test('data sem entradas devolve lista vazia', () => {
  assert.deepEqual(filtrarEntradas(lista, '', '2025-01-01'), []);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL com "Cannot find module './entradas.ts'".

- [ ] **Step 3: Implementar `filtrarEntradas` em `utils/entradas.ts`**

Filtrar com `.filter` combinando as duas condições; a busca em minúsculas com `trim()`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: todos os testes de `utils/entradas.test.ts` passam.

---

### Task 2: Hook `useEntradas`

**Files:**
- Create: `hooks/useEntradas.ts`

**Interfaces:**
- Consumes: `filtrarEntradas` (Task 1).
- Produces: `useEntradas()` retorna `{ entradas, loading, error, busca, setBusca, data, setData, refresh }`, com `entradas` já filtradas.

Consulta: `supabase.from('ESTOQUE_transaction').select('*, usuario:ESTOQUE_usuario(nome)').eq('type', 'IN').eq('status', 'ENTRADA').order('created_at', { ascending: false })`.

- [ ] **Step 1: Implementar o hook**

Seguir o padrão de `hooks/useTransactions.ts` (estado `loading` e `error`, `refresh` que refaz a busca). Não é testado por `node:test` (depende do Supabase); a verificação é `tsc` e a tela.

- [ ] **Step 2: Verificar tipos**

Run: `npx tsc --noEmit -p . 2>&1 | grep -v '^.next/'`
Expected: nenhuma saída.

---

### Task 3: Página `/cobranca/entrada`

**Files:**
- Create: `app/cobranca/entrada/page.tsx`
- Create: `app/cobranca/entrada/page.module.css`

**Interfaces:**
- Consumes: `useEntradas` (Task 2); `useTransactionItems(id)`; `TransactionReceiptHeader` (`app/transacoes/components/TransactionReceiptHeader`); `TransactionItemsTable` com `type="IN"` (`app/transacoes/components/TransactionItemsTable`); `PageLayout, Sidebar, Main` de `@/components/PageLayout/PageLayout`; `HeaderInput`.

Layout igual ao de `app/transacoes/page.tsx`:
- Sidebar: `HeaderInput` (título "Entradas", label "Pesquisar", placeholder "Referência ou cupom...") + input `type="date"`. Lista de cards: cupom, badge "▲ ENTRADA", referência, "por <usuário>" ou "sem usuário", data e `total_kg` com 3 casas e "KG".
- Main: sem seleção mostra estado vazio ("Selecione uma entrada para ver os produtos"). Com seleção: `TransactionReceiptHeader` (referência, cupom, data, `total_kg`, `discountPercent` 0, usuário) e `TransactionItemsTable items={items} loading={itemsLoading} type="IN"`.
- Sem botão de excluir.

- [ ] **Step 1: Escrever a página e o CSS**

Copiar do `app/transacoes/page.module.css` só as classes usadas (`filterHeader`, `dateInput`, `scrollArea`, `statusMsg`, `emptyState`, `receipt`). Cards com estilo próprio no mesmo CSS.

- [ ] **Step 2: Verificar tipos e lint**

Run: `npx tsc --noEmit -p . 2>&1 | grep -v '^.next/'` e `npx eslint app/cobranca/entrada hooks/useEntradas.ts utils/entradas.ts`
Expected: sem erros novos.

- [ ] **Step 3: Rodar os testes do projeto**

Run: `npm test`
Expected: todos passam.

---

## Self-review

- Spec: listagem, busca, data, detalhe, só leitura e sem ajustes → Tasks 1 a 3.
- Tipos: `filtrarEntradas` e `useEntradas` com nomes iguais nas tarefas.
- Review Focus: busca sem caixa (Task 1), cupom (Task 1), data vazia (Task 1), sem usuário (Task 3), sem itens (reaproveita `TransactionItemsTable`, que já trata lista vazia).
