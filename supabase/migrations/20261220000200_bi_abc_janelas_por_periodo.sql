-- RECONCILIAÇÃO RETROATIVA (ver AGENTS.md §7)
-- Esta mudança já está em produção desde 2026-12-20. A entrada no ledger
-- (supabase_migrations.schema_migrations, version='20261220000200',
-- name='20261220000200_bi_abc_janelas_por_periodo') existia sem arquivo
-- correspondente neste repo porque a coluna `statements` do ledger está NULL
-- para essa versão. Não foi possível recuperar o DDL textual original; este
-- arquivo documenta o estado ATUAL do objeto via introspecção direta do
-- catálogo (pg_get_viewdef em 2026-12-13) e é IDEMPOTENTE: `CREATE OR
-- REPLACE VIEW` não falha se a view já existir com a mesma definição.
--
-- OBJETO: view public.bi_abc_janelas — compara, por cliente, a receita da
-- janela "recente" (últimos 365 dias a partir da venda mais recente) com a
-- janela "anterior" (365-730 dias atrás), no próprio banco. Usada para
-- detectar queda/alta de receita por cliente sem baixar a carteira inteira
-- no front. security_invoker confirmado ligado no catálogo.

CREATE OR REPLACE VIEW public.bi_abc_janelas
WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT
    s.amount,
    COALESCE(
      s.client_id::text,
      CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name ELSE NULL END
    ) AS cliente_key,
    s.client_name,
    s.created_at
  FROM public.sales s
  WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])
),
janelas AS (
  SELECT
    'recente'::text AS janela,
    max(ganhas.created_at) + interval '00:00:00.001' - interval '365 days' AS inicio,
    max(ganhas.created_at) + interval '00:00:00.001' AS fim
  FROM ganhas
  HAVING max(ganhas.created_at) IS NOT NULL
  UNION ALL
  SELECT
    'anterior'::text AS janela,
    max(ganhas.created_at) + interval '00:00:00.001' - interval '730 days',
    max(ganhas.created_at) + interval '00:00:00.001' - interval '365 days'
  FROM ganhas
  HAVING max(ganhas.created_at) IS NOT NULL
)
SELECT
  j.janela,
  g.cliente_key AS rotulo,
  sum(COALESCE(g.amount, 0::numeric)) AS receita,
  count(*) AS vendas,
  max(g.created_at) AS ultima_venda,
  min(j.fim) FILTER (WHERE j.janela = 'recente'::text) AS ancora
FROM janelas j
JOIN ganhas g ON g.created_at >= j.inicio AND g.created_at < j.fim
WHERE g.cliente_key IS NOT NULL
GROUP BY j.janela, g.cliente_key;
