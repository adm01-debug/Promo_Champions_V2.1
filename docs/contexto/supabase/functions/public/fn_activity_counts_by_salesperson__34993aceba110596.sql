CREATE OR REPLACE FUNCTION public.fn_activity_counts_by_salesperson(p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS TABLE(salesperson_id uuid, activity_type text, outcome text, total bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT
    a.salesperson_id,
    a.activity_type,
    a.outcome,
    count(*)::bigint AS total
  FROM public.activities AS a
  WHERE a.deleted_at IS NULL
    AND a.created_at >= p_start
    AND a.created_at <= p_end
    AND a.salesperson_id IS NOT NULL
  GROUP BY a.salesperson_id, a.activity_type, a.outcome
$function$
