CREATE OR REPLACE FUNCTION public.approval_request_criar(p_workflow_id uuid, p_requested_value numeric, p_deal_id uuid DEFAULT NULL::uuid, p_deal_name text DEFAULT NULL::text, p_original_value numeric DEFAULT NULL::numeric, p_discount_percentage numeric DEFAULT NULL::numeric, p_justification text DEFAULT NULL::text)
 RETURNS approval_requests
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_workflow public.approval_workflows;
  v_request public.approval_requests;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_workflow FROM public.approval_workflows WHERE id = p_workflow_id;
  IF v_workflow.id IS NULL THEN
    RAISE EXCEPTION 'workflow_nao_encontrado: %', p_workflow_id USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT v_workflow.is_active THEN
    RAISE EXCEPTION 'workflow_inativo: %', p_workflow_id USING ERRCODE = '42501';
  END IF;

  IF p_requested_value IS NULL THEN
    RAISE EXCEPTION 'valor_solicitado_obrigatorio' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.approval_requests (
    workflow_id, requester_id, deal_id, deal_name,
    requested_value, original_value, discount_percentage, justification,
    status, expires_at
  ) VALUES (
    p_workflow_id, v_uid, p_deal_id, p_deal_name,
    p_requested_value, p_original_value, p_discount_percentage, p_justification,
    'pending', now() + interval '7 days'
  )
  RETURNING * INTO v_request;

  RETURN v_request;
END;
$function$
