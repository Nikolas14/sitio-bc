// Sessão de 15 dias contados do login, guardada num cookie que o servidor lê.
export const LOGIN_COOKIE = 'estoque_login_em';
export const SESSAO_DIAS = 15;
export const SESSAO_MAX_AGE_SEGUNDOS = SESSAO_DIAS * 24 * 60 * 60;

const UM_MINUTO_MS = 60 * 1000;
const UM_DIA_MS = 24 * 60 * 60 * 1000;

// Ausente, inválido ou com data no futuro (mais de 1 minuto) conta como expirada.
export function sessaoExpirada(loginEm: string | undefined, agora: Date): boolean {
  if (!loginEm) return true;
  const momento = Date.parse(loginEm);
  if (Number.isNaN(momento)) return true;
  const decorrido = agora.getTime() - momento;
  if (decorrido < -UM_MINUTO_MS) return true;
  return decorrido > SESSAO_DIAS * UM_DIA_MS;
}

export function normalizarLogin(bruto: string): string {
  return bruto.trim().toLowerCase();
}

// Valida o login já normalizado: " Joao " vale como "joao".
export function loginValido(login: string): boolean {
  return /^[a-z0-9._-]{2,30}$/.test(normalizarLogin(login));
}

// O usuário digita um login; o Supabase Auth guarda um e-mail interno.
export function loginParaEmail(login: string): string {
  return `${normalizarLogin(login)}@estoque.local`;
}
