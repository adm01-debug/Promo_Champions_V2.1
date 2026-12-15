CREATE OR REPLACE FUNCTION public.bi_atividades_por_dia(p_desde timestamp with time zone, p_ate timestamp with time zone, p_salesperson_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(dia date, total bigint, calls bigint, emails bigint, meetings bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT
    (a.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
    count(*) AS total,
    count(*) FILTER (WHERE a.activity_type = 'call') AS calls,
    count(*) FILTER (WHERE a.activity_type = 'email') AS emails,
    count(*) FILTER (WHERE a.activity_type = 'meeting') AS meetings
  FROM public.activities a
  WHERE a.deleted_at IS NULL
    AND a.created_at >= p_desde
    AND a.created_at <= p_ate
    AND (p_salesperson_id IS NULL OR a.salesperson_id = p_salesperson_id)
  GROUP BY 1
$function$
