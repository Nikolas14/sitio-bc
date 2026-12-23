'use client';

import { useState } from 'react';
import { UNIDADES_RECEITA, type IReceita, type UnidadeReceita } from '@/types';
import { useToast } from '@/components/Toast/Toast';
import type { NovaReceita } from '@/hooks/useReceitas';
import { ingredientesDoRascunho, validarReceita, type RascunhoIngrediente } from '@/utils/receitas';
import styles from './ReceitaForm.module.css';

interface ReceitaInicial {
  name: string;
  notes: string;
  ingredientes: RascunhoIngrediente[];
}

interface ReceitaFormProps {
  titulo: string;
  inicial?: ReceitaInicial;
  salvar: (nova: NovaReceita) => Promise<IReceita>;
  onSalvo: (receita: IReceita) => void;
  onCancelar: () => void;
}

const linhaVazia = (): RascunhoIngrediente => ({ name: '', quant: '', unit: 'G' });

// Cadastro e edição de receita: quantidades são por 1 kg de carne.
// Na edição, `inicial` traz a receita salva; sem ele, o formulário começa vazio.
export default function ReceitaForm({ titulo, inicial, salvar, onSalvo, onCancelar }: ReceitaFormProps) {
  const toast = useToast();
  const [nome, setNome] = useState(inicial?.name ?? '');
  const [notas, setNotas] = useState(inicial?.notes ?? '');
  const [linhas, setLinhas] = useState<RascunhoIngrediente[]>(
    inicial?.ingredientes.length ? inicial.ingredientes : [linhaVazia()]
  );
  const [salvando, setSalvando] = useState(false);
  // Arrasto: linha de origem e linha onde ela está sendo solta.
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [destino, setDestino] = useState<number | null>(null);

  const alterarLinha = (index: number, campo: Partial<RascunhoIngrediente>) =>
    setLinhas((prev) => prev.map((linha, i) => (i === index ? { ...linha, ...campo } : linha)));

  const removerLinha = (index: number) =>
    setLinhas((prev) => prev.filter((_, i) => i !== index));

  // Tira a linha da posição de origem e a coloca na de destino. A ordem vira o sort_order ao salvar.
  const moverLinha = (de: number, para: number) =>
    setLinhas((prev) => {
      if (de === para) return prev;
      const nova = [...prev];
      const [item] = nova.splice(de, 1);
      nova.splice(para, 0, item);
      return nova;
    });

  const encerrarArrasto = () => {
    setArrastando(null);
    setDestino(null);
  };

  const adicionarLinha = () => setLinhas((prev) => [...prev, linhaVazia()]);

  const aoSalvar = async () => {
    const erro = validarReceita(nome, linhas);
    if (erro) {
      toast.error(erro);
      return;
    }

    setSalvando(true);
    try {
      const criada = await salvar({
        name: nome.trim().toUpperCase(),
        notes: notas.trim(),
        ingredientes: ingredientesDoRascunho(linhas),
      });
      toast.success('Receita salva!');
      onSalvo(criada);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error('Erro ao salvar: ' + message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className={styles.form}>
      <header className={styles.head}>
        <h2>{titulo}</h2>
        <p>Informe a quantidade de cada ingrediente para 1 kg de carne.</p>
      </header>

      <label className={styles.field}>
        <span>Nome</span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex.: Mortadela bovina"
        />
      </label>

      <label className={styles.field}>
        <span>Observações</span>
        <textarea
          rows={3}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
      </label>

      <div className={styles.ingredientes}>
        <div className={styles.linhaTitulo}>
          <span />
          <span>Ingrediente</span>
          <span>Qtd. por kg</span>
          <span>Unidade</span>
          <span />
        </div>

        {linhas.map((linha, index) => {
          const emDestino = arrastando !== null && destino === index && arrastando !== index;
          const classes = [
            styles.linha,
            arrastando === index ? styles.linhaArrastando : '',
            emDestino ? styles.linhaDestino : '',
          ].join(' ');

          return (
            <div
              key={index}
              data-linha
              className={classes}
              onDragOver={(e) => {
                if (arrastando === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                setDestino(index);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (arrastando !== null) moverLinha(arrastando, index);
                encerrarArrasto();
              }}
            >
              <span
                className={styles.alca}
                draggable
                aria-label="Arrastar para reordenar"
                title="Arraste para reordenar"
                onDragStart={(e) => {
                  setArrastando(index);
                  e.dataTransfer.effectAllowed = 'move';
                  // Firefox só inicia o arrasto se houver dado no dataTransfer.
                  e.dataTransfer.setData('text/plain', String(index));
                  const linhaEl = e.currentTarget.closest('[data-linha]');
                  if (linhaEl instanceof HTMLElement) e.dataTransfer.setDragImage(linhaEl, 0, 0);
                }}
                onDragEnd={encerrarArrasto}
              >
                ⠿
              </span>
              <input
                aria-label="Nome do ingrediente"
                value={linha.name}
                onChange={(e) => alterarLinha(index, { name: e.target.value })}
                placeholder="Ex.: Sal"
              />
              <input
                aria-label="Quantidade por kg"
                inputMode="decimal"
                value={linha.quant}
                onChange={(e) => alterarLinha(index, { quant: e.target.value })}
                placeholder="0"
              />
              <select
                aria-label="Unidade"
                value={linha.unit}
                onChange={(e) => alterarLinha(index, { unit: e.target.value as UnidadeReceita })}
              >
                {UNIDADES_RECEITA.map((unidade) => (
                  <option key={unidade} value={unidade}>{unidade}</option>
                ))}
              </select>
              <button
                type="button"
                className={styles.removerBtn}
                onClick={() => removerLinha(index)}
                disabled={linhas.length === 1}
                aria-label="Remover ingrediente"
              >
                ✕
              </button>
            </div>
          );
        })}

        <button type="button" className={styles.adicionarBtn} onClick={adicionarLinha}>
          + Adicionar ingrediente
        </button>
      </div>

      <div className={styles.acoes}>
        <button type="button" className={styles.btnSecundario} onClick={onCancelar} disabled={salvando}>
          Cancelar
        </button>
        <button type="button" className={styles.btnPrincipal} onClick={aoSalvar} disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar receita'}
        </button>
      </div>
    </div>
  );
}
