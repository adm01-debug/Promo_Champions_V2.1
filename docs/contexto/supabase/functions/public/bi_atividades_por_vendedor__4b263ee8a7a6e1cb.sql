CREATE OR REPLACE FUNCTION public.bi_atividades_por_vendedor(p_desde timestamp with time zone, p_ate timestamp with time zone)
 RETURNS TABLE(salesperson_id uuid, total bigint, calls bigint, emails bigint, meetings bigint, linkedin bigint, whatsapp bigint, connected bigint, scheduled bigint, qualified bigint, no_answer bigint, not_interested bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT
    a.salesperson_id,
    count(*) AS total,
    count(*) FILTER (WHERE a.activity_type = 'call') AS calls,
    count(*) FILTER (WHERE a.activity_type = 'email') AS emails,
    count(*) FILTER (WHERE a.activity_type = 'meeting') AS meetings,
    count(*) FILTER (WHERE a.activity_type = 'linkedin') AS linkedin,
    count(*) FILTER (WHERE a.activity_type = 'whatsapp') AS whatsapp,
    count(*) FILTER (WHERE a.outcome = 'connected') AS connected,
    count(*) FILTER (WHERE a.outcome = 'scheduled') AS scheduled,
    count(*) FILTER (WHERE a.outcome = 'qualified') AS qualified,
    count(*) FILTER (WHERE a.outcome = 'no_answer') AS no_answer,
    count(*) FILTER (WHERE a.outcome = 'not_interested') AS not_interested
  FROM public.activities a
  WHERE a.deleted_at IS NULL
    AND a.salesperson_id IS NOT NULL
    AND a.created_at >= p_desde
    AND a.created_at <= p_ate
  GROUP BY a.salesperson_id
$function$
