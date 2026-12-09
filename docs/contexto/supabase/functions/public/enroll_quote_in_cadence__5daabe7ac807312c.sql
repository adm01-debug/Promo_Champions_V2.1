CREATE OR REPLACE FUNCTION public.enroll_quote_in_cadence(_quote_id uuid, _cadence_id uuid, _prioridade text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_enrollment_id uuid;
  v_salesperson_id uuid;
  v_prioridade text;
  v_prioridade_orcamento text;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  SELECT q.prioridade INTO v_prioridade_orcamento
  FROM public.quotes q
  WHERE q.id = _quote_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'enroll_quote_in_cadence: orçamento % não existe', _quote_id
      USING ERRCODE = 'P0002';
  END IF;

  -- Do navegador (auth.uid() presente): mesma regra da policy de UPDATE de
  -- quotes. Gatilho de serviço (sem usuário) passa.
  IF auth.uid() IS NOT NULL
     AND NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.quotes q
       WHERE q.id = _quote_id
         AND q.created_by IS NOT NULL
         AND q.created_by = public.get_current_salesperson_id()
     ) THEN
    RAISE EXCEPTION 'enroll_quote_in_cadence: sem permissão para este orçamento'
      USING ERRCODE = '42501';
  END IF;

  v_prioridade := lower(COALESCE(NULLIF(btrim(_prioridade), ''), v_prioridade_orcamento, 'media'));
  IF v_prioridade NOT IN ('alta', 'media', 'baixa') THEN
    RAISE EXCEPTION 'enroll_quote_in_cadence: prioridade inválida (%)', _prioridade
      USING ERRCODE = '22023';
  END IF;

  SELECT sp.id INTO v_salesperson_id
  FROM public.quotes q
  LEFT JOIN public.salespeople sp ON sp.auth_user_id = q.created_by
  WHERE q.id = _quote_id;

  INSERT INTO public.prospect_cadences (
    quote_id, cadence_id, salesperson_id, enrollment_source, next_action_date, prioridade
  ) VALUES (
    _quote_id, _cadence_id, v_salesperson_id, 'manual', v_hoje, v_prioridade
  )
  RETURNING id INTO v_enrollment_id;

  -- Passo em dia: dia 1 = hoje (convenção de sempre). Passo em horas úteis:
  -- data provisória de hoje e scheduled_at NULL até a edge agendar.
  INSERT INTO public.cadence_tasks (prospect_cadence_id, cadence_step_id, scheduled_date)
  SELECT v_enrollment_id,
         cs.id,
         CASE WHEN cs.offset_hours IS NULL THEN v_hoje + (cs.day_number - 1) ELSE v_hoje END
  FROM public.cadence_steps cs
  WHERE cs.cadence_id = _cadence_id
    AND (cs.prioridades IS NULL OR v_prioridade = ANY (cs.prioridades))
  ORDER BY cs.step_order;

  RETURN v_enrollment_id;
END;
$function$
