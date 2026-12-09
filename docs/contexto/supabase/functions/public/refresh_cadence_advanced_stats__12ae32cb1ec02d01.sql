CREATE OR REPLACE FUNCTION public.refresh_cadence_advanced_stats()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linhas integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'Sem permissão para atualizar estatísticas de cadência' USING ERRCODE = '42501';
  END IF;

  WITH inscritos AS (
    SELECT pc.cadence_id, pc.sale_id, pc.started_at
    FROM public.prospect_cadences pc
    WHERE pc.sale_id IS NOT NULL
  ),
  envio AS (
    SELECT i.cadence_id,
           sum(e.total_sent) AS enviados,
           sum(e.total_clicks) AS cliques
    FROM inscritos i
    JOIN public.email_engagement_scores e ON e.sale_id = i.sale_id
    GROUP BY i.cadence_id
  ),
  agenda AS (
    SELECT i.cadence_id, count(DISTINCT i.sale_id)::integer AS agendados
    FROM inscritos i
    JOIN public.activities a
      ON a.sale_id = i.sale_id
     AND a.activity_type = 'meeting'
     AND a.deleted_at IS NULL
     AND a.created_at >= i.started_at
    GROUP BY i.cadence_id
  ),
  -- CTE com DML roda sempre, mesmo sem ser referenciada: limpa o snapshot do dia antes de regravar.
  apagados AS (
    DELETE FROM public.cadence_advanced_stats s
    WHERE s.recorded_at::date = current_date
    RETURNING 1
  ),
  ins AS (
    INSERT INTO public.cadence_advanced_stats (cadence_id, click_rate, bookings_count, recorded_at)
    SELECT c.id,
           CASE WHEN coalesce(e.enviados, 0) > 0
                THEN round(100.0 * e.cliques / e.enviados, 2) END,
           coalesce(a.agendados, 0),
           now()
    FROM public.cadences c
    LEFT JOIN envio e ON e.cadence_id = c.id
    LEFT JOIN agenda a ON a.cadence_id = c.id
    RETURNING 1
  )
  SELECT count(*) INTO v_linhas FROM ins;

  RETURN v_linhas;
END;
$function$
