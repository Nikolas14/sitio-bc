-- Receitas de produção (ficha por kg de carne). Idempotente.
-- quant_per_kg = quantidade do ingrediente para cada 1 kg de carne.

create table if not exists public."ESTOQUE_recipe" (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public."ESTOQUE_recipe_ingredient" (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public."ESTOQUE_recipe"(id) on delete cascade,
  name text not null,
  quant_per_kg numeric not null check (quant_per_kg > 0),
  unit text not null default 'G' check (unit in ('G', 'KG', 'ML', 'L', 'UN', 'MAÇO')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public."ESTOQUE_recipe" enable row level security;
alter table public."ESTOQUE_recipe_ingredient" enable row level security;

do $$
begin
  if not exists (select 1 from pg_policy where polrelid = 'public."ESTOQUE_recipe"'::regclass) then
    create policy "Receitas disponíveis no sistema"
      on public."ESTOQUE_recipe"
      for all
      to anon, authenticated
      using (true)
      with check (true);
  end if;
  if not exists (select 1 from pg_policy where polrelid = 'public."ESTOQUE_recipe_ingredient"'::regclass) then
    create policy "Ingredientes de receita disponíveis no sistema"
      on public."ESTOQUE_recipe_ingredient"
      for all
      to anon, authenticated
      using (true)
      with check (true);
  end if;
end $$;
