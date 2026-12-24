'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/api/supabase';
import { IReceita, IReceitaIngrediente, UnidadeReceita } from '@/types';
import { filtrarReceitas } from '@/utils/receitas';

export interface NovaReceita {
  name: string;
  notes: string;
  ingredientes: { name: string; quant: number; unit: UnidadeReceita }[];
}

export function useReceitas() {
  const [receitas, setReceitas] = useState<IReceita[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busca, setBusca] = useState('');

  const consultarReceitas = useCallback(() =>
    supabase
      .from('ESTOQUE_recipe')
      .select('id, name, notes, created_at')
      .order('name', { ascending: true })
      .then(({ data: rows, error: supabaseError }) => {
        setError(supabaseError ? supabaseError.message : null);
        setReceitas((rows as IReceita[]) || []);
        setLoading(false);
      }), []);

  useEffect(() => {
    consultarReceitas();
  }, [consultarReceitas]);

  const fetchReceitas = useCallback(() => {
    setLoading(true);
    return consultarReceitas();
  }, [consultarReceitas]);

  // Grava a receita e depois os ingredientes. Sem transação no cliente: se os
  // ingredientes falharem, a receita recém-criada é apagada para não ficar órfã.
  const salvarReceita = useCallback(async (nova: NovaReceita): Promise<IReceita> => {
    const { data: criada, error: erroReceita } = await supabase
      .from('ESTOQUE_recipe')
      .insert({ name: nova.name, notes: nova.notes })
      .select('id, name, notes, created_at')
      .single();
    if (erroReceita || !criada) throw new Error(erroReceita?.message ?? 'Receita não foi criada.');

    const receitaCriada = criada as IReceita;
    const { error: erroIngredientes } = await supabase
      .from('ESTOQUE_recipe_ingredient')
      .insert(nova.ingredientes.map((i, ordem) => ({
        recipe_id: receitaCriada.id,
        name: i.name,
        quant_per_kg: i.quant,
        unit: i.unit,
        sort_order: ordem,
      })));
    if (erroIngredientes) {
      await supabase.from('ESTOQUE_recipe').delete().eq('id', receitaCriada.id);
      throw new Error(erroIngredientes.message);
    }

    consultarReceitas();
    return receitaCriada;
  }, [consultarReceitas]);

  // Atualiza nome e observações e troca os ingredientes. Os novos são gravados antes de
  // apagar os antigos: se a gravação falhar, a receita continua com os ingredientes de antes.
  const atualizarReceita = useCallback(async (
    id: string,
    nova: NovaReceita,
    idsAnteriores: string[]
  ): Promise<IReceita> => {
    const { data: atualizada, error: erroReceita } = await supabase
      .from('ESTOQUE_recipe')
      .update({ name: nova.name, notes: nova.notes, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id, name, notes, created_at')
      .single();
    if (erroReceita || !atualizada) throw new Error(erroReceita?.message ?? 'Receita não foi atualizada.');

    const { error: erroNovos } = await supabase
      .from('ESTOQUE_recipe_ingredient')
      .insert(nova.ingredientes.map((i, ordem) => ({
        recipe_id: id,
        name: i.name,
        quant_per_kg: i.quant,
        unit: i.unit,
        sort_order: ordem,
      })));
    if (erroNovos) throw new Error(erroNovos.message);

    if (idsAnteriores.length > 0) {
      const { error: erroAntigos } = await supabase
        .from('ESTOQUE_recipe_ingredient')
        .delete()
        .in('id', idsAnteriores);
      if (erroAntigos) {
        throw new Error('Ingredientes novos salvos, mas os antigos não foram apagados: ' + erroAntigos.message);
      }
    }

    consultarReceitas();
    return atualizada as IReceita;
  }, [consultarReceitas]);

  const filtradas = useMemo(
    () => filtrarReceitas(receitas, busca),
    [receitas, busca]
  );

  return {
    receitas: filtradas,
    total: receitas.length,
    loading,
    error,
    busca,
    setBusca,
    refresh: fetchReceitas,
    salvarReceita,
    atualizarReceita,
  };
}

// Ingredientes de uma receita, na ordem em que foram cadastrados.
// Quem usa deve dar key={receitaId} para remontar ao trocar de receita.
export function useReceitaIngredientes(receitaId: string) {
  const [ingredientes, setIngredientes] = useState<IReceitaIngrediente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('ESTOQUE_recipe_ingredient')
      .select('id, recipe_id, name, quant_per_kg, unit, sort_order')
      .eq('recipe_id', receitaId)
      .order('sort_order', { ascending: true })
      .then(({ data: rows, error: supabaseError }) => {
        setError(supabaseError ? supabaseError.message : null);
        setIngredientes((rows as IReceitaIngrediente[]) || []);
        setLoading(false);
      });
  }, [receitaId]);

  return { ingredientes, loading, error };
}
