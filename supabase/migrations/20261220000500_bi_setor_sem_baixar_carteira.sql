-- RECONCILIAÇÃO RETROATIVA (ver AGENTS.md §7)
-- Esta mudança já está em produção desde 2026-12-20. A entrada no ledger
-- (supabase_migrations.schema_migrations, version='20261220000500',
-- name='20261220000500_bi_setor_sem_baixar_carteira') existia sem arquivo
-- correspondente neste repo porque a coluna `statements` do ledger está NULL
-- para essa versão. Não foi possível recuperar o DDL textual original; este
-- arquivo documenta o estado ATUAL dos quatro objetos via introspecção
-- direta do catálogo (pg_get_functiondef em 2026-12-13) e é IDEMPOTENTE:
-- `CREATE OR REPLACE FUNCTION` não falha se a função já existir com a
-- mesma assinatura.
--
-- OBJETOS: quatro wrappers "*_do_ramo" que recortam a carteira de clientes
-- por ramo de atividade (public.clients.ramo_atividade) inteiramente no
-- banco — sem baixar a carteira do setor inteiro para o front — e delegam
-- a agregação pesada para helpers já existentes no repo (ver migrations
-- 20260524193748, 20260529192650, 20260711134320, 20261201220000,
-- 20261013152000, 20261117010000/030000):
--   public.bi_empresas_do_ramo(p_ramo, p_cliente)            -> count()
--   public.bi_benchmark_do_ramo(p_ramo, p_cliente, p_days, p_minimo)
--       -> public.get_industry_benchmark_stats
--   public.bi_sazonalidade_do_ramo(p_ramo, p_cliente, p_months)
--       -> public.get_industry_seasonality
--   public.bi_top_produtos_do_ramo(p_ramo, p_cliente, p_days, p_limit)
--       -> public.get_industry_top_products
-- Todas SECURITY INVOKER (sem prosecdef no catálogo).

CREATE OR REPLACE FUNCTION public.bi_empresas_do_ramo(p_ramo text, p_cliente uuid DEFAULT NULL::uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT count(*)
  FROM public.clients c
  WHERE c.ramo_atividade = p_ramo
    AND c.deleted_at IS NULL
    AND (p_cliente IS NULL OR c.id <> p_cliente)
$function$;

GRANT EXECUTE ON FUNCTION public.bi_empresas_do_ramo(text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.bi_benchmark_do_ramo(
  p_ramo text,
  p_cliente uuid,
  p_days integer DEFAULT 180,
  p_minimo integer DEFAULT 3
)
RETURNS TABLE(escopo text, metric_name text, industry_avg numeric, unit text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  WITH do_ramo AS (
    SELECT c.id
    FROM public.clients c
    WHERE c.ramo_atividade ILIKE p_ramo
      AND c.deleted_at IS NULL
      AND c.id <> p_cliente
  ),
  setor AS (
    SELECT ARRAY(SELECT d.id FROM do_ramo d) AS ids
    WHERE (SELECT count(*) FROM do_ramo) >= p_minimo
  )
  SELECT 'cliente'::text, b.metric_name, b.industry_avg, b.unit
  FROM setor s
  JOIN public.get_industry_benchmark_stats(ARRAY[p_cliente], p_days) b ON true
  UNION ALL
  SELECT 'setor'::text, b.metric_name, b.industry_avg, b.unit
  FROM setor s
  JOIN public.get_industry_benchmark_stats(s.ids, p_days) b ON true
$function$;

GRANT EXECUTE ON FUNCTION public.bi_benchmark_do_ramo(text, uuid, integer, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.bi_sazonalidade_do_ramo(
  p_ramo text,
  p_cliente uuid DEFAULT NULL::uuid,
  p_months integer DEFAULT 24
)
RETURNS TABLE(year double precision, month double precision, avg_quotes_per_company numeric, avg_revenue_per_company numeric, companies_active bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT s.year, s.month, s.avg_quotes_per_company, s.avg_revenue_per_company, s.companies_active
  FROM public.get_industry_seasonality(
    ARRAY(
      SELECT c.id
      FROM public.clients c
      WHERE c.ramo_atividade = p_ramo
        AND c.deleted_at IS NULL
        AND (p_cliente IS NULL OR c.id <> p_cliente)
    ),
    p_months
  ) s
$function$;

GRANT EXECUTE ON FUNCTION public.bi_sazonalidade_do_ramo(text, uuid, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.bi_top_produtos_do_ramo(
  p_ramo text,
  p_cliente uuid DEFAULT NULL::uuid,
  p_days integer DEFAULT 90,
  p_limit integer DEFAULT 5
)
RETURNS TABLE(product_id uuid, product_name text, total_sales bigint, growth_rate numeric)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT t.product_id, t.product_name, t.total_sales, t.growth_rate
  FROM public.get_industry_top_products(
    ARRAY(
      SELECT c.id
      FROM public.clients c
      WHERE c.ramo_atividade = p_ramo
        AND c.deleted_at IS NULL
        AND (p_cliente IS NULL OR c.id <> p_cliente)
    ),
    p_days,
    p_limit
  ) t
$function$;

GRANT EXECUTE ON FUNCTION public.bi_top_produtos_do_ramo(text, uuid, integer, integer) TO authenticated;
