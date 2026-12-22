CREATE OR REPLACE FUNCTION public.duplicar_cadencia(_cadence_id uuid, _nome text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_origem public.cadences%ROWTYPE;
  v_nova uuid;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_duplicar_cadencia';
  END IF;

  SELECT * INTO v_origem FROM public.cadences WHERE id = _cadence_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadencia_inexistente';
  END IF;

  INSERT INTO public.cadences (
    name, description, cadence_type, is_active, origem_id, version,
    stop_on_reply, stop_on_won, stop_on_lost, stop_on_unsubscribe,
    allowed_start, allowed_end, allowed_weekdays, timezone
  ) VALUES (
    COALESCE(NULLIF(btrim(_nome), ''), v_origem.name || ' (cópia)'),
    v_origem.description, v_origem.cadence_type, false, _cadence_id, 1,
    v_origem.stop_on_reply, v_origem.stop_on_won, v_origem.stop_on_lost,
    v_origem.stop_on_unsubscribe, v_origem.allowed_start, v_origem.allowed_end,
    v_origem.allowed_weekdays, v_origem.timezone
  ) RETURNING id INTO v_nova;

  INSERT INTO public.cadence_steps (
    cadence_id, day_number, offset_hours, action_type, title, description,
    template_content, step_order, needs_approval, singu_variables, task_type,
    prioridades, encerra_cadencia, ancora, dias_uteis, horas_uteis
  )
  SELECT v_nova, day_number, offset_hours, action_type, title, description,
         template_content, step_order, needs_approval, singu_variables, task_type,
         prioridades, encerra_cadencia, ancora, dias_uteis, horas_uteis
    FROM public.cadence_steps
   WHERE cadence_id = _cadence_id
     AND arquivado_em IS NULL
   ORDER BY step_order;

  RETURN v_nova;
END;
$function$
