// Configurações do sistema, guardadas em ESTOQUE_configuracao (uma linha por chave, valor em jsonb).

export interface DadosEmpresa {
  nome: string;
  cnpj: string;
  cabecalho: string; // texto de várias linhas, uma por linha impressa do documento; '' se não configurado
  cidade: string; // usada na data por extenso do documento; '' se não configurada
}

export interface Configuracoes {
  empresas: string[];
  bancos: string[];
  tiposEntrada: string[]; // tipos da entrada de carga, escolhidos na tela de entrada; [] = nenhum cadastrado
  diasVenceEmBreve: number;
  diariaFrango: number;
  diariaBoi: number;
  descontoFrango: number;
  acrescimoFreteKg: number;
  empresa: DadosEmpresa;
}

export interface LinhaConfiguracao {
  chave: string;
  valor: unknown;
}

// Nome da chave no banco para cada campo.
const CHAVES: Record<keyof Configuracoes, string> = {
  empresas: 'empresas',
  bancos: 'bancos',
  tiposEntrada: 'tipos_entrada',
  diasVenceEmBreve: 'dias_vence_em_breve',
  diariaFrango: 'diaria_frango',
  diariaBoi: 'diaria_boi',
  descontoFrango: 'desconto_frango',
  acrescimoFreteKg: 'acrescimo_frete_kg',
  empresa: 'empresa',
};

const ehListaDeTextos = (valor: unknown): valor is string[] =>
  Array.isArray(valor) && valor.every((item) => typeof item === 'string');

const ehNumero = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor);

const ehDadosEmpresa = (valor: unknown): valor is DadosEmpresa => {
  if (typeof valor !== 'object' || valor === null) return false;
  const campos = valor as Record<string, unknown>;
  return typeof campos.nome === 'string' && typeof campos.cnpj === 'string';
};

/** Monta as configurações a partir das linhas do banco. Retorna null se alguma chave estiver faltando ou com tipo errado. */
export function montarConfiguracoes(linhas: LinhaConfiguracao[]): Configuracoes | null {
  const porChave = new Map(linhas.map((linha) => [linha.chave, linha.valor]));

  const empresas = porChave.get(CHAVES.empresas);
  const bancos = porChave.get(CHAVES.bancos);
  const tiposEntrada = porChave.get(CHAVES.tiposEntrada);
  const dias = porChave.get(CHAVES.diasVenceEmBreve);
  const diariaFrango = porChave.get(CHAVES.diariaFrango);
  const diariaBoi = porChave.get(CHAVES.diariaBoi);
  const desconto = porChave.get(CHAVES.descontoFrango);
  const acrescimo = porChave.get(CHAVES.acrescimoFreteKg);
  const empresa = porChave.get(CHAVES.empresa);

  if (!ehListaDeTextos(empresas) || !ehListaDeTextos(bancos) || !ehListaDeTextos(tiposEntrada)) return null;
  if (!ehNumero(dias) || !ehNumero(diariaFrango) || !ehNumero(diariaBoi)) return null;
  if (!ehNumero(desconto) || !ehNumero(acrescimo)) return null;
  if (!ehDadosEmpresa(empresa)) return null;

  return {
    empresas,
    bancos,
    tiposEntrada,
    diasVenceEmBreve: dias,
    diariaFrango,
    diariaBoi,
    descontoFrango: desconto,
    acrescimoFreteKg: acrescimo,
    // Configurações antigas não têm cabeçalho nem cidade: começam vazias.
    empresa: {
      nome: empresa.nome,
      cnpj: empresa.cnpj,
      cabecalho: (empresa as Partial<DadosEmpresa>).cabecalho ?? '',
      cidade: (empresa as Partial<DadosEmpresa>).cidade ?? '',
    },
  };
}

/** Converte as configurações em linhas para gravar no banco. */
export function paraLinhasConfiguracoes(config: Configuracoes): LinhaConfiguracao[] {
  return [
    { chave: CHAVES.empresas, valor: config.empresas },
    { chave: CHAVES.bancos, valor: config.bancos },
    { chave: CHAVES.tiposEntrada, valor: config.tiposEntrada },
    { chave: CHAVES.diasVenceEmBreve, valor: config.diasVenceEmBreve },
    { chave: CHAVES.diariaFrango, valor: config.diariaFrango },
    { chave: CHAVES.diariaBoi, valor: config.diariaBoi },
    { chave: CHAVES.descontoFrango, valor: config.descontoFrango },
    { chave: CHAVES.acrescimoFreteKg, valor: config.acrescimoFreteKg },
    { chave: CHAVES.empresa, valor: config.empresa },
  ];
}
