-- Etapa 166 (A-24) — comparacao setorial sem baixar a carteira de clientes.
--
-- `useIndustryTrends`, `useClientSeasonality` e `useClientVsIndustry` liam
-- todos os `clients` do ramo so para montar o `_company_ids` das RPCs de setor
-- (src/hooks/bi/useIndustryTrends.ts:12 e :49, src/hooks/bi/useClientVsIndustry.ts:96).
-- A lista de ids ia inteira para o navegador e voltava inteira no request
-- seguinte. Os wrappers abaixo resolvem o ramo no banco e delegam para as
-- funcoes que ja existiam.
--
-- Regra de ramo mantida igual a de cada gancho: `=` (exato) em top produtos e
-- sazonalidade, `ilike` no benchmark, que e como o painel comparava.

-- Quantas empresas ativas existem no ramo. Os ganchos so mostram comparacao
-- setorial a partir de tres empresas; abaixo disso a media nao diz nada.
CREATE OR REPLACE FUNCTION public.bi_empresas_do_ramo(
  p_ramo    text,
  p_cliente uuid DEFAULT NULL
)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
  SELECT count(*)
  FROM public.clients c
  WHERE c.ramo_atividade = p_ramo
    AND c.deleted_at IS NULL
    AND (p_cliente IS NULL OR c.id <> p_cliente)
$fn$;

COMMENT ON FUNCTION public.bi_empresas_do_ramo(text, uuid) IS
  'Etapa 166 (A-24): quantidade de empresas ativas no ramo, sem baixar a carteira. Usado por src/hooks/bi/useIndustryTrends.ts e useClientSeasonality.';

CREATE OR REPLACE FUNCTION public.bi_benchmark_do_ramo(
  p_ramo    text,
  p_cliente uuid,
  p_days    integer DEFAULT 180,
  p_minimo  integer DEFAULT 3
)
RETURNS TABLE (
  escopo       text,
  metric_name  text,
  industry_avg numeric,
  unit         text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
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
$fn$;

COMMENT ON FUNCTION public.bi_benchmark_do_ramo(text, uuid, integer, integer) IS
  'Etapa 166 (A-24): benchmark do cliente e do ramo em uma chamada, calculado no banco. Substitui a leitura de clients em src/hooks/bi/useClientVsIndustry.ts.';

CREATE OR REPLACE FUNCTION public.bi_top_produtos_do_ramo(
  p_ramo    text,
  p_cliente uuid DEFAULT NULL,
  p_days    integer DEFAULT 90,
  p_limit   integer DEFAULT 5
)
RETURNS TABLE (
  product_id   uuid,
  product_name text,
  total_sales  bigint,
  growth_rate  numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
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
$fn$;

COMMENT ON FUNCTION public.bi_top_produtos_do_ramo(text, uuid, integer, integer) IS
  'Etapa 166 (A-24): top produtos do ramo resolvendo o ramo no banco. Substitui a leitura de clients em src/hooks/bi/useIndustryTrends.ts.';

CREATE OR REPLACE FUNCTION public.bi_sazonalidade_do_ramo(
  p_ramo    text,
  p_cliente uuid DEFAULT NULL,
  p_months  integer DEFAULT 24
)
RETURNS TABLE (
  year                     double precision,
  month                    double precision,
  avg_quotes_per_company   numeric,
  avg_revenue_per_company  numeric,
  companies_active         bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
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
$fn$;

COMMENT ON FUNCTION public.bi_sazonalidade_do_ramo(text, uuid, integer) IS
  'Etapa 166 (A-24): sazonalidade do ramo resolvendo o ramo no banco. Substitui a leitura de clients em src/hooks/bi/useIndustryTrends.ts:49.';

GRANT EXECUTE ON FUNCTION public.bi_empresas_do_ramo(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bi_benchmark_do_ramo(text, uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bi_top_produtos_do_ramo(text, uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bi_sazonalidade_do_ramo(text, uuid, integer) TO authenticated;