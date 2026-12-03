'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/api/supabase';
import { ITransaction } from '@/types';

// Traz também o nome de quem lançou (ESTOQUE_transaction.usuario_id → ESTOQUE_usuario)
const SELECT_TRANSACOES = '*, usuario:ESTOQUE_usuario(nome)';

export function useTransactions() {
  const [transactions, setTransactions] = useState<ITransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Busca inicial das transações
  const fetchTransactions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('ESTOQUE_transaction')
      .select(SELECT_TRANSACOES)
      .order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setError(null);
    }

    setTransactions((data as unknown as ITransaction[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    supabase
      .from('ESTOQUE_transaction')
      .select(SELECT_TRANSACOES)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setError(error.message);
        } else {
          setError(null);
        }

        setTransactions((data as unknown as ITransaction[]) || []);
        setLoading(false);
      });
  }, []);

  // Lógica de filtragem memoizada para performance
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const matchName = t.customer_vendor.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDate = filterDate ? t.created_at.startsWith(filterDate) : true;
      return matchName && matchDate;
    });
  }, [transactions, searchTerm, filterDate]);

  return {
    transactions: filteredTransactions,
    loading,
    error,
    searchTerm,
    setSearchTerm,
    filterDate,
    setFilterDate,
    refresh: fetchTransactions,
  };
}