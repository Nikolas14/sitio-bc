'use client';

import { useEffect, useState } from 'react';
import HeaderPadrao from '@/components/HeaderPadrao/HeaderPadrao';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import { useEmployeeManager } from '@/hooks/useEmployeeManager';
import { fetchUltimaData, useAttendanceDay } from '@/hooks/useAttendance';
import { addDays, formatLongDate, formatShortDate, mondayOf, todayISO } from '@/utils/dates';
import { sortearFrango } from '@/utils/sorteioFrango';
import { employeeGroupText } from '@/utils/employeeGroups';
import styles from '../funcionarios.module.css';

// Cada página impressa tem 26 linhas, como nas outras telas de funcionários.
const PRINT_ROWS_PER_PAGE = 26;

export default function SorteioFrango() {
  const manager = useEmployeeManager();
  // Uma semana por vez: a tela guarda uma data da semana e trabalha com a segunda-feira.
  const [workDate, setWorkDate] = useState(todayISO);
  // Ao abrir, a tela vai para a semana mais recente. Só carrega depois de saber a data.
  const [dataCarregada, setDataCarregada] = useState(false);
  const semanaInicio = mondayOf(workDate);
  const semanaFim = addDays(semanaInicio, 6);
  const attendance = useAttendanceDay(dataCarregada ? semanaInicio : null);

  useEffect(() => {
    let ativo = true;
    fetchUltimaData().then((ultima) => {
      if (!ativo) return;
      if (ultima) setWorkDate(ultima);
      setDataCarregada(true);
    });
    return () => {
      ativo = false;
    };
  }, []);

  // Quantidade digitada na hora. Não é gravada.
  const [quantidadeFrangos, setQuantidadeFrangos] = useState('');
  const [sorteados, setSorteados] = useState<string[]>([]);
  const [imprimindo, setImprimindo] = useState(false);
  const quantidade = Number(quantidadeFrangos);
  const quantidadeValida = quantidadeFrangos !== '' && Number.isInteger(quantidade) && quantidade > 0;

  // Presentes no frango do dia: selecionados para o frango e que não foram marcados como falta.
  const onList = manager.employees.filter((employee) => attendance.entryOf(employee.id).confirmed);
  const presentes = onList.filter(
    (employee) => attendance.entryOf(employee.id).frango && attendance.presentOf(employee.id, 'frango') === true,
  );
  const lista = sorteados
    .map((employeeId) => presentes.find((employee) => employee.id === employeeId))
    .filter((employee): employee is (typeof presentes)[number] => employee !== undefined);

  // Cada sorteio substitui a lista anterior.
  const sortear = () => {
    setSorteados(sortearFrango(presentes.map((employee) => employee.id), quantidade));
  };

  // Impressão da lista de sorteados: a folha fica no DOM escondida na tela.
  useEffect(() => {
    if (!imprimindo) return;
    const reset = () => setImprimindo(false);
    window.addEventListener('afterprint', reset);
    window.print();
    return () => window.removeEventListener('afterprint', reset);
  }, [imprimindo]);

  const printPages = Array.from(
    { length: Math.max(1, Math.ceil(lista.length / PRINT_ROWS_PER_PAGE)) },
    (_, pageIndex) => Array.from(
      { length: PRINT_ROWS_PER_PAGE },
      (__, rowIndex) => lista[pageIndex * PRINT_ROWS_PER_PAGE + rowIndex] ?? null,
    ),
  );

  const abatesDaSemana = attendance.semana.frango ? 'Frango' : 'nenhum';

  return (
    <>
      <PageLayout className={styles.screenOnly}>
        <Sidebar>
          <HeaderPadrao titulo={'Sorteio do frango'} />

          <div className={styles.sidebarBody}>
            <div>
              <span className={styles.fieldLabel}>Semana</span>
              <input
                type="date"
                className={styles.dateInput}
                value={workDate}
                onChange={(e) => {
                  if (e.target.value) setWorkDate(e.target.value);
                }}
              />
              <span className={styles.fieldLabel}>De {formatShortDate(semanaInicio)} a {formatShortDate(semanaFim)}</span>
              <span className={styles.fieldLabel}>Tem na semana: {abatesDaSemana}</span>
            </div>

            {attendance.semana.frango && (
              <div>
                <span className={styles.fieldLabel}>Quantidade de frangos</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="0"
                  className={styles.diariaInput}
                  value={quantidadeFrangos}
                  onChange={(e) => setQuantidadeFrangos(e.target.value)}
                />
              </div>
            )}

            <div className={styles.summaryBox}>
              <div className={styles.summaryRow}><span>Presentes no frango</span><strong>{presentes.length}</strong></div>
              <div className={styles.summaryRow}><span>Sorteados</span><strong>{lista.length}</strong></div>
            </div>
          </div>

          <div className={styles.sidebarBottom}>
            {attendance.semana.frango && (
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={sortear}
                disabled={!quantidadeValida || presentes.length === 0 || attendance.loading}
              >
                Sortear
              </button>
            )}
            <button
              type="button"
              className={styles.btnPrintWide}
              onClick={() => setImprimindo(true)}
              disabled={lista.length === 0}
            >
              Imprimir sorteados
            </button>
          </div>
        </Sidebar>

        <Main className={styles.mainArea}>
          <div className={styles.card}>
            <span className={styles.eyebrow}>SORTEIO DO FRANGO</span>
            <h2 className={styles.pageTitle}>Semana de {formatLongDate(semanaInicio)}</h2>
            <p className={styles.pageSub}>
              Sorteia entre os presentes no frango. A lista não é salva: quem recebeu frango é marcado na frequência.
            </p>

            {manager.loading || attendance.loading ? (
              <p className={styles.listMessage}>Carregando...</p>
            ) : !attendance.semana.frango ? (
              <p className={styles.listMessage}>Esta semana não tem frango.</p>
            ) : presentes.length === 0 ? (
              <p className={styles.listMessage}>Ninguém presente no frango nesta semana. Confira a frequência.</p>
            ) : lista.length === 0 ? (
              <p className={styles.listMessage}>Nenhum sorteado ainda. Informe a quantidade e clique em Sortear.</p>
            ) : (
              <div className={styles.rollList}>
                {lista.map((employee) => (
                  <div key={employee.id} className={styles.rollRow}>
                    <div className={styles.rollInfo}>
                      <span className={styles.rollName}>{employee.name}</span>
                      <span className={styles.rollMeta}>{employeeGroupText(employee.group_name)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Main>
      </PageLayout>

      {imprimindo && (
        <div className={styles.printSheet}>
          {printPages.map((paginaLinhas, pageIndex) => (
            <section key={pageIndex} className={styles.printPage}>
              <h1 className={styles.printTitle}>Sorteio do frango · Sorteados</h1>
              <p className={styles.printMeta}>
                Semana de {formatShortDate(semanaInicio)} a {formatShortDate(semanaFim)} · Página {pageIndex + 1} de {printPages.length} · Sorteados: {lista.length}
              </p>
              <table className={styles.printTable}>
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Nome</th>
                    <th style={{ width: '35%' }}>Assinatura</th>
                  </tr>
                </thead>
                <tbody>
                  {paginaLinhas.map((employee, rowIndex) => (
                    <tr key={rowIndex}>
                      <td>{employee ? pageIndex * PRINT_ROWS_PER_PAGE + rowIndex + 1 : ''}</td>
                      <td>{employee?.name ?? ''}</td>
                      <td></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
