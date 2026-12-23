-- Produto inativo: sai de estoque, conferência, projeção/saldo e lista de preço,
-- mas o histórico (movimentos e projeções) continua. Usado para produtos que
-- deixaram de ser produzidos, já que o produto com movimentos não pode ser excluído.
alter table public."ESTOQUE_product"
  add column if not exists "ativo" boolean not null default true;

-- Views de estoque passam a ignorar produtos inativos.
create or replace view public."ESTOQUE_v_inventory_summary" as
 SELECT p.id,
    p.name,
    p.type,
    p.price,
    COALESCE(sum(
        CASE
            WHEN (o.type = 'IN'::text) THEN o.quant
            ELSE (- o.quant)
        END), (0)::numeric) AS current_stock
   FROM ("ESTOQUE_product" p
     LEFT JOIN "ESTOQUE_operation" o ON ((p.id = o.product_id)))
  WHERE p.ativo
  GROUP BY p.id, p.name, p.type, p.price;

create or replace view public."ESTOQUE_v_estoque_vs_projecao" as
 WITH resumo_estoque AS (
         SELECT p.id AS product_id,
            p.name AS product_name,
            p.type,
            COALESCE(( SELECT sum(
                        CASE
                            WHEN (op.type = 'IN'::text) THEN op.quant
                            WHEN (op.type = 'OUT'::text) THEN (- op.quant)
                            ELSE (0)::numeric
                        END) AS sum
                   FROM "ESTOQUE_operation" op
                  WHERE ((op.product_id)::text = (p.id)::text)), (0)::numeric) AS estoque_real,
            COALESCE(( SELECT sum(pr.quant) AS sum
                   FROM "ESTOQUE_projection" pr
                  WHERE (((pr.product_id)::text = (p.id)::text) AND (pr.status = 'ABERTO'::text))), (0)::numeric) AS total_projetado
           FROM "ESTOQUE_product" p
          WHERE p.ativo
        )
 SELECT resumo_estoque.product_id,
    resumo_estoque.product_name,
    resumo_estoque.type,
    resumo_estoque.estoque_real,
    resumo_estoque.total_projetado,
    (resumo_estoque.estoque_real - resumo_estoque.total_projetado) AS saldo_previsto
   FROM resumo_estoque;
