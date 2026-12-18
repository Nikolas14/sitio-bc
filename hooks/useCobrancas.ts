import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/api/supabase';
import { ITransaction } from '@/types';

// ocultarConcluidos: quando true, a consulta já traz só as cobranças abertas.
// Concluídas são a maior parte do histórico; baixá-las à toa deixava a tela lenta.
export function useCobrancas(ocultarConcluidos: boolean) {
  const [transactions, setTransactions] = useState<ITransaction[]>([]);
  const [concludedCount, setConcludedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCobrancas = useCallback(async () => {
    setLoading(true);
    try {
      let lista = supabase
        .from('ESTOQUE_transaction')
        .select('*')
        .eq('type', 'OUT') // Somente vendas
        .or('status.is.null,status.neq.AJUSTE') // Ajuste de conferência não é cobrança
        .order('created_at', { ascending: false });

      // Status nulo precisa entrar de propósito: "neq" sozinho deixaria essas linhas de fora.
      if (ocultarConcluidos) lista = lista.or('status.is.null,status.neq.CONCLUIDO');

      const [{ data, error: listaError }, { count, error: contagemError }] = await Promise.all([
        lista,
        supabase
          .from('ESTOQUE_transaction')
          .select('id', { count: 'exact', head: true })
          .eq('type', 'OUT')
          .eq('status', 'CONCLUIDO'),
      ]);

      if (listaError) throw listaError;
      if (contagemError) throw contagemError;

      setTransactions((data as ITransaction[]) || []);
      setConcludedCount(count ?? 0);
      setError(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [ocultarConcluidos]);

  useEffect(() => {
    fetchCobrancas();
  }, [fetchCobrancas]);

  return {
    transactions,
    concludedCount,
    loading,
    error,
    refresh: fetchCobrancas
  };
}
