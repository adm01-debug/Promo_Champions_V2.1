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

  -- quotes.created_by ja e salespeople.id (FK quotes_created_by_fkey).
  SELECT q.created_by INTO v_salesperson_id
  FROM public.quotes q
  WHERE q.id = _quote_id;

  INSERT INTO public.prospect_cadences (
    quote_id, cadence_id, salesperson_id, enrollment_source, next_action_date, prioridade
  ) VALUES (
    _quote_id, _cadence_id, v_salesperson_id, 'manual', v_hoje, v_prioridade
  )
  RETURNING id INTO v_enrollment_id;

  -- Data provisoria de hoje (a tela mostra algo) e scheduled_at NULL: o motor
  -- calcula o instante real em horas/dias uteis antes do primeiro toque.
  INSERT INTO public.cadence_tasks (prospect_cadence_id, cadence_step_id, scheduled_date, scheduled_at)
  SELECT v_enrollment_id,
         cs.id,
         v_hoje,
         NULL
  FROM public.cadence_steps cs
  WHERE cs.cadence_id = _cadence_id
    AND cs.arquivado_em IS NULL
    AND (cs.prioridades IS NULL OR v_prioridade = ANY (cs.prioridades))
  ORDER BY cs.step_order;

  RETURN v_enrollment_id;
END;
$function$
