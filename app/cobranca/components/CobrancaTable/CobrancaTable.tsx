'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import styles from './CobrancaTable.module.css';
import { ITransaction } from '@/types';
import { usePersistedState } from '@/hooks/usePersistedState';
import { getNetTotal, getBalance } from '@/utils/cobranca';

interface CobrancaTableProps {
  transactions: ITransaction[];
  loading: boolean;
}

const PAGE_SIZES = [25, 50, 100];

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

type SortKey = keyof ITransaction | 'net_total' | 'balance';

// Grupo = cliente (customer_id) + dia da venda. Venda sem cliente vinculado fica sem chave e não entra em grupo.
const chaveGrupo = (t: ITransaction) =>
  t.customer_id ? `${t.customer_id}|${new Date(t.created_at).toLocaleDateString('pt-BR')}` : '';

const getSortValue = (t: ITransaction, key: SortKey) =>
  key === 'net_total' ? getNetTotal(t) : key === 'balance' ? getBalance(t) : t[key];

type SortConfig = {
  key: SortKey;
  direction: 'asc' | 'desc';
} | null;

export default function CobrancaTable({ transactions, loading }: CobrancaTableProps) {
  const router = useRouter();
  // Ordenação, página e tamanho da página ficam salvos (ver usePersistedState).
  const [sortConfig, setSortConfig] = usePersistedState<SortConfig>('sitio-bc:cobranca-ordem', { key: 'created_at', direction: 'desc' });
  const [page, setPage] = usePersistedState('sitio-bc:cobranca-pagina', 1);
  const [pageSize, setPageSize] = usePersistedState('sitio-bc:cobranca-tamanho', PAGE_SIZES[0]);
  const [prevTransactions, setPrevTransactions] = useState(transactions);
  const [carregou, setCarregou] = useState(false);

  // Filtro/busca mudou a lista: volta para a primeira página.
  // A primeira carga de dados não conta, senão jogaria fora a página salva.
  if (transactions !== prevTransactions) {
    setPrevTransactions(transactions);
    if (carregou) setPage(1);
    if (!carregou && transactions.length > 0) setCarregou(true);
  }

  // Lógica de Ordenação
  const sortedData = useMemo(() => {
    const sortableItems = [...transactions];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = getSortValue(a, sortConfig.key);
        const bValue = getSortValue(b, sortConfig.key);

        if (aValue == null && bValue == null) return 0;
        if (aValue == null) return sortConfig.direction === 'asc' ? -1 : 1;
        if (bValue == null) return sortConfig.direction === 'asc' ? 1 : -1;

        const cmp = typeof aValue === 'number' && typeof bValue === 'number'
          ? aValue - bValue
          : String(aValue).localeCompare(String(bValue), 'pt-BR', { numeric: true });

        return sortConfig.direction === 'asc' ? cmp : -cmp;
      });
    }
    return sortableItems;
  }, [transactions, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pageData = sortedData.slice(pageStart, pageStart + pageSize);

  // Cliente com mais de um cupom no mesmo dia ganha uma borda grossa à esquerda. Grupos vizinhos alternam a cor.
  // A ordem é pela chave do grupo, para a borda não mudar ao reordenar a tabela.
  const grupoPorChave = useMemo(() => {
    const contagem = new Map<string, number>();
    transactions.forEach(t => {
      const chave = chaveGrupo(t);
      contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
    });
    const divididos = [...contagem.keys()]
      .filter(chave => chave !== '' && (contagem.get(chave) ?? 0) > 1)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));
    return new Map(divididos.map((chave, i) => [chave, i % 2]));
  }, [transactions]);

  const classeGrupo = (t: ITransaction) => {
    const grupo = grupoPorChave.get(chaveGrupo(t));
    return grupo === undefined ? '' : styles[`borda${grupo}`];
  };

  // Soma de kg por grupo, na lista filtrada (mesma base da borda). Mostrada ao passar o mouse sobre a barra.
  const kgPorChave = useMemo(() => {
    const soma = new Map<string, number>();
    transactions.forEach(t => {
      const chave = chaveGrupo(t);
      if (chave !== '') soma.set(chave, (soma.get(chave) ?? 0) + (t.total_kg || 0));
    });
    return soma;
  }, [transactions]);

  const requestSort = (key: SortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setPage(1);
  };

  // Função auxiliar para renderizar o ícone de ordenação
  const getSortIcon = (key: SortKey) => {
    if (sortConfig?.key !== key) return '↕';
    return sortConfig.direction === 'asc' ? '▲' : '▼';
  };

  const sortableTh = (key: SortKey, label: string) => (
    <th
      className={styles.sortableHeader}
      onClick={() => requestSort(key)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          requestSort(key);
        }
      }}
      tabIndex={0}
      aria-sort={sortConfig?.key === key ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      {label} <span className={sortConfig?.key === key ? styles.sortActive : styles.sortIdle}>{getSortIcon(key)}</span>
    </th>
  );

  return (
    <div className={styles.container}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              {sortableTh('serial_number', 'Cupom')}
              {sortableTh('customer_vendor', 'Cliente')}
              {sortableTh('created_at', 'Data')}
              {sortableTh('net_total', 'Total Líquido')}
              {sortableTh('balance', 'Saldo a Pagar')}
              <th>Status</th>
              {sortableTh('total_kg', 'Kg')}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className={styles.loading}>Carregando transações...</td></tr>
            ) : (
              pageData.map(t => (
                <tr
                  key={t.id}
                  className={`${styles.tableRow} ${classeGrupo(t)}`}
                  onClick={() => router.push(`/cobranca/${t.id}`)}
                >
                  <td className={styles.serial}>
                    #{t.serial_number}
                    {grupoPorChave.has(chaveGrupo(t)) && (
                      <span className={styles.marcador}>
                        <span className={styles.tooltip}>
                          Total do cliente no dia: {(kgPorChave.get(chaveGrupo(t)) ?? 0).toFixed(2)} kg
                        </span>
                      </span>
                    )}
                  </td>
                  <td className={styles.customer}>{t.customer_vendor}</td>
                  <td className={styles.date}>{new Date(t.created_at).toLocaleDateString('pt-BR')}</td>
                  <td className={`${styles.price} ${styles.netPrice}`}>{brl.format(getNetTotal(t))}</td>
                  <td className={`${styles.price} ${getBalance(t) > 0 ? styles.balanceDue : styles.balanceDone}`}>
                    {getBalance(t) > 0 ? brl.format(getBalance(t)) : 'Quitado'}
                  </td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles['status' + (t.status || 'PENDENTE')]}`}>
                      {t.status || 'PENDENTE'}
                    </span>
                  </td>
                  <td className={styles.kg}>{(t.total_kg || 0).toFixed(2)} kg</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
  
        {!loading && sortedData.length === 0 && (
          <div className={styles.empty}>Nenhuma cobrança encontrada.</div>
        )}
      </div>

      {!loading && sortedData.length > 0 && (
        <div className={styles.pagination}>
          <span className={styles.pageInfo}>
            {pageStart + 1}–{Math.min(pageStart + pageSize, sortedData.length)} de {sortedData.length}
          </span>

          <div className={styles.pageControls}>
            <button
              className={styles.pageBtn}
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              ‹ Anterior
            </button>
            <span className={styles.pageInfo}>Página {currentPage} de {totalPages}</span>
            <button
              className={styles.pageBtn}
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Próxima ›
            </button>
          </div>

          <select
            className={styles.pageSize}
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
          >
            {PAGE_SIZES.map(size => <option key={size} value={size}>{size} por página</option>)}
          </select>
        </div>
      )}
    </div>
  );
}