import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/api/supabase';
import type { Aeroporto } from '@/utils/aeroportos';

export interface DadosAeroporto {
  nome: string;
  taxa: number;
}

// Lista de aeroportos cadastrados, em ordem alfabética, com salvar e excluir.
export function useAeroportos() {
  const [aeroportos, setAeroportos] = useState<Aeroporto[]>([]);
  // Quantos clientes usam cada aeroporto, pelo nome.
  const [contagens, setContagens] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    const [aeroportosResult, clientesResult] = await Promise.all([
      supabase.from('ESTOQUE_aeroporto').select('id, nome, taxa_kg').order('nome', { ascending: true }),
      supabase.from('ESTOQUE_customer').select('airport'),
    ]);

    const erro = aeroportosResult.error ?? clientesResult.error;
    if (erro) {
      setError(erro.message);
    } else {
      // numeric chega do banco como texto
      setAeroportos((aeroportosResult.data ?? []).map((linha) => ({ id: linha.id, nome: linha.nome, taxa_kg: Number(linha.taxa_kg) })));

      const porNome: Record<string, number> = {};
      for (const cliente of clientesResult.data ?? []) {
        if (cliente.airport) porNome[cliente.airport] = (porNome[cliente.airport] ?? 0) + 1;
      }
      setContagens(porNome);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void carregar();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [carregar]);

  /**
   * Cria ou altera um aeroporto. Se o nome mudar, os clientes que usavam o nome antigo são atualizados.
   * Retorna a mensagem de erro, ou null se deu certo.
   */
  const salvar = async (dados: DadosAeroporto, idAtual: string | null, nomeAnterior: string | null): Promise<string | null> => {
    const payload = { nome: dados.nome, taxa_kg: dados.taxa, updated_at: new Date().toISOString() };

    const resultado = idAtual
      ? await supabase.from('ESTOQUE_aeroporto').update(payload).eq('id', idAtual)
      : await supabase.from('ESTOQUE_aeroporto').insert(payload);

    if (resultado.error) {
      return resultado.error.code === '23505'
        ? 'Já existe um aeroporto com esse nome e código.'
        : resultado.error.message;
    }

    if (idAtual && nomeAnterior && nomeAnterior !== dados.nome) {
      const { error: clientesError } = await supabase
        .from('ESTOQUE_customer')
        .update({ airport: dados.nome })
        .eq('airport', nomeAnterior);
      if (clientesError) return `Aeroporto salvo, mas os clientes não foram atualizados: ${clientesError.message}`;
    }

    await carregar();
    return null;
  };

  /** Exclui o aeroporto, desde que nenhum cliente esteja usando. Retorna a mensagem de erro, ou null se deu certo. */
  const excluir = async (id: string, nome: string): Promise<string | null> => {
    const { count, error: contagemError } = await supabase
      .from('ESTOQUE_customer')
      .select('id', { count: 'exact', head: true })
      .eq('airport', nome);
    if (contagemError) return contagemError.message;
    if ((count ?? 0) > 0) return `Não dá para excluir: ${count} cliente(s) usam ${nome}.`;

    const { error: deleteError } = await supabase.from('ESTOQUE_aeroporto').delete().eq('id', id);
    if (deleteError) return deleteError.message;

    await carregar();
    return null;
  };

  return { aeroportos, contagens, loading, error, salvar, excluir };
}
