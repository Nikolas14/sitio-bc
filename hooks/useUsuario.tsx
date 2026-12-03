'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/api/supabase';
import type { TelaChave, Usuario } from '@/types';

interface UsuarioContextValue {
  usuario: Usuario | null;
  carregando: boolean;
  /** Master ou usuário marcado com "pode excluir/editar". */
  podeExcluir: boolean;
  pode: (tela: TelaChave) => boolean;
  sair: () => Promise<void>;
}

const UsuarioContext = createContext<UsuarioContextValue | null>(null);

// Entrega o usuário logado para as telas. Na tela de login não carrega nada.
export function UsuarioProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const naLogin = pathname === '/login';

  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setUsuario(null);
      setCarregando(false);
      return;
    }
    const { data } = await supabase
      .from('ESTOQUE_usuario')
      .select('id, login, nome, is_master, telas, pode_excluir, ativo')
      .eq('id', user.id)
      .maybeSingle();
    setUsuario((data as Usuario | null) ?? null);
    setCarregando(false);
  }, []);

  useEffect(() => {
    if (naLogin) return;
    const timeoutId = window.setTimeout(() => {
      void carregar();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [carregar, naLogin]);

  const sair = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.replace('/login');
  }, []);

  const value = useMemo<UsuarioContextValue>(() => ({
    usuario,
    carregando,
    podeExcluir: Boolean(usuario?.is_master || usuario?.pode_excluir),
    pode: (tela: TelaChave) => Boolean(usuario && (usuario.is_master || usuario.telas.includes(tela))),
    sair,
  }), [usuario, carregando, sair]);

  return <UsuarioContext.Provider value={value}>{children}</UsuarioContext.Provider>;
}

export function useUsuario(): UsuarioContextValue {
  const context = useContext(UsuarioContext);
  if (!context) throw new Error('useUsuario precisa estar dentro de UsuarioProvider.');
  return context;
}
