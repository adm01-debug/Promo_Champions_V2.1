CREATE OR REPLACE FUNCTION public.comercial_desconto_solicitar(p_quote_id uuid, p_percentual numeric, p_justificativa text DEFAULT NULL::text, p_custo_total numeric DEFAULT NULL::numeric, p_valor_original numeric DEFAULT NULL::numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_quote public.quotes;
  v_avaliacao jsonb;
  v_pendente public.approval_requests;
  v_request public.approval_requests;
  v_workflow uuid;
  v_valor numeric;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = p_quote_id;
  IF v_quote.id IS NULL THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado: %', p_quote_id USING ERRCODE = 'no_data_found';
  END IF;

  IF NOT (public.pode_aprovar_comercial()
          OR v_quote.created_by = public.get_current_salesperson_id()) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  v_avaliacao := public.comercial_desconto_avaliar(p_quote_id, p_percentual, p_custo_total, p_valor_original);

  IF (v_avaliacao ->> 'dentro_da_alcada')::boolean THEN
    RETURN jsonb_build_object('status', 'dentro_da_alcada') || v_avaliacao;
  END IF;

  SELECT * INTO v_pendente
  FROM public.approval_requests
  WHERE quote_id = p_quote_id AND status = 'pending'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_pendente.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'status', 'pendente',
      'request_id', v_pendente.id,
      'expires_at', v_pendente.expires_at
    ) || v_avaliacao;
  END IF;

  v_valor := (v_avaliacao ->> 'valor_original')::numeric;
  v_workflow := public.comercial_desconto_workflow_id();

  INSERT INTO public.approval_requests (
    workflow_id, requester_id, deal_id, deal_name,
    requested_value, original_value, discount_percentage, justification,
    status, expires_at,
    quote_id, percentual_pedido, alcada_percentual, alcada_origem,
    custo_total, margem_valor, margem_percentual, abaixo_de_2x_custo
  ) VALUES (
    v_workflow, v_uid, v_quote.sale_id, v_quote.title,
    (v_avaliacao ->> 'valor_liquido')::numeric,
    v_valor,
    p_percentual,
    p_justificativa,
    'pending',
    public.comercial_horas_uteis_somar(now(), 2),
    p_quote_id,
    p_percentual,
    (v_avaliacao ->> 'alcada_percentual')::numeric,
    v_avaliacao ->> 'alcada_origem',
    p_custo_total,
    (v_avaliacao ->> 'margem_valor')::numeric,
    (v_avaliacao ->> 'margem_percentual')::numeric,
    (v_avaliacao ->> 'abaixo_de_2x_custo')::boolean
  )
  RETURNING * INTO v_request;

  RETURN jsonb_build_object(
    'status', 'pendente',
    'request_id', v_request.id,
    'expires_at', v_request.expires_at
  ) || v_avaliacao;
END;
$function$
