'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/api/supabase';
import { ITransaction } from '@/types';
import { filtrarEntradas } from '@/utils/entradas';

// Só entradas: AJUSTE de conferência tem type IN mas não é entrada de carga.
const SELECT_ENTRADAS = '*, usuario:ESTOQUE_usuario(nome)';

export function useEntradas() {
  const [entradas, setEntradas] = useState<ITransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busca, setBusca] = useState('');

  const consultarEntradas = useCallback(() =>
    supabase
      .from('ESTOQUE_transaction')
      .select(SELECT_ENTRADAS)
      .eq('type', 'IN')
      .eq('status', 'ENTRADA')
      .order('created_at', { ascending: false })
      .then(({ data: rows, error: supabaseError }) => {
        setError(supabaseError ? supabaseError.message : null);
        setEntradas((rows as unknown as ITransaction[]) || []);
        setLoading(false);
      }), []);

  useEffect(() => {
    consultarEntradas();
  }, [consultarEntradas]);

  const fetchEntradas = useCallback(() => {
    setLoading(true);
    return consultarEntradas();
  }, [consultarEntradas]);

  const filtradas = useMemo(
    () => filtrarEntradas(entradas, busca),
    [entradas, busca]
  );

  return {
    entradas: filtradas,
    loading,
    error,
    busca,
    setBusca,
    refresh: fetchEntradas,
  };
}
