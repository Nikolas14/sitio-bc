'use client';

import { Suspense, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import styles from './page.module.css';

const AVISOS: Record<string, string> = {
  expirada: 'Sua sessão expirou, entre novamente.',
  inativo: 'Usuário desativado. Fale com o administrador.',
};

function FormularioLogin() {
  const motivo = useSearchParams().get('motivo');
  const aviso = motivo ? AVISOS[motivo] : undefined;

  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const resposta = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, senha }),
      });
      if (resposta.ok) {
        // Recarga completa: o navegador precisa ler os cookies novos.
        window.location.replace('/');
        return;
      }
      const dados = await resposta.json().catch(() => null);
      setErro(dados?.erro ?? 'Não foi possível entrar. Tente de novo.');
    } catch {
      setErro('Sem conexão com o servidor. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <p className={styles.systemTag}>Sistema de Gestão Carnes</p>
        <h1 className={styles.title}>BEIT CHABAD BELÉM</h1>
      </header>

      <form className={styles.card} onSubmit={entrar}>
        {aviso && <p className={styles.aviso}>{aviso}</p>}

        <label className={styles.campo}>
          <span className={styles.rotulo}>Usuário</span>
          <input
            className={styles.input}
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            required
          />
        </label>

        <label className={styles.campo}>
          <span className={styles.rotulo}>Senha</span>
          <input
            className={styles.input}
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {erro && <p className={styles.erro}>{erro}</p>}

        <button className={styles.botao} type="submit" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <FormularioLogin />
    </Suspense>
  );
}
