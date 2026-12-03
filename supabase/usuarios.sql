-- Usuários do sistema: quem entra, quais telas vê e se pode excluir/editar.
-- O login de cada um fica no Supabase Auth (e-mail interno "<login>@estoque.local");
-- aqui fica o perfil. Só existe um master, criado à mão.
-- Idempotente: pode rodar mais de uma vez.

create table if not exists public."ESTOQUE_usuario" (
  id uuid primary key references auth.users(id) on delete cascade,
  login text not null unique,
  nome text not null,
  is_master boolean not null default false,
  telas text[] not null default '{}',
  pode_excluir boolean not null default false,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists "ESTOQUE_usuario_um_master"
  on public."ESTOQUE_usuario" ((true)) where is_master;

alter table public."ESTOQUE_usuario" enable row level security;

do $$
begin
  if not exists (select 1 from pg_policy where polrelid = 'public."ESTOQUE_usuario"'::regclass) then
    create policy "Usuários disponíveis no sistema"
      on public."ESTOQUE_usuario"
      for all
      to anon, authenticated
      using (true)
      with check (true);
  end if;
end $$;

-- Quem lançou a transação. Preenchido pelo banco com o usuário logado.
-- A FK aponta para ESTOQUE_usuario (e não auth.users) para o Histórico conseguir
-- embutir o nome de quem lançou. Só usuários do estoque conseguem logar.
alter table public."ESTOQUE_transaction"
  add column if not exists usuario_id uuid default auth.uid()
  references public."ESTOQUE_usuario"(id) on delete set null;
