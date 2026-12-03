import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { criarSupabaseServidor } from '@/utils/supabaseServer';
import { LOGIN_COOKIE, SESSAO_MAX_AGE_SEGUNDOS, loginParaEmail, loginValido } from '@/utils/sessao';

const ERRO_CREDENCIAIS = 'Usuário ou senha incorretos';

export async function POST(request: Request) {
  let corpo: { login?: unknown; senha?: unknown };
  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ erro: ERRO_CREDENCIAIS }, { status: 401 });
  }

  const login = typeof corpo.login === 'string' ? corpo.login : '';
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  if (!loginValido(login) || !senha) {
    return NextResponse.json({ erro: ERRO_CREDENCIAIS }, { status: 401 });
  }

  const supabase = await criarSupabaseServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginParaEmail(login),
    password: senha,
  });
  if (error || !data.user) {
    return NextResponse.json({ erro: ERRO_CREDENCIAIS }, { status: 401 });
  }

  // Quem existe no Auth mas não em ESTOQUE_usuario (ex.: outros projetos) não entra.
  const { data: perfil } = await supabase
    .from('ESTOQUE_usuario')
    .select('ativo')
    .eq('id', data.user.id)
    .maybeSingle();

  // scope 'local': só desfaz esta sessão, sem derrubar outros dispositivos ou outros sistemas do mesmo Auth.
  if (!perfil) {
    await supabase.auth.signOut({ scope: 'local' });
    return NextResponse.json({ erro: 'Usuário sem acesso ao sistema' }, { status: 401 });
  }
  if (!perfil.ativo) {
    await supabase.auth.signOut({ scope: 'local' });
    return NextResponse.json({ erro: 'Usuário desativado. Fale com o administrador.' }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(LOGIN_COOKIE, new Date().toISOString(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSAO_MAX_AGE_SEGUNDOS,
    secure: process.env.NODE_ENV === 'production',
  });

  return NextResponse.json({ ok: true });
}
