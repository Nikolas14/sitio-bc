import test from 'node:test';
import assert from 'node:assert/strict';
import type { ITransaction } from '@/types';
import { filtrarEntradas } from './entradas.ts';

const entrada = (over: Partial<ITransaction>) => ({
  id: 'x', type: 'IN', status: 'ENTRADA', customer_vendor: '', serial_number: '1',
  created_at: '2026-12-21T14:30:00', ...over,
}) as ITransaction;

const lista = [
  entrada({ id: 'a', customer_vendor: 'ABATE JOÃO', serial_number: '1234' }),
  entrada({ id: 'b', customer_vendor: 'ENTRADA_AVULSA', serial_number: '1235' }),
];

test('busca vazia devolve tudo', () => {
  assert.equal(filtrarEntradas(lista, '').length, 2);
});

test('busca por referência ignora caixa e espaços', () => {
  assert.deepEqual(filtrarEntradas(lista, '  joão ').map(t => t.id), ['a']);
});

test('busca por número de cupom', () => {
  assert.deepEqual(filtrarEntradas(lista, '1235').map(t => t.id), ['b']);
});

test('busca sem resultado devolve lista vazia', () => {
  assert.deepEqual(filtrarEntradas(lista, 'nada'), []);
});
