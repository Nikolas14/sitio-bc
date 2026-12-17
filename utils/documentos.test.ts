import test from 'node:test';
import assert from 'node:assert/strict';
import { dataPorExtenso, linhasDoCabecalho } from './documentos.ts';

test('data por extenso no formato do modelo', () => {
  assert.equal(dataPorExtenso('2026-12-16', 'Belém'), 'BELÉM 16 DE DEZEMBRO 2026');
});

test('dia 1 sai sem zero à esquerda e mês com acento', () => {
  assert.equal(dataPorExtenso('2026-03-01', 'Belém'), 'BELÉM 1 DE MARÇO 2026');
});

test('sem cidade, sai só a data', () => {
  assert.equal(dataPorExtenso('2026-03-05', ''), '5 DE MARÇO 2026');
  assert.equal(dataPorExtenso('2026-03-05', '   '), '5 DE MARÇO 2026');
});

test('cabeçalho vira uma linha por linha, sem vazias e sem espaços nas pontas', () => {
  assert.deepEqual(
    linhasDoCabecalho('B"H\n  Sociedade Israelita  \n\n Beit Chabad de Belém\n'),
    ['B"H', 'Sociedade Israelita', 'Beit Chabad de Belém'],
  );
});

test('cabeçalho vazio devolve lista vazia', () => {
  assert.deepEqual(linhasDoCabecalho(''), []);
});
