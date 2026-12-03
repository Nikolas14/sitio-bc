import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { podeAcessar } from '@/utils/telas';
import { LOGIN_COOKIE, SESSAO_MAX_AGE_SEGUNDOS, sessaoExpirada } from '@/utils/sessao';

// Barreira de todas as páginas: quem não logou, passou de 15 dias, foi desativado
// ou não tem a tela vai para o login (ou para a página inicial).
export async function proxy(request: NextRequest) {
  // Cookies que o Supabase quer gravar (renovação ou logout). Aplicados na resposta final.
  const cookiesPendentes: { name: string; value: string; options: CookieOptions }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { maxAge: SESSAO_MAX_AGE_SEGUNDOS },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            cookiesPendentes.push({ name, value, options });
          });
        },
      },
    },
  );

  // Aplica os cookies da sessão e, se pedido, apaga o cookie de login.
  function responder(resposta: NextResponse, apagarLogin = false) {
    cookiesPendentes.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
    if (apagarLogin) resposta.cookies.delete(LOGIN_COOKIE);
    return resposta;
  }

  function irParaLogin(motivo?: string, apagarLogin = false) {
    const destino = request.nextUrl.clone();
    destino.pathname = '/login';
    destino.search = motivo ? `?motivo=${motivo}` : '';
    return responder(NextResponse.redirect(destino), apagarLogin);
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return irParaLogin();

  if (sessaoExpirada(request.cookies.get(LOGIN_COOKIE)?.value, new Date())) {
    await supabase.auth.signOut({ scope: 'local' });
    return irParaLogin('expirada', true);
  }

  const { data: usuario, error } = await supabase
    .from('ESTOQUE_usuario')
    .select('is_master, telas, ativo')
    .eq('id', user.id)
    .maybeSingle();

  // Falha ao consultar: barra a página sem encerrar a sessão (falha fechada).
  if (error) return irParaLogin();

  if (!usuario || !usuario.ativo) {
    await supabase.auth.signOut({ scope: 'local' });
    return irParaLogin('inativo', true);
  }

  if (!podeAcessar(usuario, request.nextUrl.pathname)) {
    const inicio = request.nextUrl.clone();
    inicio.pathname = '/';
    return responder(NextResponse.redirect(inicio));
  }

  return responder(NextResponse.next({ request }));
}

export const config = {
  // /login e a API ficam fora: a API se protege sozinha (ver exigirMaster).
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/|login$|api/).*)'],
};
