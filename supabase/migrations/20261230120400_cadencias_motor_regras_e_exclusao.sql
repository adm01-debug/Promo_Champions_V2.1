-- types-drift: pre-migration (as colunas/funcoes abaixo nascem nesta migration; os types do banco vivo sao de antes)
-- Motor de cadencia ligado e exclusao fechada (reexame do coordenador, 8 bloqueios):
--   1. o gatilho do envio chama a versao que le quotes.cadencia_id;
--   2. a inscricao deixa TODO passo sem instante: quem agenda e o motor, com o
--      kit de horas uteis (horas, dias uteis, janela e antes do vencimento);
--   3. cadencia nao se exclui nem por GUC nem por policy de DELETE;
--   4. quem guarda trabalho da cadencia nao cai em cascata;
--   5. passos de cadencia seguem quem gere cadencia (coordenador incluido);
--   6. as regras de parada (respondeu/ganhou/perdeu/descadastrou) passam a valer.

BEGIN;

-- 1. O gatilho do envio apontava para private.auto_enroll_quote_cadence(); a
--    versao public (que le quotes.cadencia_id) ficava sem gatilho nenhum.
DROP TRIGGER IF EXISTS trg_auto_enroll_quote_cadence ON public.quotes;
CREATE TRIGGER trg_auto_enroll_quote_cadence
  AFTER INSERT OR UPDATE OF status ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.auto_enroll_quote_cadence();

-- 2. Inscricao: todo passo nasce com scheduled_at NULL. O motor planeja o
--    instante de cada um (antes, o passo em dias usava scheduled_date =
--    hoje + day_number - 1, contando sabado e feriado como dia util).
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
    AND (cs.prioridades IS NULL OR v_prioridade = ANY (cs.prioridades))
  ORDER BY cs.step_order;

  RETURN v_enrollment_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.enroll_quote_in_cadence(uuid, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.enroll_quote_in_cadence(uuid, uuid, text) TO authenticated, service_role;

-- 3. Cadencia nao se exclui. Sem porta dos fundos por GUC e sem DELETE.
CREATE OR REPLACE FUNCTION public.recusar_exclusao_cadencia()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  RAISE EXCEPTION 'cadencia_nao_se_exclui_arquive'
    USING HINT = 'Use public.arquivar_cadencia(id, motivo): a cadência sai de uso e o histórico é preservado.';
END;
$$;

DROP POLICY IF EXISTS "Admins and managers can delete cadences" ON public.cadences;
DROP POLICY IF EXISTS "Admins and managers can delete cadence_steps" ON public.cadence_steps;
DROP POLICY IF EXISTS "Users can delete own cadence_tasks" ON public.cadence_tasks;

REVOKE DELETE ON public.cadences FROM authenticated, anon;
REVOKE DELETE ON public.cadence_steps FROM authenticated, anon;
REVOKE DELETE ON public.prospect_cadences FROM authenticated, anon;
REVOKE DELETE ON public.cadence_tasks FROM authenticated, anon;

-- 4. O que guarda trabalho da cadencia nao cai em cascata.
ALTER TABLE public.cadence_steps DROP CONSTRAINT IF EXISTS cadence_steps_cadence_id_fkey;
ALTER TABLE public.cadence_steps
  ADD CONSTRAINT cadence_steps_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

ALTER TABLE public.cadence_tasks DROP CONSTRAINT IF EXISTS cadence_tasks_cadence_step_id_fkey;
ALTER TABLE public.cadence_tasks
  ADD CONSTRAINT cadence_tasks_cadence_step_id_fkey
  FOREIGN KEY (cadence_step_id) REFERENCES public.cadence_steps(id) ON DELETE RESTRICT;

ALTER TABLE public.cadence_tasks DROP CONSTRAINT IF EXISTS cadence_tasks_prospect_cadence_id_fkey;
ALTER TABLE public.cadence_tasks
  ADD CONSTRAINT cadence_tasks_prospect_cadence_id_fkey
  FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE RESTRICT;

ALTER TABLE public.cadence_ab_assignments DROP CONSTRAINT IF EXISTS cadence_ab_assignments_prospect_cadence_id_fkey;
ALTER TABLE public.cadence_ab_assignments
  ADD CONSTRAINT cadence_ab_assignments_prospect_cadence_id_fkey
  FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE RESTRICT;

ALTER TABLE public.prospect_cadences DROP CONSTRAINT IF EXISTS prospect_cadences_cadence_id_fkey;
ALTER TABLE public.prospect_cadences
  ADD CONSTRAINT prospect_cadences_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

-- 5. Passos: quem gere cadencia (admin, gestor e Coordenador Comercial).
DROP POLICY IF EXISTS "Admins and managers can insert cadence_steps" ON public.cadence_steps;
CREATE POLICY "Quem gere cadencias insere passos"
  ON public.cadence_steps FOR INSERT TO authenticated
  WITH CHECK (public.pode_gerir_cadencias(auth.uid()));

DROP POLICY IF EXISTS "Admins and managers can update cadence_steps" ON public.cadence_steps;
CREATE POLICY "Quem gere cadencias atualiza passos"
  ON public.cadence_steps FOR UPDATE TO authenticated
  USING (public.pode_gerir_cadencias(auth.uid()))
  WITH CHECK (public.pode_gerir_cadencias(auth.uid()));

-- 6. Regras de parada. O gatilho de resposta pausava sempre, mesmo com
--    stop_on_reply = false; ganhou/perdeu/descadastrou nunca eram lidos.
CREATE OR REPLACE FUNCTION public.auto_pause_cadence_on_response()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.direction = 'inbound' AND NEW.deal_id IS NOT NULL THEN
    UPDATE public.prospect_cadences pc
       SET status = 'paused',
           paused_reason = 'response_detected:' || COALESCE(NEW.channel, 'unknown'),
           paused_at = now(),
           updated_at = now()
     WHERE pc.sale_id = NEW.deal_id
       AND pc.status = 'active'
       AND EXISTS (
         SELECT 1 FROM public.cadences c
          WHERE c.id = pc.cadence_id AND c.stop_on_reply
       );

    UPDATE public.cadence_tasks
    SET status = 'skipped',
        notes = COALESCE(notes, '') || ' [auto-skipped: prospect respondeu via ' || COALESCE(NEW.channel, 'canal') || ']'
    WHERE status = 'pending'
      AND prospect_cadence_id IN (
        SELECT id FROM public.prospect_cadences
        WHERE sale_id = NEW.deal_id AND status = 'paused' AND paused_reason LIKE 'response_detected%'
      )
      AND COALESCE(scheduled_date, CURRENT_DATE) >= CURRENT_DATE;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cadencia_motivo_de_parada(_prospect_cadence_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_pc public.prospect_cadences%ROWTYPE;
  v_cad public.cadences%ROWTYPE;
  v_status text;
  v_deal text;
  v_email text;
BEGIN
  SELECT * INTO v_pc FROM public.prospect_cadences WHERE id = _prospect_cadence_id;
  IF NOT FOUND THEN
    RETURN 'inscricao_inexistente';
  END IF;
  IF v_pc.status <> 'active' THEN
    RETURN 'cadencia_' || v_pc.status;
  END IF;

  SELECT * INTO v_cad FROM public.cadences WHERE id = v_pc.cadence_id;

  IF v_pc.sale_id IS NOT NULL THEN
    -- A main trata como ganho status won/completed/closed ou deal_status completed.
    SELECT s.status::text, s.deal_status::text
      INTO v_status, v_deal
      FROM public.sales s WHERE s.id = v_pc.sale_id;
    IF v_cad.stop_on_won AND (v_status IN ('won', 'completed', 'closed') OR v_deal = 'completed') THEN
      RETURN 'ganhou';
    END IF;
    IF v_cad.stop_on_lost AND (v_status IN ('lost', 'cancelled') OR v_deal = 'lost') THEN
      RETURN 'perdeu';
    END IF;
  END IF;

  IF v_pc.quote_id IS NOT NULL THEN
    SELECT q.status::text INTO v_status FROM public.quotes q WHERE q.id = v_pc.quote_id;
    IF v_cad.stop_on_won AND v_status IN ('won', 'accepted', 'converted', 'approved') THEN
      RETURN 'ganhou';
    END IF;
    IF v_cad.stop_on_lost AND v_status IN ('rejected', 'expired') THEN
      RETURN 'perdeu';
    END IF;
  END IF;

  IF v_cad.stop_on_unsubscribe THEN
    SELECT c.email INTO v_email
      FROM public.quotes q
      JOIN public.clients c ON c.id = q.client_id
     WHERE q.id = v_pc.quote_id;

    IF v_email IS NULL AND v_pc.sale_id IS NOT NULL THEN
      SELECT c.email INTO v_email
        FROM public.sales s
        JOIN public.clients c ON c.id = s.client_id
       WHERE s.id = v_pc.sale_id;
    END IF;

    IF v_email IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.email_opt_outs eo WHERE lower(eo.email) = lower(v_email)
    ) THEN
      RETURN 'descadastrou';
    END IF;
  END IF;

  RETURN NULL;
END;
$$;

-- O claim só entrega toque COM instante marcado pelo motor.
-- Antes aceitava `scheduled_at IS NULL`, que agora é o estado "ainda sem agenda"
-- (todo passo nasce assim em `enroll_quote_in_cadence`): aceitar NULL enviava
-- na hora justamente o toque que a agenda tinha deixado de fora do prazo.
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
$function$;

REVOKE ALL ON FUNCTION public.claim_pending_cadence_tasks(date, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_pending_cadence_tasks(date, integer)
  TO service_role;

COMMENT ON FUNCTION public.claim_pending_cadence_tasks(date, integer) IS
  'Entrega no máximo p_limit toques pendentes com instante já marcado pelo motor (scheduled_at <= now()). '
  'Toque sem instante fica fora: quem marca o instante é a agenda do motor, respeitando janela, dias e vencimento.';

-- Encerramento por motivo de negócio (ganhou/perdeu/descadastrou/pediu para parar).
-- O motor chama esta função quando `cadencia_motivo_de_parada` devolve um motivo final,
-- para que a inscrição e os toques pendentes não fiquem vivos depois do desfecho.
CREATE OR REPLACE FUNCTION public.cadencia_parar_por_motivo(_prospect_cadence_id uuid, _motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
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
$$;

COMMENT ON FUNCTION public.cadencia_parar_por_motivo(uuid, text) IS
  'Encerra a inscrição com o motivo do desfecho (ganhou, perdeu, descadastrou, pediu_para_parar) e descarta os toques pendentes. '
  'Idempotente: só age em inscrição ativa.';

REVOKE ALL ON FUNCTION public.cadencia_parar_por_motivo(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cadencia_parar_por_motivo(uuid, text) TO authenticated, service_role;

COMMENT ON FUNCTION public.cadencia_motivo_de_parada(uuid) IS
  'Motivo para o motor não enviar o próximo toque de uma inscrição (status da cadência, ganhou, perdeu, descadastrou). '
  'NULL = pode enviar. A decisão de parar é do dono da cadência, campo a campo (stop_on_*).';

REVOKE ALL ON FUNCTION public.cadencia_motivo_de_parada(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cadencia_motivo_de_parada(uuid) TO authenticated, service_role;

COMMIT;