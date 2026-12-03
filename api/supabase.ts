// src/lib/supabase.ts
import { createBrowserClient } from '@supabase/ssr';
import { SESSAO_MAX_AGE_SEGUNDOS } from '@/utils/sessao';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// O "!" no final diz ao TypeScript: "Eu garanto que essa variável existe no .env"
// A sessão fica em cookies (e não só no localStorage) para o servidor conseguir lê-la.
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey, {
  cookieOptions: { maxAge: SESSAO_MAX_AGE_SEGUNDOS },
});
