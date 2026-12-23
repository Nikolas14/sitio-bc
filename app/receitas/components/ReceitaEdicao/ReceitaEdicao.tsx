'use client';

import type { IReceita } from '@/types';
import { useReceitaIngredientes, type NovaReceita } from '@/hooks/useReceitas';
import { rascunhosDaReceita } from '@/utils/receitas';
import ReceitaForm from '../ReceitaForm/ReceitaForm';
import styles from './ReceitaEdicao.module.css';

interface ReceitaEdicaoProps {
  receita: IReceita;
  atualizarReceita: (id: string, nova: NovaReceita, idsAnteriores: string[]) => Promise<IReceita>;
  onSalvo: (receita: IReceita) => void;
  onCancelar: () => void;
}

// Carrega os ingredientes salvos e só então abre o formulário preenchido.
export default function ReceitaEdicao({ receita, atualizarReceita, onSalvo, onCancelar }: ReceitaEdicaoProps) {
  const { ingredientes, loading, error } = useReceitaIngredientes(receita.id);

  if (loading) return <p className={styles.status}>Carregando receita...</p>;
  if (error) return <p className={`${styles.status} ${styles.statusErro}`}>Erro: {error}</p>;

  const idsAnteriores = ingredientes.map((i) => i.id);

  return (
    <ReceitaForm
      titulo="Editar receita"
      inicial={{
        name: receita.name,
        notes: receita.notes,
        ingredientes: rascunhosDaReceita(ingredientes),
      }}
      salvar={(nova) => atualizarReceita(receita.id, nova, idsAnteriores)}
      onSalvo={onSalvo}
      onCancelar={onCancelar}
    />
  );
}
