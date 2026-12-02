-- Cadastro de aeroportos: nome no padrão "NOME (CÓDIGO)" e taxa por kg de cada um.
-- Usado no dropdown do cadastro de clientes e na taxa preenchida na cobrança.
-- Idempotente: pode rodar mais de uma vez.

create table if not exists public."ESTOQUE_aeroporto" (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (nome ~ ' \([A-Z]{3}\)$'),
  taxa_kg numeric(10, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public."ESTOQUE_aeroporto" enable row level security;

do $$
begin
  if not exists (select 1 from pg_policy where polrelid = 'public."ESTOQUE_aeroporto"'::regclass) then
    create policy "Aeroportos disponíveis no sistema"
      on public."ESTOQUE_aeroporto"
      for all
      to anon, authenticated
      using (true)
      with check (true);
  end if;
end $$;

-- Guarulhos já tinha taxa cadastrada na configuração (ver supabase/taxas_aeroporto.sql).
insert into public."ESTOQUE_aeroporto" (nome, taxa_kg) values
  ('GUARULHOS (GRU)', 4.43)
on conflict (nome) do nothing;

-- A lista de taxas saiu da configuração e foi para o cadastro de aeroportos.
delete from public."ESTOQUE_configuracao" where chave = 'taxas_aeroporto';
