import { NextResponse } from 'next/server';
import { exigirMaster } from '@/utils/exigirMaster';
import { criarSupabaseAdmin } from '@/utils/supabaseServer';
import { telasValidas } from '@/utils/telas';
import { loginParaEmail, loginValido, normalizarLogin } from '@/utils/sessao';
import { erro, lerCorpo } from '@/utils/respostaApi';

const COLUNAS = 'id, login, nome, is_master, telas, pode_excluir, ativo';

export async function GET() {
  const acesso = await exigirMaster();
  if (!acesso.ok) return acesso.resposta;

  const admin = criarSupabaseAdmin();
  const { data, error } = await admin
    .from('ESTOQUE_usuario')
    .select(COLUNAS)
    .order('is_master', { ascending: false })
    .order('nome', { ascending: true });

  if (error) return erro(error.message, 500);
  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const acesso = await exigirMaster();
  if (!acesso.ok) return acesso.resposta;

  const corpo = await lerCorpo(request);
  if (!corpo) return erro('Corpo da requisição inválido.', 400);

  const login = normalizarLogin(String(corpo.login ?? ''));
  const nome = String(corpo.nome ?? '').trim();
  const senha = String(corpo.senha ?? '');
  const telas = telasValidas(corpo.telas);
  const podeExcluir = corpo.pode_excluir === true;

  if (!loginValido(login)) return erro('Use só letras sem acento, números, ponto, hífen ou _.', 400);
  if (!nome) return erro('Informe o nome.', 400);
  if (senha.length < 6) return erro('A senha precisa ter pelo menos 6 caracteres.', 400);

  const admin = criarSupabaseAdmin();

  const { data: existente } = await admin
    .from('ESTOQUE_usuario')
    .select('id')
    .eq('login', login)
    .maybeSingle();
  if (existente) return erro('Já existe um usuário com esse login.', 400);

  const { data: criado, error: erroAuth } = await admin.auth.admin.createUser({
    email: loginParaEmail(login),
    password: senha,
    email_confirm: true,
  });
  if (erroAuth || !criado.user) {
    const repetido = erroAuth?.message.toLowerCase().includes('already');
    return erro(repetido ? 'Já existe um usuário com esse login.' : (erroAuth?.message ?? 'Não foi possível criar o usuário.'), 400);
  }

  const { data: linha, error: erroLinha } = await admin
    .from('ESTOQUE_usuario')
    .insert({
      id: criado.user.id,
      login,
      nome,
      is_master: false,
      telas,
      pode_excluir: podeExcluir,
      ativo: true,
    })
    .select(COLUNAS)
    .single();

  if (erroLinha) {
    // Sem a linha na tabela o login não serve: desfaz a criação no Auth.
    await admin.auth.admin.deleteUser(criado.user.id);
    return erro(erroLinha.message, 500);
  }

  return NextResponse.json(linha, { status: 201 });
}
