CREATE OR REPLACE FUNCTION public.claim_pending_cadence_tasks(p_today date, p_limit integer DEFAULT 20)
 RETURNS TABLE(task_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH claimed AS (
    SELECT ct.id
    FROM public.cadence_tasks ct
    JOIN public.prospect_cadences pc ON pc.id = ct.prospect_cadence_id
    JOIN public.cadence_steps cs ON cs.id = ct.cadence_step_id
    WHERE ct.status     = 'pending'
      AND ct.task_type  = 'automatic'
      AND pc.status     = 'active'   -- never fire for paused/cancelled cadences
      AND (
            (ct.scheduled_at IS NOT NULL AND ct.scheduled_at <= now())
         OR (ct.scheduled_at IS NULL AND cs.offset_hours IS NULL AND ct.scheduled_date <= p_today)
      )
    ORDER BY ct.scheduled_date ASC
    LIMIT p_limit
    FOR UPDATE OF ct SKIP LOCKED    -- atomic; concurrent runners skip locked rows
  )
  UPDATE public.cadence_tasks
  SET    status = 'processing',
         updated_at = now()
  FROM   claimed
  WHERE  cadence_tasks.id = claimed.id
  RETURNING cadence_tasks.id AS task_id;
END;
$function$
