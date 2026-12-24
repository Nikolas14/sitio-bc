import type { TelaChave, Usuario } from '@/types';

// Telas que um usuário comum pode receber. A ordem segue as seções de app/page.tsx.
export const TELAS: { chave: TelaChave; titulo: string; secao: string; rotas: string[] }[] = [
  { chave: 'venda', titulo: 'Caixa / Venda', secao: 'Operação do dia', rotas: ['/mov/venda'] },
  { chave: 'entrada', titulo: 'Entrada de Carga', secao: 'Operação do dia', rotas: ['/mov/entrada'] },
  { chave: 'cobranca', titulo: 'Cobrança', secao: 'Operação do dia', rotas: ['/cobranca'] },
  { chave: 'contas_pagar', titulo: 'Boletos', secao: 'Contas a pagar', rotas: ['/contas-pagar'] },
  { chave: 'documentos', titulo: 'Documentos', secao: 'Contas a pagar', rotas: ['/documentos'] },
  { chave: 'func_chamada', titulo: 'Lista de chamada', secao: 'Funcionários', rotas: ['/funcionarios/lista-chamada'] },
  { chave: 'func_frequencia', titulo: 'Frequência', secao: 'Funcionários', rotas: ['/funcionarios/frequencia'] },
  { chave: 'func_historico', titulo: 'Histórico de frequência', secao: 'Funcionários', rotas: ['/funcionarios/historico'] },
  { chave: 'func_sorteio', titulo: 'Sorteio do frango', secao: 'Funcionários', rotas: ['/funcionarios/sorteio'] },
  { chave: 'saldo', titulo: 'Resumo / Saldo', secao: 'Estoque', rotas: ['/projecao/saldo'] },
  { chave: 'estoque', titulo: 'Estoque Geral', secao: 'Estoque', rotas: ['/estoque'] },
  { chave: 'estoque_detalhado', titulo: 'Estoque Detalhado', secao: 'Estoque', rotas: ['/estoque/detalhado'] },
  { chave: 'projecao', titulo: 'Nova Projeção', secao: 'Projeções', rotas: ['/projecao', '/pedidos'] },
  { chave: 'projecao_lista', titulo: 'Lista projeção', secao: 'Projeções', rotas: ['/projecao/lista'] },
  { chave: 'projecao_imprimir', titulo: 'Imprimir pedido', secao: 'Projeções', rotas: ['/projecao/imprimir'] },
  { chave: 'receitas', titulo: 'Receitas', secao: 'Produção', rotas: ['/receitas'] },
  { chave: 'configuracoes', titulo: 'Configurações', secao: 'Sistema', rotas: ['/configuracoes'] },
  { chave: 'lista_preco', titulo: 'Catálogo de Preços', secao: 'Catálogo e planejamento', rotas: ['/lista_preco'] },
  { chave: 'conferencia', titulo: 'Conferência', secao: 'Catálogo e planejamento', rotas: ['/estoque/conferencia'] },
  { chave: 'historico', titulo: 'Histórico', secao: 'Catálogo e planejamento', rotas: ['/transacoes'] },
  { chave: 'entradas', titulo: 'Entradas', secao: 'Catálogo e planejamento', rotas: ['/cobranca/entrada'] },
  { chave: 'cadastro_produto', titulo: 'Produtos', secao: 'Cadastros', rotas: ['/cadastro/produto'] },
  { chave: 'cadastro_cliente', titulo: 'Clientes', secao: 'Cadastros', rotas: ['/cadastro/cliente'] },
  { chave: 'cadastro_funcionarios', titulo: 'Funcionários', secao: 'Cadastros', rotas: ['/cadastro/funcionarios'] },
  { chave: 'cadastro_aeroporto', titulo: 'Aeroportos', secao: 'Cadastros', rotas: ['/cadastro/aeroporto'] },
];

// Rota fora das telas: só o master acessa. '/' é sempre liberada para quem está logado.
type Destino = TelaChave | 'usuarios' | 'livre';

// Casa a rota mais específica: '/x' casa '/x' e '/x/...', nunca '/xy'.
export function telaDaRota(pathname: string): Destino | null {
  if (pathname === '/') return 'livre';
  if (pathname === '/usuarios' || pathname.startsWith('/usuarios/')) return 'usuarios';

  let melhor: { chave: TelaChave; tamanho: number } | null = null;
  for (const tela of TELAS) {
    for (const rota of tela.rotas) {
      const casa = pathname === rota || pathname.startsWith(rota + '/');
      if (casa && (!melhor || rota.length > melhor.tamanho)) {
        melhor = { chave: tela.chave, tamanho: rota.length };
      }
    }
  }
  return melhor ? melhor.chave : null;
}

// Aceita só chaves que existem em TELAS (o que vier do corpo da requisição é texto livre).
export function telasValidas(valor: unknown): TelaChave[] {
  if (!Array.isArray(valor)) return [];
  const chaves = new Set<string>(TELAS.map((tela) => tela.chave));
  return valor.filter((item): item is TelaChave => typeof item === 'string' && chaves.has(item));
}

export function podeAcessar(usuario: Pick<Usuario, 'is_master' | 'telas'>, pathname: string): boolean {
  if (usuario.is_master) return true;
  const destino = telaDaRota(pathname);
  if (destino === 'livre') return true;
  if (destino === 'usuarios' || destino === null) return false;
  return usuario.telas.includes(destino);
}
