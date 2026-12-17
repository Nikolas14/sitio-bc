'use client';

import { useEffect, useState } from 'react';
import HeaderPadrao from '@/components/HeaderPadrao/HeaderPadrao';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { todayISO } from '@/utils/dates';
import { dataPorExtenso, linhasDoCabecalho } from '@/utils/documentos';
import styles from './page.module.css';

export default function Documentos() {
  const { config } = useConfiguracoes();
  const [assinadoPor, setAssinadoPor] = useState('');
  const [data, setData] = useState(todayISO);
  const [texto, setTexto] = useState('');
  const [imprimindo, setImprimindo] = useState(false);

  const cabecalho = linhasDoCabecalho(config?.empresa.cabecalho ?? '');
  // Com a data apagada no campo, a folha fica sem data em vez de sair "NaN".
  const dataTexto = data ? dataPorExtenso(data, config?.empresa.cidade ?? '') : '';

  // Impressão: a folha fica no DOM escondida na tela e só aparece no print.
  useEffect(() => {
    if (!imprimindo) return;
    const reset = () => setImprimindo(false);
    window.addEventListener('afterprint', reset);
    window.print();
    return () => window.removeEventListener('afterprint', reset);
  }, [imprimindo]);

  const folha = (
    <section className={styles.folha}>
      {cabecalho.map((linha, indice) => (
        <p
          key={indice}
          className={/\d/.test(linha) ? `${styles.cabecalhoLinha} ${styles.cabecalhoDetalhe}` : styles.cabecalhoLinha}
        >
          {linha}
        </p>
      ))}
      <div className={styles.corpo}>{texto}</div>
      <div className={styles.rodape}>
        <p className={styles.data}>{dataTexto}</p>
        <span className={styles.linhaAssinatura} />
        <p className={styles.nome}>{assinadoPor}</p>
      </div>
    </section>
  );

  return (
    <>
      <PageLayout className={styles.screenOnly}>
        <Sidebar>
          <HeaderPadrao titulo={'Documentos'} />

          <div className={styles.sidebarBody}>
            <div className={styles.campo}>
              <label className={styles.label} htmlFor="assinado-por">Assinado por</label>
              <input
                id="assinado-por"
                className={styles.input}
                value={assinadoPor}
                onChange={(event) => setAssinadoPor(event.target.value.toUpperCase())}
              />
            </div>

            <div className={styles.campo}>
              <label className={styles.label} htmlFor="data-documento">Data</label>
              <input
                id="data-documento"
                type="date"
                className={styles.input}
                value={data}
                onChange={(event) => setData(event.target.value)}
              />
            </div>
          </div>

          <div className={styles.sidebarBottom}>
            <button type="button" className={styles.btnPrimary} onClick={() => setImprimindo(true)}>
              Imprimir
            </button>
          </div>
        </Sidebar>

        <Main className={styles.mainArea}>
          {cabecalho.length === 0 && (
            <p className={styles.aviso}>
              Configure o cabeçalho do documento em Configurações, aba Empresa.
            </p>
          )}

          <div className={styles.campo}>
            <label className={styles.label} htmlFor="texto-documento">Texto do documento</label>
            <textarea
              id="texto-documento"
              className={styles.textarea}
              value={texto}
              onChange={(event) => setTexto(event.target.value)}
            />
            <p className={styles.dica}>O texto não é salvo. Ele só aparece na folha impressa.</p>
          </div>

          <div className={styles.previa}>{folha}</div>
        </Main>
      </PageLayout>

      {imprimindo && <div className={styles.printSheet}>{folha}</div>}
    </>
  );
}
