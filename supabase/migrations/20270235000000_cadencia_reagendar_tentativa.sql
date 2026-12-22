-- types-drift: pre-migration (a coluna cadence_tasks.tentativa e a função abaixo nascem
-- nesta migration; os types do banco vivo são de antes)
--
-- Causa: a regra de desfecho "Tentar Novamente" é configurável na tela
-- (src/components/sales/cadence/CadenceOutcomeConfig.tsx:229 coleta retry_delay_hours,
-- :268 coleta max_retries e :380 exibe "Tentar em Nh (Max M)") e gravada em
-- public.cadence_outcome_rules desde 20260508142744, mas o único consumidor do campo no
-- sistema inteiro era um log: src/components/cadences/TodaysCadenceTasks.tsx:123-124
-- escrevia `log.info('retry_scheduled', ...)` e nada mais. Nenhum cron, nenhuma edge
-- function e nenhuma função de banco liam retry_delay_hours, max_retries ou
-- fallback_action. Resultado: o gestor configurava "Tentar em 4h (Max 3)", o vendedor
-- registrava "não atendeu" e a cadência morria em silêncio naquele desfecho — nenhuma
-- tarefa nova, nenhum próximo passo para o lead.
--
-- Correção: o motor passa a existir onde já mora o resto da cadência (banco).
--   1. cadence_tasks.tentativa registra qual tentativa aquela tarefa é.
--   2. cadencia_reagendar_tentativa lê a regra do desfecho e, enquanto a próxima
--      tentativa couber em max_retries, cria a tarefa seguinte do MESMO passo em
--      now() + retry_delay_hours. Estourado o máximo, aplica fallback_action.
--
-- Semântica de fallback_action (o campo nasceu em 20260508142744 e nunca foi lido nem
-- oferecido no formulário): 'pause' pausa a inscrição, 'finish' a encerra via
-- cadencia_parar_por_motivo, 'next_step' (e NULL) apenas param a retentativa e deixam os
-- passos restantes da cadência seguirem. O default continua sendo não fazer nada
-- destrutivo, porque qual deve ser o padrão da casa é decisão do dono.

BEGIN;

ALTER TABLE public.cadence_tasks
  ADD COLUMN IF NOT EXISTS tentativa integer NOT NULL DEFAULT 1;

COMMENT ON COLUMN public.cadence_tasks.tentativa IS
  'Número da tentativa deste passo: 1 é o toque original, 2+ são retentativas criadas por cadencia_reagendar_tentativa.';

CREATE OR REPLACE FUNCTION public.cadencia_reagendar_tentativa(p_task_id uuid, p_outcome text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_prospect_cadence_id uuid;
  v_cadence_step_id uuid;
  v_tentativa integer;
  v_priority text;
  v_task_type text;
  v_status_inscricao text;
  v_regra public.cadence_outcome_rules%ROWTYPE;
  v_max integer;
  v_proxima integer;
  v_quando timestamptz;
  v_data date;
  v_fallback text;
BEGIN
  SELECT ct.prospect_cadence_id, ct.cadence_step_id, ct.tentativa, ct.priority, ct.task_type
    INTO v_prospect_cadence_id, v_cadence_step_id, v_tentativa, v_priority, v_task_type
    FROM public.cadence_tasks ct
   WHERE ct.id = p_task_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadencia_reagendar_tentativa: tarefa % não existe', p_task_id
      USING ERRCODE = 'P0002';
  END IF;

  -- A função é DEFINER, então não é filtrada pelas policies de cadence_tasks /
  -- prospect_cadences: a mesma regra delas vale aqui no corpo. service_role (motor e
  -- jobs) entra sem usuário no JWT e segue autorizado.
  IF auth.uid() IS NOT NULL
     AND NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.prospect_cadences pc
        WHERE pc.id = v_prospect_cadence_id
          AND pc.salesperson_id = public.get_current_salesperson_id()
     ) THEN
    RAISE EXCEPTION 'cadencia_reagendar_tentativa: sem permissão para esta inscrição'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_regra
    FROM public.cadence_outcome_rules r
   WHERE r.outcome = p_outcome
   ORDER BY r.created_at
   LIMIT 1;

  IF NOT FOUND OR coalesce(v_regra.next_action, '') <> 'retry' THEN
    RETURN jsonb_build_object('acao', 'nenhuma', 'motivo', 'desfecho sem regra de retentativa');
  END IF;

  SELECT pc.status INTO v_status_inscricao
    FROM public.prospect_cadences pc
   WHERE pc.id = v_prospect_cadence_id;

  IF coalesce(v_status_inscricao, '') <> 'active' THEN
    RETURN jsonb_build_object('acao', 'nenhuma', 'motivo', 'inscrição não está ativa');
  END IF;

  v_max := greatest(coalesce(v_regra.max_retries, 1), 1);
  v_proxima := coalesce(v_tentativa, 1) + 1;

  IF v_proxima <= v_max THEN
    v_quando := now() + (greatest(coalesce(v_regra.retry_delay_hours, 0), 0) || ' hours')::interval;
    v_data := (v_quando AT TIME ZONE coalesce(nullif(v_regra.timezone, ''), 'America/Sao_Paulo'))::date;

    -- Clique duplo na tela não vira duas tarefas: a retentativa daquele passo é única.
    IF EXISTS (
      SELECT 1 FROM public.cadence_tasks ct
       WHERE ct.prospect_cadence_id = v_prospect_cadence_id
         AND ct.cadence_step_id = v_cadence_step_id
         AND ct.tentativa = v_proxima
         AND ct.status = 'pending'
    ) THEN
      RETURN jsonb_build_object('acao', 'ja_reagendada', 'tentativa', v_proxima);
    END IF;

    INSERT INTO public.cadence_tasks (
      prospect_cadence_id, cadence_step_id, scheduled_date, scheduled_at,
      status, priority, task_type, tentativa
    ) VALUES (
      v_prospect_cadence_id, v_cadence_step_id, v_data, v_quando,
      'pending', v_priority, coalesce(v_task_type, 'manual'), v_proxima
    );

    UPDATE public.prospect_cadences
       SET next_action_date = least(coalesce(next_action_date, v_data), v_data),
           updated_at = now()
     WHERE id = v_prospect_cadence_id;

    RETURN jsonb_build_object(
      'acao', 'reagendada',
      'tentativa', v_proxima,
      'de', v_max,
      'agendada_para', v_quando
    );
  END IF;

  -- Estourou o máximo: aplica a ação alternativa configurada na regra.
  v_fallback := lower(coalesce(nullif(btrim(v_regra.fallback_action), ''), 'next_step'));

  IF v_fallback = 'pause' THEN
    UPDATE public.prospect_cadences
       SET status = 'paused',
           paused_at = now(),
           paused_reason = 'Máximo de ' || v_max || ' tentativas para o desfecho "' || p_outcome || '"',
           updated_at = now()
     WHERE id = v_prospect_cadence_id
       AND status = 'active';
  ELSIF v_fallback = 'finish' THEN
    PERFORM public.cadencia_parar_por_motivo(
      v_prospect_cadence_id,
      'Máximo de ' || v_max || ' tentativas para o desfecho "' || p_outcome || '"'
    );
  END IF;

  RETURN jsonb_build_object(
    'acao', 'limite_atingido',
    'tentativas', v_max,
    'fallback', v_fallback
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.cadencia_reagendar_tentativa(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cadencia_reagendar_tentativa(uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.cadencia_reagendar_tentativa(uuid, text) TO authenticated, service_role;

COMMENT ON FUNCTION public.cadencia_reagendar_tentativa(uuid, text) IS
  'Executa a regra de desfecho next_action=retry: cria a próxima tarefa do mesmo passo em now() + retry_delay_hours enquanto a tentativa couber em max_retries e, ao estourar, aplica fallback_action (pause, finish ou next_step). Exige ser o vendedor da inscrição ou papel admin/gestor.';

COMMIT;
