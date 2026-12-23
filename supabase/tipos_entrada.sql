-- Tipos de entrada (lista editável em Configurações). Começa vazia; os tipos são cadastrados na tela.
-- Idempotente: não sobrescreve a lista se a chave já existir.
insert into public."ESTOQUE_configuracao" (chave, valor) values
  ('tipos_entrada', '[]')
on conflict (chave) do nothing;
