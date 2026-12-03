import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { criarSupabaseServidor } from '@/utils/supabaseServer';
import { LOGIN_COOKIE } from '@/utils/sessao';

export async function POST() {
  const supabase = await criarSupabaseServidor();
  await supabase.auth.signOut({ scope: 'local' });

  const cookieStore = await cookies();
  cookieStore.delete(LOGIN_COOKIE);

  return NextResponse.json({ ok: true });
}
