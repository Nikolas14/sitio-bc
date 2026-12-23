'use client';

import { useMemo, useState } from 'react';
import styles from './page.module.css';

import { useEntradas } from '@/hooks/useEntradas';
import { useTransactionItems } from '@/hooks/useTransactionItems';
import { ITransaction } from '@/types';

import HeaderInput from '@/components/HeaderInput/HeaderInput';
import SideFooter from '@/components/SideFooter/SideFooter';
import TransactionItemsTable from '@/app/transacoes/components/TransactionItemsTable/TransactionItemsTable';
import TransactionReceiptHeader from '@/app/transacoes/components/TransactionReceiptHeader/TransactionReceiptHeader';
import { PageLayout, Sidebar, Main, PageState } from '@/components/PageLayout/PageLayout';

// Consulta de entradas (IN com status ENTRADA). Só leitura: estorno fica em /transacoes.
export default function EntradasPage() {
  const { entradas, loading, error, busca, setBusca, refresh } = useEntradas();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { items, loading: itemsLoading } = useTransactionItems(selectedId);

  const active = useMemo(
    () => entradas.find((t) => t.id === selectedId),
    [entradas, selectedId]
  );

  return (
    <PageLayout>
      <Sidebar>
        <div className={styles.filterHeader}>
          <HeaderInput
            titulo="Entradas"
            valor={busca}
            setValor={setBusca}
            labelDescricao="Pesquisar"
            placeholder="Referência ou cupom..."
          />
        </div>

        <div className={styles.scrollArea}>
          {loading ? (
            <p className={styles.statusMsg}>Buscando entradas...</p>
          ) : entradas.length === 0 ? (
            <p className={styles.statusMsg}>Nenhuma entrada encontrada.</p>
          ) : (
            entradas.map((t) => (
              <EntradaCard
                key={t.id}
                entrada={t}
                selected={selectedId === t.id}
                onClick={setSelectedId}
              />
            ))
          )}
        </div>

        <SideFooter onRefresh={refresh} refreshLabel="Sincronizar Dados" />
      </Sidebar>

      <Main>
        {error ? (
          <PageState kind="error" message={`Erro: ${error}`} />
        ) : active ? (
          <div className={styles.receipt}>
            <TransactionReceiptHeader
              customerVendor={active.customer_vendor}
              serialNumber={active.serial_number}
              createdAt={active.created_at}
              totalKg={active.total_kg}
              usuarioNome={active.usuario?.nome ?? null}
            />

            <TransactionItemsTable items={items} loading={itemsLoading} type="IN" />
          </div>
        ) : (
          <div className={styles.emptyState}>
            <span>📥</span>
            <p>Selecione uma entrada para ver os produtos</p>
          </div>
        )}
      </Main>
    </PageLayout>
  );
}

interface EntradaCardProps {
  entrada: ITransaction;
  selected: boolean;
  onClick: (id: string) => void;
}

function EntradaCard({ entrada, selected, onClick }: EntradaCardProps) {
  return (
    <div
      className={`${styles.card} ${selected ? styles.cardActive : ''}`}
      onClick={() => onClick(entrada.id)}
    >
      <div className={styles.cardTop}>
        <span className={styles.serial}>#{entrada.serial_number}</span>
        <span className={styles.badge}>▲ ENTRADA</span>
      </div>
      <p className={styles.customer}>{entrada.customer_vendor}</p>
      <p className={styles.lancadoPor}>
        {entrada.usuario ? `por ${entrada.usuario.nome}` : 'sem usuário'}
      </p>
      <div className={styles.cardBottom}>
        <span className={styles.date}>{new Date(entrada.created_at).toLocaleDateString('pt-BR')}</span>
        <span className={styles.weight}>{Number(entrada.total_kg).toFixed(3)} KG</span>
      </div>
    </div>
  );
}
