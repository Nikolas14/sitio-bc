'use client';

import { useEffect, useRef, useState, type ClipboardEvent } from 'react';
import HeaderPadrao from '@/components/HeaderPadrao/HeaderPadrao';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { todayISO } from '@/utils/dates';
import { dataPorExtenso, linhasDoCabecalho } from '@/utils/documentos';
import styles from './page.module.css';

// Assinante e texto ficam neste navegador, para não digitar de novo a cada documento. A data não é guardada.
const CHAVE_RASCUNHO = 'documentos-timbrados:rascunho';

interface Rascunho {
  assinadoPor: string;
  texto: string;
}

function lerRascunho(): Rascunho {
  try {
    const guardado = window.localStorage.getItem(CHAVE_RASCUNHO);
    const valor: unknown = guardado ? JSON.parse(guardado) : null;
    const campos = (valor ?? {}) as Partial<Rascunho>;
    return {
      assinadoPor: typeof campos.assinadoPor === 'string' ? campos.assinadoPor : '',
      texto: typeof campos.texto === 'string' ? campos.texto : '',
    };
  } catch {
    return { assinadoPor: '', texto: '' };
  }
}

function gravarRascunho(rascunho: Rascunho) {
  try {
    window.localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(rascunho));
  } catch {
    // Sem armazenamento disponível, o rascunho vale só enquanto a página estiver aberta.
  }
}

export default function Documentos() {
  const { config } = useConfiguracoes();
  const [assinadoPor, setAssinadoPor] = useState('');
  const [data, setData] = useState(todayISO);
  const [texto, setTexto] = useState('');
  const [imprimindo, setImprimindo] = useState(false);
  // O texto da folha é editado direto no DOM; o ref permite preencher o que foi guardado ao abrir a página.
  const corpoRef = useRef<HTMLDivElement>(null);

  // Ao abrir, carrega o rascunho guardado.
  useEffect(() => {
    let ativo = true;
    Promise.resolve(lerRascunho()).then((rascunho) => {
      if (!ativo) return;
      setAssinadoPor(rascunho.assinadoPor);
      setTexto(rascunho.texto);
      if (corpoRef.current) corpoRef.current.innerText = rascunho.texto;
    });
    return () => {
      ativo = false;
    };
  }, []);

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

  const alterarAssinado = (novo: string) => {
    setAssinadoPor(novo);
    gravarRascunho({ assinadoPor: novo, texto });
  };

  const alterarTexto = (novo: string) => {
    setTexto(novo);
    gravarRascunho({ assinadoPor, texto: novo });
  };

  // Cola só o texto puro, sem a formatação de origem (fonte, tamanho e cor de outro documento).
  const colarTextoPuro = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    alterarTexto(event.currentTarget.innerText);
  };

  // Na tela, o texto é editado direto na folha. Na impressão, é só o texto guardado.
  const montarFolha = (editavel: boolean) => (
    <section className={styles.folha}>
      {cabecalho.map((linha, indice) => (
        <p
          key={indice}
          className={/\d/.test(linha) ? `${styles.cabecalhoLinha} ${styles.cabecalhoDetalhe}` : styles.cabecalhoLinha}
        >
          {linha}
        </p>
      ))}
      {editavel ? (
        <div
          ref={corpoRef}
          className={`${styles.corpo} ${styles.corpoEditavel}`}
          contentEditable
          suppressContentEditableWarning
          data-placeholder="Cole ou digite o texto do documento aqui"
          onInput={(event) => alterarTexto(event.currentTarget.innerText)}
          onPaste={colarTextoPuro}
        />
      ) : (
        <div className={styles.corpo}>{texto}</div>
      )}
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
                onChange={(event) => alterarAssinado(event.target.value.toUpperCase())}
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

          <p className={styles.dica}>
            Clique no texto da folha para colar ou digitar. O assinante e o texto ficam guardados neste navegador; a data não.
          </p>

          <div className={styles.previa}>{montarFolha(true)}</div>
        </Main>
      </PageLayout>

      {imprimindo && <div className={styles.printSheet}>{montarFolha(false)}</div>}
    </>
  );
}
