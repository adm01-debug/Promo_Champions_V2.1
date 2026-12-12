CREATE OR REPLACE FUNCTION public.decide_approval_request(p_request_id uuid, p_decision text, p_comments text DEFAULT NULL::text)
 RETURNS approval_requests
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
