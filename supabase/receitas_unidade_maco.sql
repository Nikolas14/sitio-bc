-- Inclui a unidade MAÇO na restrição de unidade dos ingredientes de receita. Idempotente.
-- Remove qualquer check antigo sobre a coluna unit e recria com a lista completa.

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public."ESTOQUE_recipe_ingredient"'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%unit%'
  loop
    execute format('alter table public."ESTOQUE_recipe_ingredient" drop constraint %I', r.conname);
  end loop;
end $$;

alter table public."ESTOQUE_recipe_ingredient"
  add constraint "ESTOQUE_recipe_ingredient_unit_check"
  check (unit in ('G', 'KG', 'ML', 'L', 'UN', 'MAÇO'));
