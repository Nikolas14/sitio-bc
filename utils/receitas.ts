import type { IReceita, IReceitaIngrediente, UnidadeReceita } from '@/types';

export const ROTULO_UNIDADE: Record<UnidadeReceita, string> = {
  G: 'g',
  KG: 'kg',
  ML: 'ml',
  L: 'L',
  UN: 'un',
  MAÇO: 'maço',
};

// Filtra as receitas pelo nome. Busca vazia não filtra.
export function filtrarReceitas(receitas: IReceita[], busca: string): IReceita[] {
  const termo = busca.trim().toLowerCase();
  if (!termo) return receitas;

  return receitas.filter((r) => r.name.toLowerCase().includes(termo));
}

// Converte o texto digitado (aceita vírgula) em número. Texto inválido vira NaN.
export function lerNumero(texto: string): number {
  return Number(texto.trim().replace(',', '.'));
}

export interface RascunhoIngrediente {
  name: string;
  quant: string;
  unit: UnidadeReceita;
}

export interface IngredienteSalvo {
  name: string;
  quant: number;
  unit: UnidadeReceita;
}

// Ingredientes salvos viram linhas editáveis no formulário.
export function rascunhosDaReceita(ingredientes: IReceitaIngrediente[]): RascunhoIngrediente[] {
  return ingredientes.map((i) => ({
    name: i.name,
    quant: String(Number(i.quant_per_kg)),
    unit: i.unit,
  }));
}

// Linha totalmente vazia é ignorada; as demais são convertidas para salvar.
export function ingredientesDoRascunho(rascunhos: RascunhoIngrediente[]): IngredienteSalvo[] {
  return rascunhos
    .filter((r) => r.name.trim() || r.quant.trim())
    .map((r) => ({ name: r.name.trim().toUpperCase(), quant: lerNumero(r.quant), unit: r.unit }));
}

// Devolve a primeira mensagem de erro do formulário, ou null se estiver pronto para salvar.
export function validarReceita(nome: string, rascunhos: RascunhoIngrediente[]): string | null {
  if (!nome.trim()) return 'Informe o nome da receita.';

  const linhas = rascunhos.filter((r) => r.name.trim() || r.quant.trim());
  if (linhas.length === 0) return 'Adicione ao menos um ingrediente.';

  for (const linha of linhas) {
    if (!linha.name.trim()) return 'Todo ingrediente precisa de nome.';
    const quant = lerNumero(linha.quant);
    if (!Number.isFinite(quant) || quant <= 0) {
      return `Quantidade inválida para ${linha.name.trim()}.`;
    }
  }
  return null;
}

export interface IngredienteCalculado {
  name: string;
  unit: UnidadeReceita;
  quant: number;
}

// Quantidade de cada ingrediente para o kg de carne informado.
export function calcularIngredientes(ingredientes: IReceitaIngrediente[], kgCarne: number): IngredienteCalculado[] {
  return ingredientes.map((i) => ({
    name: i.name,
    unit: i.unit,
    quant: Number(i.quant_per_kg) * kgCarne,
  }));
}
