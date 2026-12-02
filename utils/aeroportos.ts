// Cadastro de aeroportos (ESTOQUE_aeroporto). O nome segue o padrão "NOME (CÓDIGO)", ex.: "GUARULHOS (GRU)".

export interface Aeroporto {
  id: string;
  nome: string;
  taxa_kg: number;
}

const PADRAO_NOME = /^(.+) \(([A-Z]{3})\)$/;

export function montarNomeAeroporto(nome: string, codigo: string): string {
  return `${nome.trim().toUpperCase()} (${codigo.trim().toUpperCase()})`;
}

/** Separa "GUARULHOS (GRU)" em nome e código. Se o texto fugir do padrão, devolve tudo no nome e código vazio. */
export function separarNomeAeroporto(nome: string): { nome: string; codigo: string } {
  const encontrado = PADRAO_NOME.exec(nome);
  return encontrado ? { nome: encontrado[1], codigo: encontrado[2] } : { nome, codigo: '' };
}

/** Taxa por kg do aeroporto do cliente. O cliente guarda o mesmo nome do cadastro, então a busca é exata. */
export function taxaDoAeroporto(aeroportos: Aeroporto[], nomeCliente: string | null | undefined): number | null {
  if (!nomeCliente) return null;
  const alvo = nomeCliente.trim().toUpperCase();
  return aeroportos.find((aeroporto) => aeroporto.nome === alvo)?.taxa_kg ?? null;
}
