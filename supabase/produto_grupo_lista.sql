-- Grupo do produto (agrupamento livre na tela de cadastro; vazio = sem grupo).
-- "onList" indica se o produto está na lista de venda (catálogo).
-- "group" é palavra reservada no Postgres, por isso vai entre aspas.
alter table public."ESTOQUE_product"
  add column if not exists "group" text not null default '',
  add column if not exists "onList" boolean not null default true;
