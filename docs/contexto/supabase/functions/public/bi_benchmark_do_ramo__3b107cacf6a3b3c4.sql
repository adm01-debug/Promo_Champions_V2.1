CREATE OR REPLACE FUNCTION public.bi_benchmark_do_ramo(p_ramo text, p_cliente uuid, p_days integer DEFAULT 180, p_minimo integer DEFAULT 3)
 RETURNS TABLE(escopo text, metric_name text, industry_avg numeric, unit text)
 LANGUAGE sql
 STABLE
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
$function$
