-- Diárias do frango e do boi, que antes eram digitadas na tela de frequência.
-- Idempotente: as linhas já existentes não são sobrescritas. Valor 0 até preencher em Configurações.

insert into public."ESTOQUE_configuracao" (chave, valor) values
  ('diaria_frango', '0'),
  ('diaria_boi', '0')
on conflict (chave) do nothing;
