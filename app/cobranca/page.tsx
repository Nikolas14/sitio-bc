'use client';

import styles from './page.module.css';
import { useMemo } from 'react';

import { useCobrancas } from '@/hooks/useCobrancas';
import { usePersistedState } from '@/hooks/usePersistedState';

import HeaderInput from '@/components/HeaderInput/HeaderInput';
import StatusFilter from '@/components/StatusFilter/StatusFilter';
import SideFooter from '@/components/SideFooter/SideFooter';
import CobrancaTable from './components/CobrancaTable/CobrancaTable';
import { STATUS_COBRANCA } from '@/types';
import { PageLayout, Sidebar, Main, PageState } from '@/components/PageLayout/PageLayout';
import { getBalance } from '@/utils/cobranca';

const STATUS_LIST = STATUS_COBRANCA;

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default function ListaCobrancasPage() {
  const { transactions, loading, error, refresh } = useCobrancas();
  // Filtros ficam salvos: ao voltar de uma transação, a lista continua do mesmo jeito.
  const [searchTerm, setSearchTerm] = usePersistedState('sitio-bc:cobranca-busca', '');
  const [selectedStatus, setSelectedStatus] = usePersistedState<string[]>('sitio-bc:cobranca-status', []);
  const [hideConcluded, setHideConcluded] = usePersistedState('sitio-bc:cobranca-ocultar-concluidos', true);

  const toggleStatus = (status: string) => {
    setSelectedStatus(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  // Selecionar CONCLUIDO no filtro de status vence o "ocultar concluídos".
  const concludedHidden = hideConcluded && !selectedStatus.includes('CONCLUIDO');

  const filteredTransactions = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return transactions.filter(t => {
      const status = t.status || 'PENDENTE';
      const matchStatus = selectedStatus.length === 0 || selectedStatus.includes(status);
      const matchConcluded = !concludedHidden || status !== 'CONCLUIDO';
      const matchSearch = !term ||
        t.customer_vendor?.toLowerCase().includes(term) ||
        t.serial_number?.toString().includes(term);

      return matchStatus && matchConcluded && matchSearch;
    });
  }, [transactions, selectedStatus, searchTerm, concludedHidden]);

  const concludedCount = useMemo(
    () => transactions.filter(t => t.status === 'CONCLUIDO').length,
    [transactions]
  );

  // Soma do que ainda falta entrar no caixa. Usa todas as cobranças (não só as filtradas) e ignora as concluídas.
  const openBalance = useMemo(() => {
    const abertas = transactions.filter(t => t.status !== 'CONCLUIDO');
    return {
      total: abertas.reduce((soma, t) => soma + getBalance(t), 0),
      count: abertas.filter(t => getBalance(t) > 0).length,
    };
  }, [transactions]);

  return (
    <PageLayout>

      <Sidebar>
        <HeaderInput
          titulo="Cobrança"
          labelDescricao="Buscar por Cliente"
          valor={searchTerm}
          setValor={setSearchTerm}
          placeholder="Nome ou Cupom..."
        />

        <div className={styles.saldoCard}>
          <span className={styles.saldoLabel}>A receber (em aberto)</span>
          <span className={styles.saldoValue}>{loading ? '—' : brl.format(openBalance.total)}</span>
          <span className={styles.saldoHint}>
            {loading ? 'Carregando...' : `${openBalance.count} ${openBalance.count === 1 ? 'cobrança' : 'cobranças'} com saldo`}
          </span>
        </div>

        <StatusFilter
          label="Filtrar Status"
          options={STATUS_LIST}
          selectedOptions={selectedStatus}
          onToggle={toggleStatus}
          onClear={() => setSelectedStatus([])}
        />

        <label className={`${styles.hideToggle} ${!concludedHidden && hideConcluded ? styles.hideToggleOff : ''}`}>
          <input
            type="checkbox"
            checked={hideConcluded}
            onChange={(e) => setHideConcluded(e.target.checked)}
          />
          <span>
            Ocultar concluídos ({concludedCount})
            {hideConcluded && !concludedHidden && (
              <small className={styles.hideHint}>CONCLUIDO selecionado no filtro</small>
            )}
          </span>
        </label>

        <SideFooter onRefresh={refresh} refreshLabel="Sincronizar Dados" />

      </Sidebar>

      <Main>
        {error ? (
          <PageState kind="error" message={`Erro: ${error}`} />
        ) : (
          <CobrancaTable
            transactions={filteredTransactions}
            loading={loading}
          />
        )}
      </Main>
    </PageLayout>
  );
}