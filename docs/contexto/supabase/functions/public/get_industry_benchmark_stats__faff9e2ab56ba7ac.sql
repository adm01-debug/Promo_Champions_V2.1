CREATE OR REPLACE FUNCTION public.get_industry_benchmark_stats(_company_ids uuid[], _days integer DEFAULT 180)
 RETURNS TABLE(metric_name text, industry_avg numeric, unit text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH parametros AS (
    SELECT
      now() - make_interval(days => GREATEST(COALESCE(_days, 180), 1)) AS inicio,
      GREATEST(COALESCE(_days, 180), 1) / 30.0 AS meses
  ),
  empresas AS (
    SELECT DISTINCT id FROM unnest(COALESCE(_company_ids, '{}'::uuid[])) AS id
    WHERE id IS NOT NULL
  ),
  volume_por_cliente AS (
    SELECT q.client_id, SUM(qi.quantity)::numeric AS unidades
    FROM private.quotes_visiveis q
    JOIN public.quote_items qi ON qi.quote_id = q.id
    JOIN empresas e ON e.id = q.client_id
    CROSS JOIN parametros p
    WHERE q.created_at >= p.inicio
      AND q.deleted_at IS NULL
    GROUP BY q.client_id
  ),
  conversao AS (
    SELECT
      COUNT(*) FILTER (WHERE q.sale_id IS NOT NULL)::numeric
        * 100 / NULLIF(COUNT(*), 0) AS pct
    FROM private.quotes_visiveis q
    JOIN empresas e ON e.id = q.client_id
    CROSS JOIN parametros p
    WHERE q.created_at >= p.inicio
      AND q.deleted_at IS NULL
  ),
  pedidos_por_cliente AS (
    SELECT o.client_id, COUNT(*)::numeric / (SELECT meses FROM parametros) AS por_mes
    FROM private.orders_visiveis o
    JOIN empresas e ON e.id = o.client_id
    CROSS JOIN parametros p
    WHERE o.created_at >= p.inicio
    GROUP BY o.client_id
  ),
  satisfacao AS (
    SELECT AVG(n.score)::numeric AS media
    FROM public.nps_surveys n
    JOIN private.sales_visiveis s ON s.id = n.sale_id
    JOIN empresas e ON e.id = s.client_id
    CROSS JOIN parametros p
    WHERE n.score IS NOT NULL
      AND COALESCE(n.responded_at, n.created_at) >= p.inicio
  )
  SELECT m.metric_name, round(m.valor, 2) AS industry_avg, m.unit
  FROM (
    SELECT 'Volume'::text      AS metric_name,
           (SELECT AVG(unidades) FROM volume_por_cliente) AS valor,
           'un'::text          AS unit,
           1                   AS ordem
    UNION ALL
    SELECT 'Conversão'::text, (SELECT pct FROM conversao), '%'::text, 2
    UNION ALL
    SELECT 'Frequência'::text, (SELECT AVG(por_mes) FROM pedidos_por_cliente),
           'ped/mês'::text, 3
    UNION ALL
    SELECT 'Satisfação'::text, (SELECT media FROM satisfacao), 'NPS 0-10'::text, 4
  ) m
  WHERE m.valor IS NOT NULL
  ORDER BY m.ordem;
$function$
