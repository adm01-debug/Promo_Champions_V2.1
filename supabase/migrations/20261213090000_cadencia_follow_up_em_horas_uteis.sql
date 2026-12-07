-- RB-043 (plano de replicação do Bitrix): follow-up de orçamento em horas úteis.
--
-- CAUSA
--
-- A regra do dono (plano-D3, RN-05, regra 8 do anexo de tarefas) é: depois do
-- envio, retorno em 4 h, 24 h e 48 h conforme a prioridade; aviso no 5º dia;
-- no 7º dia (validade da proposta) a cadência para e o vendedor avalia a perda.
-- O motor de cadência só conhece dia inteiro: o passo é `day_number INTEGER`
-- (20251213122333_…sql:15) e a semente de orçamento é 1/3/7/14/21 com
-- "Avaliar perda" no dia 21 (20260420123930_…sql:129-133). 4 h não cabe e a
-- cadência passa 14 dias da validade.
--
-- Defeito achado no caminho (mesma função que esta migration reescreve):
-- enroll_quote_in_cadence insere as tarefas e o gatilho trg_generate_cadence_tasks
-- (AFTER INSERT em prospect_cadences) insere de novo — cada orçamento matriculado
-- ganha cada passo duas vezes (schema.sql: generate_cadence_tasks e
-- enroll_quote_in_cadence). O gatilho passa a ignorar matrícula de orçamento,
-- que gera as próprias tarefas (e agora filtra por prioridade).
--
-- O QUE MUDA
--
-- 1. cadence_steps ganha:
--    offset_hours     — prazo do passo em HORAS ÚTEIS contadas da matrícula.
--                       NULL = passo em dia (day_number), como sempre foi.
--    prioridades      — prioridades em que o passo existe (NULL = todas).
--    encerra_cadencia — passo que, ao vencer, para a cadência: as outras
--                       tarefas pendentes viram "skipped"; ele fica para o
--                       vendedor ("Avaliar perda").
-- 2. cadence_tasks.scheduled_at — instante exato do passo em horas úteis.
--    Quem calcula é a edge process-cadence-tasks (a cada 5 min), pelo
--    calendário do DP V3 (RB-005/DEC-02, edge calendario-api) quando os
--    segredos CALENDARIO_DP_* existirem; sem eles, expediente padrão seg–sex
--    08–18 America/Sao_Paulo, sem feriado (nenhum feriado é inventado aqui).
--    O SQL não calcula horas úteis: uma conta só, no adaptador da edge.
-- 3. quotes.prioridade e prospect_cadences.prioridade (alta|media|baixa;
--    sem prioridade = media, como no BizProc 4852). A prioridade do pedido
--    nasce na fila do Gifts (RB-035); aqui o campo só existe para recebê-la.
-- 4. enroll_quote_in_cadence(_quote_id, _cadence_id, _prioridade DEFAULT NULL):
--    gera só os passos da prioridade; passo em horas nasce sem scheduled_at
--    (aguardando agenda). Ganha checagem de autorização: do navegador, só
--    admin/gestor ou o dono do orçamento (mesma regra da policy de UPDATE de
--    quotes). A versão de 2 argumentos sai (DROP) porque a de 3 com DEFAULT
--    atende os mesmos chamadores e as duas juntas seriam ambíguas.
-- 5. claim_pending_cadence_tasks: passo em horas só é reivindicado com
--    scheduled_at <= now(); passo em dia segue por scheduled_date.
-- 6. encerrar_cadencias_no_prazo(): para a cadência cujo passo de
--    encerramento venceu (RN-05). Só service_role (a edge chama).
-- 7. Semente "Follow-up de Orçamento — 4/24/48 h úteis": Alta +4/+24/+48 h,
--    Média +24/+48 h, Baixa +48 h; aviso no 5º dia; para no 7º e "Avaliar
--    perda". A semente antiga (1/3/7/14/21) é desativada, não apagada: as
--    matrículas em andamento seguem nela até acabar.
--
-- Nenhum dado é apagado. Nenhuma tabela nova (RLS das 4 tabelas segue igual).

-- ── 1–3. Colunas ────────────────────────────────────────────────────────────
ALTER TABLE public.cadence_steps
  ADD COLUMN IF NOT EXISTS offset_hours numeric(7,2),
  ADD COLUMN IF NOT EXISTS prioridades text[],
  ADD COLUMN IF NOT EXISTS encerra_cadencia boolean NOT NULL DEFAULT false;

ALTER TABLE public.cadence_steps
  DROP CONSTRAINT IF EXISTS cadence_steps_offset_hours_check;
ALTER TABLE public.cadence_steps
  ADD CONSTRAINT cadence_steps_offset_hours_check
  CHECK (offset_hours IS NULL OR (offset_hours > 0 AND offset_hours <= 2000));

ALTER TABLE public.cadence_steps
  DROP CONSTRAINT IF EXISTS cadence_steps_prioridades_check;
ALTER TABLE public.cadence_steps
  ADD CONSTRAINT cadence_steps_prioridades_check
  CHECK (prioridades IS NULL OR prioridades <@ ARRAY['alta', 'media', 'baixa']::text[]);

COMMENT ON COLUMN public.cadence_steps.offset_hours IS
  'RB-043: prazo do passo em horas úteis desde a matrícula (calendário do DP V3; padrão seg–sex 08–18 America/Sao_Paulo). NULL = passo em dia (day_number).';
COMMENT ON COLUMN public.cadence_steps.prioridades IS
  'RB-043: prioridades do orçamento em que o passo existe (alta, media, baixa). NULL = todas.';
COMMENT ON COLUMN public.cadence_steps.encerra_cadencia IS
  'RB-043/RN-05: ao vencer, as demais tarefas pendentes viram skipped (a cadência para); este passo fica para o vendedor.';

ALTER TABLE public.cadence_tasks
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz;
COMMENT ON COLUMN public.cadence_tasks.scheduled_at IS
  'RB-043: instante do passo em horas úteis, gravado pela edge process-cadence-tasks. NULL em passo em horas = aguardando agenda.';

CREATE INDEX IF NOT EXISTS idx_cadence_tasks_pendentes_sem_agenda
  ON public.cadence_tasks (prospect_cadence_id)
  WHERE status = 'pending' AND scheduled_at IS NULL;

ALTER TABLE public.prospect_cadences
  ADD COLUMN IF NOT EXISTS prioridade text;
ALTER TABLE public.prospect_cadences
  DROP CONSTRAINT IF EXISTS prospect_cadences_prioridade_check;
ALTER TABLE public.prospect_cadences
  ADD CONSTRAINT prospect_cadences_prioridade_check
  CHECK (prioridade IS NULL OR prioridade IN ('alta', 'media', 'baixa'));

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS prioridade text;
ALTER TABLE public.quotes
  DROP CONSTRAINT IF EXISTS quotes_prioridade_check;
ALTER TABLE public.quotes
  ADD CONSTRAINT quotes_prioridade_check
  CHECK (prioridade IS NULL OR prioridade IN ('alta', 'media', 'baixa'));
COMMENT ON COLUMN public.quotes.prioridade IS
  'RB-043/RB-035: prioridade do pedido de orçamento (alta, media, baixa). NULL = media.';

-- ── Gatilho genérico: matrícula de orçamento gera as próprias tarefas ───────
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

-- ── 4. Matrícula de orçamento com prioridade e autorização ──────────────────
DROP FUNCTION IF EXISTS public.enroll_quote_in_cadence(uuid, uuid);

CREATE OR REPLACE FUNCTION public.enroll_quote_in_cadence(
  _quote_id uuid,
  _cadence_id uuid,
  _prioridade text DEFAULT NULL
)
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
$function$;

REVOKE ALL ON FUNCTION public.enroll_quote_in_cadence(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enroll_quote_in_cadence(uuid, uuid, text) TO authenticated, service_role;

-- Gatilho do envio: prefere a cadência em horas úteis (a da regra do dono)
-- quando houver mais de uma cadência de orçamento ativa.
CREATE OR REPLACE FUNCTION private.auto_enroll_quote_cadence()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_cadence_id uuid;
  v_existing uuid;
BEGIN
  IF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'sent')
     OR (TG_OP = 'INSERT' AND NEW.status = 'sent') THEN

    SELECT id INTO v_existing FROM public.prospect_cadences
    WHERE quote_id = NEW.id AND status IN ('active','paused') LIMIT 1;

    IF v_existing IS NOT NULL THEN RETURN NEW; END IF;

    SELECT c.id INTO v_cadence_id FROM public.cadences c
    WHERE c.cadence_type = 'quote_followup' AND c.is_active = true
    ORDER BY EXISTS (
               SELECT 1 FROM public.cadence_steps cs
               WHERE cs.cadence_id = c.id AND cs.offset_hours IS NOT NULL
             ) DESC,
             c.created_at ASC
    LIMIT 1;

    IF v_cadence_id IS NOT NULL THEN
      PERFORM public.enroll_quote_in_cadence(NEW.id, v_cadence_id);
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- ── 5. Claim: passo em horas só sai com o instante vencido ──────────────────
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
$function$;

REVOKE ALL ON FUNCTION public.claim_pending_cadence_tasks(date, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_pending_cadence_tasks(date, integer)
  TO service_role;

-- ── 6. Para a cadência no prazo (RN-05) ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.encerrar_cadencias_no_prazo(p_agora timestamptz DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_puladas integer;
BEGIN
  -- Só a edge process-cadence-tasks (service_role) chama: os grants abaixo
  -- tiram anon/authenticated. Idempotente: na segunda rodada não sobra
  -- tarefa pendente além do passo de encerramento.
  WITH vencidas AS (
    SELECT ct.prospect_cadence_id, ct.id AS tarefa_final
    FROM public.cadence_tasks ct
    JOIN public.cadence_steps cs ON cs.id = ct.cadence_step_id
    JOIN public.prospect_cadences pc ON pc.id = ct.prospect_cadence_id
    WHERE cs.encerra_cadencia
      AND pc.status = 'active'
      AND ct.status = 'pending'
      AND COALESCE(
            ct.scheduled_at <= p_agora,
            ct.scheduled_date <= (p_agora AT TIME ZONE 'America/Sao_Paulo')::date
          )
  ),
  puladas AS (
    UPDATE public.cadence_tasks t
    SET status = 'skipped',
        notes = concat_ws(' ', t.notes, '[cadência encerrada: validade de 7 dias da proposta (RN-05)]'),
        updated_at = now()
    FROM vencidas v
    WHERE t.prospect_cadence_id = v.prospect_cadence_id
      AND t.status = 'pending'
      AND t.id <> v.tarefa_final
      AND NOT EXISTS (SELECT 1 FROM vencidas v2 WHERE v2.tarefa_final = t.id)
    RETURNING t.id
  )
  SELECT count(*)::integer INTO v_puladas FROM puladas;

  RETURN v_puladas;
END;
$function$;

REVOKE ALL ON FUNCTION public.encerrar_cadencias_no_prazo(timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.encerrar_cadencias_no_prazo(timestamptz)
  TO service_role;

-- ── 7. Semente da regra do dono ─────────────────────────────────────────────
DO $$
DECLARE
  v_cadence_id uuid;
BEGIN
  SELECT id INTO v_cadence_id FROM public.cadences
  WHERE cadence_type = 'quote_followup'
    AND name = 'Follow-up de Orçamento — 4/24/48 h úteis'
  LIMIT 1;

  IF v_cadence_id IS NULL THEN
    INSERT INTO public.cadences (name, description, cadence_type, is_active)
    VALUES (
      'Follow-up de Orçamento — 4/24/48 h úteis',
      'Regra do dono (plano-D3, RN-05): retorno em 4, 24 e 48 horas úteis conforme a prioridade (Alta 4/24/48 h, Média 24/48 h, Baixa 48 h), aviso no 5º dia, para no 7º dia (validade da proposta) e avaliar perda.',
      'quote_followup',
      true
    )
    RETURNING id INTO v_cadence_id;

    INSERT INTO public.cadence_steps
      (cadence_id, day_number, offset_hours, prioridades, encerra_cadencia, action_type, title, description, step_order)
    VALUES
      (v_cadence_id, 1, 4,    ARRAY['alta'],          false, 'whatsapp',
        'Retorno em 4 h úteis', 'Confirmar que o cliente recebeu a proposta e tirar dúvidas (prioridade Alta).', 1),
      (v_cadence_id, 3, 24,   ARRAY['alta', 'media'], false, 'call',
        'Retorno em 24 h úteis', 'Ligar para colher a primeira impressão sobre a proposta.', 2),
      (v_cadence_id, 5, 48,   NULL,                   false, 'email',
        'Retorno em 48 h úteis', 'Reforçar o valor da proposta e perguntar o que falta para fechar.', 3),
      (v_cadence_id, 5, NULL, NULL,                   false, 'other',
        'Aviso: a proposta vence em breve (5º dia)', 'A proposta vale 7 dias (RN-05): avisar o cliente do vencimento e confirmar o interesse.', 4),
      (v_cadence_id, 7, NULL, NULL,                   true,  'other',
        'Avaliar perda (7º dia)', 'Validade de 7 dias encerrada (RN-05): a cadência parou. Registrar a perda com o motivo ou reemitir o orçamento com preço recalculado.', 5);
  END IF;

  -- Semente antiga (1/3/7/14/21, "Avaliar perda" no dia 21): sai das novas
  -- matrículas; as que estão em andamento seguem até o fim.
  UPDATE public.cadences c
  SET is_active = false, updated_at = now()
  WHERE c.cadence_type = 'quote_followup'
    AND c.name = 'Follow-up de Orçamento'
    AND c.is_active
    AND EXISTS (
      SELECT 1 FROM public.cadence_steps cs
      WHERE cs.cadence_id = c.id AND cs.day_number = 21 AND cs.title = 'Avaliar perda'
    );
END $$;
