import test from 'node:test';
import assert from 'node:assert/strict';
import { sessaoExpirada, normalizarLogin, loginValido, loginParaEmail } from './sessao.ts';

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
