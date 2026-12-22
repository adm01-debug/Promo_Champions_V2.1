-- types-drift: pre-migration
-- Passo de cadência: arquivamento no lugar do DELETE revogado.
--
-- Causa: 20261230120400_cadencias_motor_regras_e_exclusao.sql tirou o DELETE de
-- cadence_steps (DROP POLICY "Admins and managers can delete cadence_steps" +
-- REVOKE DELETE ... FROM authenticated, anon) para impor "não se exclui,
-- arquiva-se", mas só criou o substituto da CADÊNCIA (arquivar_cadencia).
-- O passo ficou sem saída: o botão "Remover etapa" do front morre em 42501.
--
-- Esta migration entrega o substituto que faltou e tira o passo arquivado de
-- todo caminho que GERA trabalho novo a partir de passo (inscrição manual de
-- orçamento, inscrição de venda por gatilho e duplicação de cadência).
-- Histórico (cadence_tasks já criadas, snapshots de versão) fica intocado.

-- 1. Colunas de arquivamento, espelhando cadences.arquivada_em/por/motivo.
ALTER TABLE public.cadence_steps
  ADD COLUMN IF NOT EXISTS arquivado_em timestamptz,
  ADD COLUMN IF NOT EXISTS arquivado_por uuid,
  ADD COLUMN IF NOT EXISTS arquivado_motivo text;

COMMENT ON COLUMN public.cadence_steps.arquivado_em IS 'Quando o passo saiu de uso. NULL = passo vigente. Preenchido só por public.arquivar_passo_cadencia: o DELETE está revogado desde 20261230120400.';
COMMENT ON COLUMN public.cadence_steps.arquivado_por IS 'auth.uid() de quem arquivou o passo.';
COMMENT ON COLUMN public.cadence_steps.arquivado_motivo IS 'Motivo opcional informado no arquivamento do passo.';

-- Leitura quente: lista de passos vigentes de uma cadência.
CREATE INDEX IF NOT EXISTS idx_cadence_steps_cadence_vigentes
  ON public.cadence_steps (cadence_id, step_order)
  WHERE arquivado_em IS NULL;

-- 2. O substituto do DELETE. SECURITY INVOKER: a policy de UPDATE de
-- cadence_steps ("Quem gere cadencias atualiza passos") já exige
-- pode_gerir_cadencias(auth.uid()); a checagem explícita existe só para o
-- chamador receber um erro nomeado em vez de 0 linhas afetadas.
CREATE OR REPLACE FUNCTION public.arquivar_passo_cadencia(_step_id uuid, _motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linha public.cadence_steps%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_arquivar_passo_cadencia';
  END IF;

  SELECT * INTO v_linha FROM public.cadence_steps WHERE id = _step_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'passo_de_cadencia_inexistente';
  END IF;
  IF v_linha.arquivado_em IS NOT NULL THEN
    RETURN jsonb_build_object(
      'step_id', v_linha.id,
      'cadence_id', v_linha.cadence_id,
      'arquivado_em', v_linha.arquivado_em,
      'ja_arquivado', true
    );
  END IF;

  UPDATE public.cadence_steps
     SET arquivado_em = now(),
         arquivado_por = auth.uid(),
         arquivado_motivo = NULLIF(btrim(COALESCE(_motivo, '')), '')
   WHERE id = _step_id;

  RETURN jsonb_build_object(
    'step_id', _step_id,
    'cadence_id', v_linha.cadence_id,
    'arquivado_em', now(),
    'ja_arquivado', false
  );
END;
$function$;

COMMENT ON FUNCTION public.arquivar_passo_cadencia(_step_id uuid, _motivo text) IS 'Tira um passo de uso sem apagar histórico: é o substituto do DELETE revogado em 20261230120400. Quem gere cadências (admin, gestor, Coordenador Comercial) executa; idempotente.';

REVOKE ALL ON FUNCTION public.arquivar_passo_cadencia(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.arquivar_passo_cadencia(uuid, text) TO authenticated, service_role;

-- 3. Passo arquivado não gera tarefa nova na inscrição manual de orçamento.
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
$function$;

REVOKE ALL ON FUNCTION public.enroll_quote_in_cadence(uuid, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.enroll_quote_in_cadence(uuid, uuid, text) TO authenticated, service_role;

-- 4. Passo arquivado não gera tarefa nova na inscrição de venda (gatilho).
CREATE OR REPLACE FUNCTION public.generate_cadence_tasks()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    step_record RECORD;
BEGIN
    -- Orçamento: enroll_quote_in_cadence já gera as tarefas (filtradas pela
    -- prioridade). Gerar aqui também duplicava cada passo (RB-043).
    IF NEW.quote_id IS NOT NULL THEN
        RETURN NEW;
    END IF;

    -- For each step in the assigned cadence, create a task
    FOR step_record IN
        SELECT id, day_number, title, description, template_content, task_type
        FROM public.cadence_steps
        WHERE cadence_id = NEW.cadence_id
          AND arquivado_em IS NULL
    LOOP
        INSERT INTO public.cadence_tasks (
            prospect_cadence_id,
            cadence_step_id,
            scheduled_date,
            status,
            priority,
            task_type
        ) VALUES (
            NEW.id,
            step_record.id,
            CURRENT_DATE + (step_record.day_number || ' days')::interval,
            'pending',
            'medium',
            step_record.task_type
        );
    END LOOP;

    RETURN NEW;
END;
$function$;

-- 5. Duplicar cadência não leva passo arquivado para a cópia.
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
$function$;
