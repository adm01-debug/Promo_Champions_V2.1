CREATE OR REPLACE FUNCTION public.bi_sazonalidade_do_ramo(p_ramo text, p_cliente uuid DEFAULT NULL::uuid, p_months integer DEFAULT 24)
 RETURNS TABLE(year double precision, month double precision, avg_quotes_per_company numeric, avg_revenue_per_company numeric, companies_active bigint)
 LANGUAGE sql
 STABLE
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
$function$
