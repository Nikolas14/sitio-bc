import test from 'node:test';
import assert from 'node:assert/strict';
import type { IReceita, IReceitaIngrediente } from '@/types';
import {
  filtrarReceitas,
  ingredientesDoRascunho,
  validarReceita,
  calcularIngredientes,
  rascunhosDaReceita,
  lerNumero,
  type RascunhoIngrediente,
} from './receitas.ts';

const receita = (over: Partial<IReceita>) => ({
  id: 'x', name: '', notes: '', created_at: '2026-12-23T10:00:00', ...over,
}) as IReceita;

const lista = [
  receita({ id: 'a', name: 'MORTADELA BOVINA' }),
  receita({ id: 'b', name: 'SALSICHA FRANGO' }),
  receita({ id: 'c', name: 'Kafta' }),
];

const linha = (over: Partial<RascunhoIngrediente>): RascunhoIngrediente => ({
  name: '', quant: '', unit: 'G', ...over,
});

const ingrediente = (over: Partial<IReceitaIngrediente>) => ({
  id: 'i', recipe_id: 'r', name: '', quant_per_kg: 0, unit: 'G', sort_order: 0, ...over,
}) as IReceitaIngrediente;

test('busca vazia ou só espaços devolve tudo', () => {
  assert.equal(filtrarReceitas(lista, '').length, 3);
  assert.equal(filtrarReceitas(lista, '   ').length, 3);
});

test('busca ignora maiúsculas e minúsculas e casa parte do nome', () => {
  assert.deepEqual(filtrarReceitas(lista, 'salsi').map((r) => r.id), ['b']);
  assert.deepEqual(filtrarReceitas(lista, 'KAFTA').map((r) => r.id), ['c']);
});

test('busca sem resultado devolve lista vazia e não altera a original', () => {
  assert.equal(filtrarReceitas(lista, 'pastrami').length, 0);
  assert.equal(lista.length, 3);
});

test('lerNumero aceita vírgula e devolve NaN para texto inválido', () => {
  assert.equal(lerNumero('12,5'), 12.5);
  assert.equal(lerNumero(' 3 '), 3);
  assert.ok(Number.isNaN(lerNumero('abc')));
});

test('validarReceita exige nome, ao menos um ingrediente e quantidade positiva', () => {
  assert.equal(validarReceita('', [linha({ name: 'SAL', quant: '10' })]), 'Informe o nome da receita.');
  assert.equal(validarReceita('KAFTA', [linha({}), linha({ name: '  ' })]), 'Adicione ao menos um ingrediente.');
  assert.equal(validarReceita('KAFTA', [linha({ quant: '10' })]), 'Todo ingrediente precisa de nome.');
  assert.equal(validarReceita('KAFTA', [linha({ name: 'SAL', quant: '0' })]), 'Quantidade inválida para SAL.');
  assert.equal(validarReceita('KAFTA', [linha({ name: 'SAL', quant: '' })]), 'Quantidade inválida para SAL.');
  assert.equal(validarReceita('KAFTA', [linha({ name: 'SAL', quant: '10' })]), null);
});

test('ingredientesDoRascunho ignora linhas vazias e grava nome em maiúsculas', () => {
  const resultado = ingredientesDoRascunho([
    linha({ name: ' sal ', quant: '10,5', unit: 'G' }),
    linha({}),
    linha({ name: 'Cebola', quant: '1', unit: 'UN' }),
  ]);
  assert.deepEqual(resultado, [
    { name: 'SAL', quant: 10.5, unit: 'G' },
    { name: 'CEBOLA', quant: 1, unit: 'UN' },
  ]);
});

test('rascunhosDaReceita devolve as linhas salvas prontas para editar', () => {
  const ings = [
    ingrediente({ name: 'SAL', quant_per_kg: 20, unit: 'G' }),
    ingrediente({ name: 'ÁGUA', quant_per_kg: 0.25, unit: 'L' }),
  ];
  assert.deepEqual(rascunhosDaReceita(ings), [
    { name: 'SAL', quant: '20', unit: 'G' },
    { name: 'ÁGUA', quant: '0.25', unit: 'L' },
  ]);
});

test('calcularIngredientes multiplica pela quantidade de carne', () => {
  const ings = [
    ingrediente({ name: 'SAL', quant_per_kg: 20, unit: 'G' }),
    ingrediente({ name: 'ÁGUA', quant_per_kg: 0.25, unit: 'L' }),
  ];
  assert.deepEqual(calcularIngredientes(ings, 5), [
    { name: 'SAL', unit: 'G', quant: 100 },
    { name: 'ÁGUA', unit: 'L', quant: 1.25 },
  ]);
});
