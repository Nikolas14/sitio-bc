'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  Package,
  ShoppingCart,
  Database,
  History,
  FileText,
  TrendingUp,
  List,
  BarChart3,
  Tags,
   ScanBarcode,
   ClipboardCheck,
   CalendarDays,
   ListChecks,
  Printer,
  Shuffle,
  FilePen,
  Receipt,
  Settings,
  Users,
  Box,
  Contact,
  IdCard,
  Plane,
  ArrowDownToLine,
  ChefHat
} from 'lucide-react'; // Instale: npm install lucide-react
import { TELAS } from '@/utils/telas';
import { useUsuario } from '@/hooks/useUsuario';
import type { TelaChave } from '@/types';
import styles from './page.module.css';

// Ícone de cada tela. Títulos, seções e rotas ficam em utils/telas.ts.
const ICONES: Record<TelaChave, ReactNode> = {
  venda: <ShoppingCart size={24} />,
  entrada: <Package size={24} />,
  cobranca: <FileText size={24} />,
  contas_pagar: <Receipt size={24} />,
  documentos: <FilePen size={24} />,
  func_chamada: <ListChecks size={24} />,
  func_frequencia: <ClipboardCheck size={24} />,
  func_historico: <CalendarDays size={24} />,
  func_sorteio: <Shuffle size={24} />,
  saldo: <BarChart3 size={24} />,
  estoque: <Database size={24} />,
  estoque_detalhado: <List size={24} />,
  projecao: <TrendingUp size={24} />,
  projecao_lista: <List size={24} />,
  projecao_imprimir: <Printer size={24} />,
  configuracoes: <Settings size={24} />,
  lista_preco: <Tags size={24} />,
  conferencia: <ScanBarcode size={24} />,
  historico: <History size={24} />,
  entradas: <ArrowDownToLine size={24} />,
  receitas: <ChefHat size={24} />,
  cadastro_produto: <Box size={24} />,
  cadastro_cliente: <Contact size={24} />,
  cadastro_funcionarios: <IdCard size={24} />,
  cadastro_aeroporto: <Plane size={24} />,
};

const CORES: Partial<Record<TelaChave, string>> = {
  venda: '#22c55e',
};

interface Atalho {
  title: string;
  path: string;
  icon: ReactNode;
  color?: string;
}

export default function Dashboard() {
  const router = useRouter();
  const { usuario, carregando, pode, sair } = useUsuario();

  // Agrupa os atalhos pelo fluxo de trabalho, só com as telas liberadas para quem entrou.
  const secoes = new Map<string, Atalho[]>();
  const adicionar = (secao: string, atalho: Atalho) => {
    secoes.set(secao, [...(secoes.get(secao) ?? []), atalho]);
  };

  for (const tela of TELAS) {
    if (!pode(tela.chave)) continue;
    adicionar(tela.secao, {
      title: tela.titulo,
      path: tela.rotas[0],
      icon: ICONES[tela.chave],
      color: CORES[tela.chave],
    });
  }

  if (usuario?.is_master) {
    adicionar('Sistema', { title: 'Usuários', path: '/usuarios', icon: <Users size={24} /> });
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <p className={styles.systemTag}>Sistema de Gestão Carnes</p>
        <h1 className={styles.title}>BEIT CHABAD BELÉM</h1>
        {usuario && (
          <div className={styles.userBar}>
            <span className={styles.saudacao}>Olá, {usuario.nome}</span>
            <button className={styles.sair} onClick={() => void sair()}>Sair</button>
          </div>
        )}
      </header>

      <main className={styles.mainContent}>
        {!carregando && secoes.size === 0 && (
          <p className={styles.vazio}>Nenhuma tela liberada para o seu usuário. Fale com o administrador.</p>
        )}

        {Array.from(secoes, ([nome, itens]) => (
          <div key={nome} className={styles.section}>
            <h3 className={styles.sectionTitle}>{nome}</h3>
            <div className={styles.menuGrid}>
              {itens.map((item) => (
                <button
                  key={item.path}
                  className={styles.menuCard}
                  onClick={() => router.push(item.path)}
                >
                  <div className={styles.iconWrapper} style={{ color: item.color }}>
                    {item.icon}
                  </div>
                  <span className={styles.cardTitle}>{item.title}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </main>

      <footer className={styles.footer}>
        <p>Beit Chabad Belém Carnes v2.0 • 2026</p>
        <p>Desenvolvido por Nikolas Ohana</p>
      </footer>
    </div>
  );
}
