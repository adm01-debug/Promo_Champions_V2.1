CREATE OR REPLACE FUNCTION public.comercial_desconto_decidir(p_request_id uuid, p_decisao text, p_comentario text DEFAULT NULL::text, p_margem_exibida numeric DEFAULT NULL::numeric, p_percentual_concedido numeric DEFAULT NULL::numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_req public.approval_requests;
  v_resolved public.approval_requests;
  v_concedido numeric;
  v_valor numeric;
  v_desconto numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_req FROM public.approval_requests WHERE id = p_request_id;
  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'request_not_found';
  END IF;

  IF v_req.quote_id IS NULL THEN
    RAISE EXCEPTION 'request_sem_orcamento: %', p_request_id USING ERRCODE = 'check_violation';
  END IF;

  -- Quorum, prazo vencido e dupla decisao do mesmo aprovador ficam na funcao
  -- existente: a alcada nao reimplementa a fila.
  v_resolved := public.decide_approval_request(p_request_id, p_decisao, p_comentario);

  IF v_resolved.status = 'approved' THEN
    v_concedido := LEAST(GREATEST(COALESCE(p_percentual_concedido, v_req.percentual_pedido), 0), 100);
  ELSE
    v_concedido := NULL;
  END IF;

  -- Grava o concedido ANTES de tocar no orcamento: a trava le esse valor para
  -- saber que existe aprovacao para o percentual.
  UPDATE public.approval_requests
  SET percentual_concedido = v_concedido,
      margem_valor = COALESCE(p_margem_exibida, margem_valor),
      resolved_at = COALESCE(resolved_at, now())
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  IF v_req.status = 'approved' THEN
    v_valor := COALESCE(v_req.original_value, public.comercial_orcamento_valor(v_req.quote_id));
    v_desconto := ROUND(v_valor * v_concedido / 100.0, 2);

    UPDATE public.quotes
    SET discount_percent = v_concedido,
        discount_amount = v_desconto,
        updated_at = now()
    WHERE id = v_req.quote_id;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes, metadata)
  VALUES (
    auth.uid(),
    'desconto_' || v_req.status,
    'quotes',
    v_req.quote_id::text,
    jsonb_build_object(
      'alcada_percentual', v_req.alcada_percentual,
      'alcada_origem', v_req.alcada_origem,
      'percentual_pedido', v_req.percentual_pedido,
      'percentual_concedido', v_concedido,
      'margem_exibida', COALESCE(p_margem_exibida, v_req.margem_valor),
      'abaixo_de_2x_custo', v_req.abaixo_de_2x_custo
    ),
    jsonb_build_object(
      'approval_request_id', v_req.id,
      'comentario', p_comentario,
      'decidido_em', now()
    )
  );

  RETURN jsonb_build_object(
    'request_id', v_req.id,
    'status', v_req.status,
    'quote_id', v_req.quote_id,
    'percentual_concedido', v_concedido,
    'margem_exibida', COALESCE(p_margem_exibida, v_req.margem_valor),
    'abaixo_de_2x_custo', v_req.abaixo_de_2x_custo
  );
END;
$function$
