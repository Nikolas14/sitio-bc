'use client';

import { useMemo, useState } from 'react';
import type { IReceita } from '@/types';
import { useReceitaIngredientes } from '@/hooks/useReceitas';
import { calcularIngredientes, lerNumero, ROTULO_UNIDADE } from '@/utils/receitas';
import styles from './ReceitaCalculadora.module.css';

interface ReceitaCalculadoraProps {
  receita: IReceita;
  onEditar: () => void;
}

// Calcula as quantidades de cada ingrediente para o kg de carne digitado.
// Quem usa deve dar key={receita.id} para zerar o peso ao trocar de receita.
export default function ReceitaCalculadora({ receita, onEditar }: ReceitaCalculadoraProps) {
  const { ingredientes, loading, error } = useReceitaIngredientes(receita.id);
  const [kgTexto, setKgTexto] = useState('1');

  const kg = lerNumero(kgTexto);
  const kgValido = Number.isFinite(kg) && kg > 0;

  const calculados = useMemo(
    () => (kgValido ? calcularIngredientes(ingredientes, kg) : []),
    [ingredientes, kg, kgValido]
  );

  const podeImprimir = !loading && !error && kgValido && ingredientes.length > 0;

  return (
    <div className={styles.calc}>
      <header className={styles.head}>
        <div className={styles.topo}>
          <h2>{receita.name}</h2>
          <div className={`${styles.acoes} ${styles.noPrint}`}>
            <button type="button" className={styles.editarBtn} onClick={onEditar}>
              Editar receita
            </button>
            <button
              type="button"
              className={styles.imprimirBtn}
              onClick={() => window.print()}
              disabled={!podeImprimir}
            >
              Imprimir
            </button>
          </div>
        </div>
        {receita.notes && <p>{receita.notes}</p>}
      </header>

      <label className={`${styles.kgCampo} ${styles.noPrint}`}>
        <span>Kg de carne</span>
        <input
          inputMode="decimal"
          value={kgTexto}
          onChange={(e) => setKgTexto(e.target.value)}
        />
      </label>
      <p className={styles.soImpressao}>Carne: {kgTexto} kg</p>

      {loading ? (
        <p className={styles.status}>Buscando ingredientes...</p>
      ) : error ? (
        <p className={`${styles.status} ${styles.statusErro}`}>Erro: {error}</p>
      ) : ingredientes.length === 0 ? (
        <p className={styles.status}>Esta receita não tem ingredientes.</p>
      ) : !kgValido ? (
        <p className={styles.status}>Informe um peso de carne maior que zero.</p>
      ) : (
        <table className={styles.tabela}>
          <thead>
            <tr>
              <th>Ingrediente</th>
              <th className={styles.direita}>Quantidade</th>
            </tr>
          </thead>
          <tbody>
            {calculados.map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td className={styles.direita}>
                  {item.quant.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} {ROTULO_UNIDADE[item.unit]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
