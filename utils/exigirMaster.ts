import { NextResponse } from 'next/server';
import { criarSupabaseServidor } from '@/utils/supabaseServer';

type Resultado = { ok: true; id: string } | { ok: false; resposta: NextResponse };

// Rotas de API não passam pelo proxy: cada uma confere sozinha quem está chamando.
export async function exigirMaster(): Promise<Resultado> {
  const supabase = await criarSupabaseServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, resposta: NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 }) };
  }

  const { data: perfil } = await supabase
    .from('ESTOQUE_usuario')
    .select('is_master, ativo')
    .eq('id', user.id)
    .maybeSingle();

  if (!perfil?.is_master || !perfil.ativo) {
    return { ok: false, resposta: NextResponse.json({ erro: 'Só o master pode fazer isso.' }, { status: 403 }) };
  }

  return { ok: true, id: user.id };
}
