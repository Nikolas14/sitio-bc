'use client';

import { useState } from 'react';
import { useReceitas } from '@/hooks/useReceitas';
import type { IReceita } from '@/types';
import HeaderInput from '@/components/HeaderInput/HeaderInput';
import SideFooter from '@/components/SideFooter/SideFooter';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import ReceitaForm from './components/ReceitaForm/ReceitaForm';
import ReceitaEdicao from './components/ReceitaEdicao/ReceitaEdicao';
import ReceitaCalculadora from './components/ReceitaCalculadora/ReceitaCalculadora';
import styles from './page.module.css';

// Receitas de produção (fichas por kg de carne): lista e pesquisa na barra lateral,
// cadastro, edição ou calculadora no centro.
export default function ReceitasPage() {
  const { receitas, total, loading, error, busca, setBusca, refresh, salvarReceita, atualizarReceita } = useReceitas();
  const [selecionada, setSelecionada] = useState<IReceita | null>(null);
  const [modo, setModo] = useState<'nova' | 'editar' | null>(null);
  // Muda a cada edição salva, para a calculadora recarregar os ingredientes.
  const [versao, setVersao] = useState(0);

  const abrirNova = () => {
    setModo('nova');
    setSelecionada(null);
  };

  const abrirReceita = (receita: IReceita) => {
    setModo(null);
    setSelecionada(receita);
  };

  const aoEditarSalvo = (receita: IReceita) => {
    setModo(null);
    setSelecionada(receita);
    setVersao((v) => v + 1);
  };

  return (
    <PageLayout>
      <Sidebar>
        <div className={styles.filterHeader}>
          <HeaderInput
            titulo="Receitas"
            valor={busca}
            setValor={setBusca}
            labelDescricao="Pesquisar"
            placeholder="Nome da receita..."
          />
          <button type="button" className={styles.novaBtn} onClick={abrirNova}>
            + Nova receita
          </button>
        </div>

        <div className={styles.scrollArea}>
          {loading ? (
            <p className={styles.statusMsg}>Buscando receitas...</p>
          ) : error ? (
            <p className={`${styles.statusMsg} ${styles.statusError}`}>Erro: {error}</p>
          ) : total === 0 ? (
            <p className={styles.statusMsg}>Nenhuma receita cadastrada.</p>
          ) : receitas.length === 0 ? (
            <p className={styles.statusMsg}>Nenhuma receita encontrada.</p>
          ) : (
            receitas.map((receita) => (
              <ReceitaCard
                key={receita.id}
                receita={receita}
                selected={modo !== 'nova' && selecionada?.id === receita.id}
                onClick={() => abrirReceita(receita)}
              />
            ))
          )}
        </div>

        <SideFooter onRefresh={refresh} refreshLabel="Sincronizar Dados" />
      </Sidebar>

      <Main>
        {modo === 'nova' ? (
          <ReceitaForm
            titulo="Nova receita"
            salvar={salvarReceita}
            onSalvo={abrirReceita}
            onCancelar={() => setModo(null)}
          />
        ) : modo === 'editar' && selecionada ? (
          <ReceitaEdicao
            key={selecionada.id}
            receita={selecionada}
            atualizarReceita={atualizarReceita}
            onSalvo={aoEditarSalvo}
            onCancelar={() => setModo(null)}
          />
        ) : selecionada ? (
          <ReceitaCalculadora
            key={`${selecionada.id}-${versao}`}
            receita={selecionada}
            onEditar={() => setModo('editar')}
          />
        ) : (
          <div className={styles.emptyState}>
            <span>🍖</span>
            <p>Selecione uma receita ou crie uma nova</p>
          </div>
        )}
      </Main>
    </PageLayout>
  );
}

interface ReceitaCardProps {
  receita: IReceita;
  selected: boolean;
  onClick: () => void;
}

function ReceitaCard({ receita, selected, onClick }: ReceitaCardProps) {
  return (
    <div
      className={`${styles.card} ${selected ? styles.cardActive : ''}`}
      onClick={onClick}
    >
      <p className={styles.name}>{receita.name}</p>
      {receita.notes && <p className={styles.notes}>{receita.notes}</p>}
    </div>
  );
}
