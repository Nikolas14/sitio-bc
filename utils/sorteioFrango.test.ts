import test from 'node:test';
import assert from 'node:assert/strict';
import { sortearFrango } from './sorteioFrango.ts';

const primeiro = () => 0;

test('sorteia a quantidade pedida, sem repetir, só entre os presentes', () => {
  const ganhadores = sortearFrango(['a', 'b', 'c', 'd'], 2, primeiro);
  assert.equal(ganhadores.length, 2);
  assert.equal(new Set(ganhadores).size, 2);
  for (const id of ganhadores) assert.ok(['a', 'b', 'c', 'd'].includes(id));
});

test('quantidade maior que os presentes devolve todos, uma vez cada', () => {
  const ganhadores = sortearFrango(['a', 'b'], 5, primeiro);
  assert.deepEqual([...ganhadores].sort(), ['a', 'b']);
});

test('quantidade zero ou sem presentes devolve lista vazia', () => {
  assert.deepEqual(sortearFrango(['a', 'b'], 0, primeiro), []);
  assert.deepEqual(sortearFrango([], 3, primeiro), []);
});

test('não altera a lista de presentes recebida', () => {
  const presentes = ['a', 'b', 'c'];
  sortearFrango(presentes, 2, primeiro);
  assert.deepEqual(presentes, ['a', 'b', 'c']);
});
