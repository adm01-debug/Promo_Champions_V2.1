-- RECONCILIAÇÃO RETROATIVA (ver AGENTS.md §7)
-- Esta mudança já está em produção desde 2026-12-20. A entrada no ledger
-- (supabase_migrations.schema_migrations, version='20261220000100',
-- name='20261220000100_bi_abc_agrega_no_banco') existia sem arquivo
-- correspondente neste repo porque a coluna `statements` do ledger está NULL
-- para essa versão. Não foi possível recuperar o DDL textual original; este
-- arquivo documenta o estado ATUAL do objeto via introspecção direta do
-- catálogo (pg_views.definition / pg_get_viewdef em 2026-12-13) e é
-- IDEMPOTENTE: `CREATE OR REPLACE VIEW` não falha se a view já existir com
-- a mesma definição, e reproduz o mesmo estado numa base nova.
--
-- OBJETO: view public.bi_abc_vendas — agrega receita/contagem de vendas
-- ganhas por produto e por cliente no próprio banco (substitui cálculo de
-- curva ABC feito no front, que baixava todas as vendas). security_invoker
-- confirmado ligado no catálogo (pg_class.reloptions = {security_invoker=true}),
-- então a view roda com os privilégios/RLS de quem consulta, não do dono.

CREATE OR REPLACE VIEW public.bi_abc_vendas
WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT
    s.amount,
    s.product_name,
    COALESCE(
      s.client_id::text,
      CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name ELSE NULL END
    ) AS cliente_key,
    s.client_name,
    s.created_at
  FROM public.sales s
  WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])
)
SELECT
  'produto'::text AS eixo,
  ganhas.product_name AS rotulo,
  sum(COALESCE(ganhas.amount, 0::numeric)) AS receita,
  count(*) AS vendas,
  max(ganhas.created_at) AS ultima_venda
FROM ganhas
WHERE ganhas.product_name IS NOT NULL
GROUP BY ganhas.product_name
UNION ALL
SELECT
  'cliente'::text AS eixo,
  ganhas.cliente_key AS rotulo,
  sum(COALESCE(ganhas.amount, 0::numeric)) AS receita,
  count(*) AS vendas,
  max(ganhas.created_at) AS ultima_venda
FROM ganhas
WHERE ganhas.cliente_key IS NOT NULL
GROUP BY ganhas.cliente_key;
