import test from 'node:test';
import assert from 'node:assert/strict';
import type { TelaChave } from '@/types';
import { telaDaRota, podeAcessar } from './telas.ts';

test('rota mais específica ganha', () => {
  assert.equal(telaDaRota('/estoque/detalhado'), 'estoque_detalhado');
  assert.equal(telaDaRota('/estoque/conferencia'), 'conferencia');
  assert.equal(telaDaRota('/estoque'), 'estoque');
  assert.equal(telaDaRota('/cobranca/123'), 'cobranca');
  assert.equal(telaDaRota('/cobranca/entrada'), 'entradas');
  assert.equal(telaDaRota('/receitas'), 'receitas');
  assert.equal(telaDaRota('/cadastro/cliente'), 'cadastro_cliente');
  assert.equal(telaDaRota('/cadastro/produto'), 'cadastro_produto');
  assert.equal(telaDaRota('/cadastro/funcionarios'), 'cadastro_funcionarios');
  assert.equal(telaDaRota('/cadastro/aeroporto'), 'cadastro_aeroporto');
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
  for (const r of ['/mov/venda','/mov/entrada','/cobranca','/contas-pagar','/funcionarios/lista-chamada','/funcionarios/frequencia','/funcionarios/historico','/funcionarios/sorteio','/documentos','/projecao/saldo','/estoque','/estoque/detalhado','/projecao','/projecao/lista','/projecao/imprimir','/configuracoes','/lista_preco','/estoque/conferencia','/transacoes','/cobranca/entrada','/receitas'])
    assert.notEqual(telaDaRota(r), null, r);
});
