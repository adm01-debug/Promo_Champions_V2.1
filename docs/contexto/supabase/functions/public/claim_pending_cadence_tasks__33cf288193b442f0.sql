CREATE OR REPLACE FUNCTION public.claim_pending_cadence_tasks(p_today date, p_limit integer DEFAULT 20)
 RETURNS TABLE(task_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RETURN QUERY
  WITH claimed AS (
    SELECT ct.id
    FROM public.cadence_tasks ct
    JOIN public.prospect_cadences pc ON pc.id = ct.prospect_cadence_id
    WHERE ct.status     = 'pending'
      AND ct.task_type  = 'automatic'
      AND pc.status     = 'active'
      AND ct.scheduled_at IS NOT NULL
      AND ct.scheduled_at <= now()
    ORDER BY ct.scheduled_at ASC
    LIMIT p_limit
    FOR UPDATE OF ct SKIP LOCKED
  )
  UPDATE public.cadence_tasks
  SET    status = 'processing',
         updated_at = now()
  FROM   claimed
  WHERE  cadence_tasks.id = claimed.id
  RETURNING cadence_tasks.id AS task_id;
END;
$function$
