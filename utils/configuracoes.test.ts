import test from 'node:test';
import assert from 'node:assert/strict';
import { montarConfiguracoes, type LinhaConfiguracao } from './configuracoes.ts';

const linhasBase = (empresa: unknown): LinhaConfiguracao[] => [
  { chave: 'empresas', valor: [] },
  { chave: 'bancos', valor: [] },
  { chave: 'tipos_entrada', valor: [] },
  { chave: 'dias_vence_em_breve', valor: 5 },
  { chave: 'diaria_frango', valor: 150 },
  { chave: 'diaria_boi', valor: 200 },
  { chave: 'desconto_frango', valor: 10 },
  { chave: 'acrescimo_frete_kg', valor: 0.5 },
  { chave: 'empresa', valor: empresa },
];

test('diárias de frango e boi vêm das configurações', () => {
  const config = montarConfiguracoes(linhasBase({ nome: 'LOJA', cnpj: '1' }));
  assert.ok(config);
  assert.equal(config.diariaFrango, 150);
  assert.equal(config.diariaBoi, 200);
});

test('tipos de entrada vêm das configurações', () => {
  const linhas = linhasBase({ nome: 'LOJA', cnpj: '1' }).map((linha) =>
    linha.chave === 'tipos_entrada' ? { ...linha, valor: ['ABATE', 'COMPRA'] } : linha,
  );
  const config = montarConfiguracoes(linhas);
  assert.ok(config);
  assert.deepEqual(config.tiposEntrada, ['ABATE', 'COMPRA']);
});

test('sem a diária do boi no banco, a configuração é inválida', () => {
  const semBoi = linhasBase({ nome: 'LOJA', cnpj: '1' }).filter((linha) => linha.chave !== 'diaria_boi');
  assert.equal(montarConfiguracoes(semBoi), null);
});

test('empresa sem cabeçalho nem cidade (configuração antiga) carrega com campos vazios', () => {
  const config = montarConfiguracoes(linhasBase({ nome: 'LOJA', cnpj: '1' }));
  assert.ok(config);
  assert.deepEqual(config.empresa, { nome: 'LOJA', cnpj: '1', cabecalho: '', cidade: '' });
});

test('empresa com cabeçalho e cidade mantém os valores', () => {
  const config = montarConfiguracoes(
    linhasBase({ nome: 'LOJA', cnpj: '1', cabecalho: 'B"H\nSociedade', cidade: 'Belém' }),
  );
  assert.ok(config);
  assert.equal(config.empresa.cabecalho, 'B"H\nSociedade');
  assert.equal(config.empresa.cidade, 'Belém');
});

test('empresa sem nome continua inválida', () => {
  assert.equal(montarConfiguracoes(linhasBase({ cnpj: '1' })), null);
});
