// 1. Definição do Produto
export interface IProduct {
  id: number;
  name: string;
  type?: string;
  current_stock: number;
  price: number;
  weightAlt?: number;
  group?: string;
  onList?: boolean;
  ativo?: boolean;
}

export interface ICustomer {
  id: string;
  name: string;
  cpf: string;
  address: string;
  cep: string;
  phone: string;
  city: string;
  airport: string;
  pickup_person: string;
  pickup_cpf: string;
  alternative_pickup_person: string;
  alternative_pickup_cpf: string;
  notes: string;
  discount_percent: number;
  created_at?: string;
  updated_at?: string;
}

export interface IEmployee {
  id: string;
  name: string;
  group_name: string;
  phone: string;
  cpf: string;
  rg: string;
  pix_key: string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface IAttendance {
  id: string;
  employee_id: string;
  work_date: string; // YYYY-MM-DD
  confirmed: boolean; // vai em pelo menos um abate (derivado de frango ou boi)
  frango: boolean; // confirmou para o abate do frango
  boi: boolean; // confirmou para o abate do boi
  received_chicken: boolean; // recebeu o frango (só faz sentido para quem foi no frango)
  present_frango: boolean | null; // foi no abate do frango; null = ainda não lançado
  present_boi: boolean | null; // foi no abate do boi; null = ainda não lançado
  extra: number; // valor extra da semana, somado ao total (pode ser negativo); 0 = nenhum
  created_at?: string;
}

export interface IAbateDay {
  work_date: string; // YYYY-MM-DD, segunda-feira da semana
  frango: boolean; // a semana tem abate de frango
  boi: boolean; // a semana tem abate de boi
  signed_at: string | null; // lista assinada em
}

export interface ITransaction {
  id: string;
  type: 'IN' | 'OUT';
  customer_vendor: string;
  customer_id?: string | null;
  // Join com ESTOQUE_customer (só o aeroporto), quando a venda tem cliente vinculado
  ESTOQUE_customer?: { airport: string } | null;
  total_price: number;
  total_kg: number;
  created_at: string;
  serial_number: string;
  shipping_cost?: number;
  tax_amount?: number;
  discount_percent: number;
  status: 'PENDENTE' | 'ENVIADO' | 'COBRADO' | 'CONCLUIDO' | 'ENTRADA' | 'AJUSTE';
  // Quem lançou (join com ESTOQUE_usuario); null em transações antigas, de antes dos usuários
  usuario?: { nome: string } | null;
  paid_amount: number; 
}

export interface IOperation {
  id: number;
  transaction_id?: string; // ID que liga ao ITransaction
  product_id?: number;      // ID que liga ao IProduct
  created_at: string;
  type: 'IN' | 'OUT';
  quant: number;
  // Preço/kg congelado no momento do lançamento (fallback: preço atual do produto)
  unit_price?: number | null;
  // Joins do Supabase para o Extrato Detalhado
  ESTOQUE_transaction?: {
    customer_vendor: string;
    serial_number: string;
  };
  // Joins do Supabase para o Recibo de Venda
  ESTOQUE_product?: {
    name: string;
    price: number;
  };
}

export interface IReceiptProduct {
  name: string;
  price: number;
}

export interface IReceiptItem {
  product_id?: number | null;
  quant: number;
  unit_price?: number | null;
  ESTOQUE_product: IReceiptProduct | null;
}

export interface IBoleto {
  id: string;
  numero: string;
  empresa: string;
  vencimento: string; // YYYY-MM-DD
  valor: number;
  paid_at: string | null; // null = em aberto
  banco: string;
  created_at?: string;
  updated_at?: string;
}

// 4. Usuários e permissões
export type TelaChave =
  | 'venda' | 'entrada' | 'cobranca' | 'contas_pagar' | 'documentos'
  | 'func_chamada' | 'func_frequencia' | 'func_historico' | 'func_sorteio'
  | 'saldo' | 'estoque' | 'estoque_detalhado'
  | 'projecao' | 'projecao_lista' | 'projecao_imprimir'
  | 'configuracoes' | 'lista_preco' | 'conferencia' | 'historico' | 'entradas' | 'receitas'
  | 'cadastro_produto' | 'cadastro_cliente' | 'cadastro_funcionarios' | 'cadastro_aeroporto';

export interface Usuario {
  id: string;
  login: string;
  nome: string;
  is_master: boolean;
  telas: TelaChave[];
  pode_excluir: boolean;
  ativo: boolean;
}

export interface IReceita {
  id: string;
  name: string;
  notes: string;
  created_at: string;
}

export const UNIDADES_RECEITA = ['G', 'KG', 'ML', 'L', 'UN', 'MAÇO'] as const;
export type UnidadeReceita = (typeof UNIDADES_RECEITA)[number];

export interface IReceitaIngrediente {
  id: string;
  recipe_id: string;
  name: string;
  quant_per_kg: number;
  unit: UnidadeReceita;
  sort_order: number;
}

export const STATUS_COBRANCA =['PENDENTE', 'ENVIADO', 'COBRADO', 'CONCLUIDO'];
export const TIPOS_PRODUTOS = ['FRANGO', 'CARNE', 'EMBUTIDOS', 'SORVETE', 'PEIXE', 'OUTROS', 'EXTRA', 'INTERNO', 'ISOPOR'];
