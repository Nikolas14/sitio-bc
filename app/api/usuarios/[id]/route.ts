import { NextResponse } from 'next/server';
import { exigirMaster } from '@/utils/exigirMaster';
import { criarSupabaseAdmin } from '@/utils/supabaseServer';
import { telasValidas } from '@/utils/telas';
import { erro, lerCorpo } from '@/utils/respostaApi';

const COLUNAS = 'id, login, nome, is_master, telas, pode_excluir, ativo';

// Login e master nunca mudam por aqui.
const CAMPOS_PROIBIDOS = ['is_master', 'login'];

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const acesso = await exigirMaster();
  if (!acesso.ok) return acesso.resposta;

  const { id } = await params;
  const corpo = await lerCorpo(request);
  if (!corpo) return erro('Corpo da requisição inválido.', 400);

  if (CAMPOS_PROIBIDOS.some((campo) => campo in corpo)) {
    return erro('Esses campos não podem ser alterados por aqui.', 403);
  }

  const admin = criarSupabaseAdmin();
  const { data: alvo } = await admin
    .from('ESTOQUE_usuario')
    .select('id, is_master')
    .eq('id', id)
    .maybeSingle();
  if (!alvo) return erro('Usuário não encontrado.', 404);

  // O master só troca a própria senha, pela tela de Usuários.
  const alteraAlgoAlem = Object.keys(corpo).some((campo) => campo !== 'senha');
  if (alvo.is_master && alteraAlgoAlem) {
    return erro('O master só pode trocar a própria senha.', 403);
  }

  const campos: Record<string, unknown> = {};

  if ('nome' in corpo) {
    const nome = String(corpo.nome ?? '').trim();
    if (!nome) return erro('Informe o nome.', 400);
    campos.nome = nome;
  }
  if ('telas' in corpo) campos.telas = telasValidas(corpo.telas);
  if ('pode_excluir' in corpo) campos.pode_excluir = corpo.pode_excluir === true;
  if ('ativo' in corpo) campos.ativo = corpo.ativo === true;

  // Senha em branco = sem troca (o campo "Nova senha" vem vazio na maioria das vezes).
  const senha = 'senha' in corpo ? String(corpo.senha ?? '') : '';
  if (senha) {
    if (senha.length < 6) return erro('A senha precisa ter pelo menos 6 caracteres.', 400);
    const { error: erroSenha } = await admin.auth.admin.updateUserById(id, { password: senha });
    if (erroSenha) return erro(erroSenha.message, 400);
  }

  if (Object.keys(campos).length > 0) {
    campos.updated_at = new Date().toISOString();
    const { error } = await admin.from('ESTOQUE_usuario').update(campos).eq('id', id);
    if (error) return erro(error.message, 500);
  }

  const { data: linha, error } = await admin
    .from('ESTOQUE_usuario')
    .select(COLUNAS)
    .eq('id', id)
    .single();
  if (error) return erro(error.message, 500);

  return NextResponse.json(linha);
}
