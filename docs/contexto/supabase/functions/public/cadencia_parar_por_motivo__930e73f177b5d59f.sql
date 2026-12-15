CREATE OR REPLACE FUNCTION public.cadencia_parar_por_motivo(_prospect_cadence_id uuid, _motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_status text;
BEGIN
  SELECT status INTO v_status FROM public.prospect_cadences WHERE id = _prospect_cadence_id;
  IF NOT FOUND OR v_status <> 'active' THEN
    RETURN;
  END IF;

  UPDATE public.prospect_cadences
     SET status = 'completed',
         completed_at = now(),
         paused_reason = coalesce(nullif(_motivo, ''), 'concluida'),
         next_action_date = NULL,
         updated_at = now()
   WHERE id = _prospect_cadence_id
     AND status = 'active';

  UPDATE public.cadence_tasks
     SET status = 'skipped',
         notes = trim(coalesce(notes, '') || ' Cadência encerrada: ' || coalesce(nullif(_motivo, ''), 'concluida') || '.')
   WHERE prospect_cadence_id = _prospect_cadence_id
     AND status IN ('pending', 'scheduled');
END;
$function$
