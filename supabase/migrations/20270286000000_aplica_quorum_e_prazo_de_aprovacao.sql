-- Etapa 046 (A-135): as regras de aprovação configuradas em approval_workflows
-- (número de aprovadores, limite por valor, prazo) são guardadas mas nunca lidas no
-- caminho de aprovação: um único clique aprova qualquer valor e solicitação vencida
-- fica pendente para sempre. Esta migration move a decisão para o banco:
--   1. decide_approval_request(): SECURITY DEFINER que registra a decisão individual
--      em approval_decisions e só muda approval_requests.status quando o número de
--      aprovações já registradas atinge required_approvers do workflow. Vale para
--      qualquer caminho (tela, integração, script), não só a UI.
--   2. expire_pending_approval_requests(): cron que marca como 'expired' solicitação
--      pendente cujo expires_at já passou, para não ficar pendente para sempre.
--
-- Não toca em approval_workflows nem em approval_requests (colunas já existem desde
-- 20260416180351). Não altera o significado de 'rejected': uma rejeição encerra a
-- solicitação de imediato (mesma semântica que o fluxo anterior já tinha).

-- ---------------------------------------------------------------------------
-- 1. Unicidade: um aprovador não pode contar duas vezes para o mesmo quórum.
-- ---------------------------------------------------------------------------
-- Idempotente: a constraint ja existe em producao (entregue por outro caminho
-- antes desta migration chegar na main). Cria so quando falta.
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.approval_decisions'::regclass
      AND conname  = 'approval_decisions_request_approver_unique'
  ) THEN
    ALTER TABLE public.approval_decisions
      ADD CONSTRAINT approval_decisions_request_approver_unique UNIQUE (request_id, approver_id);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 2. RPC de decisão: lê required_approvers do workflow antes de resolver o estado.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.decide_approval_request(
  p_request_id uuid,
  p_decision text,
  p_comments text DEFAULT NULL
)
RETURNS public.approval_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request public.approval_requests;
  v_workflow public.approval_workflows;
  v_approved_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'invalid_decision: %', p_decision;
  END IF;

  SELECT * INTO v_request
  FROM public.approval_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_request.id IS NULL THEN
    RAISE EXCEPTION 'request_not_found';
  END IF;

  -- Prazo vencido: fecha a solicitação como expirada em vez de aceitar a decisão.
  -- Não usa RAISE EXCEPTION aqui: abortaria a transação da própria chamada e
  -- desfaria este UPDATE junto. O chamador identifica a recusa pelo status
  -- 'expired' no retorno, não por erro.
  IF v_request.status = 'pending'
     AND v_request.expires_at IS NOT NULL
     AND v_request.expires_at < now() THEN
    UPDATE public.approval_requests
    SET status = 'expired', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
    RETURN v_request;
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'request_not_pending: %', v_request.status;
  END IF;

  SELECT * INTO v_workflow
  FROM public.approval_workflows
  WHERE id = v_request.workflow_id;

  IF v_workflow.id IS NULL THEN
    RAISE EXCEPTION 'workflow_not_found';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.approval_decisions
    WHERE request_id = p_request_id AND approver_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'already_decided';
  END IF;

  INSERT INTO public.approval_decisions (request_id, approver_id, decision, comments, level)
  VALUES (p_request_id, auth.uid(), p_decision, p_comments, v_request.current_level);

  IF p_decision = 'rejected' THEN
    UPDATE public.approval_requests
    SET status = 'rejected', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
    RETURN v_request;
  END IF;

  -- decision = 'approved': só libera quando o quórum configurado for atingido.
  SELECT count(*) INTO v_approved_count
  FROM public.approval_decisions
  WHERE request_id = p_request_id
    AND decision = 'approved'
    AND level = v_request.current_level;

  IF v_approved_count >= v_workflow.required_approvers THEN
    UPDATE public.approval_requests
    SET status = 'approved', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
  END IF;
  -- quórum não atingido: status permanece 'pending', aguardando mais aprovadores.

  RETURN v_request;
END;
$$;

REVOKE ALL ON FUNCTION public.decide_approval_request(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_approval_request(uuid, text, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Cron de prazo: solicitação pendente vencida não fica esperando para sempre
--    (só roda se ninguém mais tentar decidir — o passo 2 já cobre a tentativa).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.expire_pending_approval_requests()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.approval_requests
  SET status = 'expired', resolved_at = now()
  WHERE status = 'pending'
    AND expires_at IS NOT NULL
    AND expires_at < now();
$$;

REVOKE ALL ON FUNCTION public.expire_pending_approval_requests() FROM PUBLIC, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  PERFORM cron.unschedule('expire-pending-approval-requests');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'expire-pending-approval-requests',
  '*/15 * * * *',
  $$SELECT public.expire_pending_approval_requests();$$
);
