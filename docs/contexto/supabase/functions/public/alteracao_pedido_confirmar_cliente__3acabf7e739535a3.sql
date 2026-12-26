CREATE OR REPLACE FUNCTION public.alteracao_pedido_confirmar_cliente(p_id uuid, p_prova_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid    uuid := auth.uid();
  v_a      public.alteracao_pedido%ROWTYPE;
  v_pedido public.orders%ROWTYPE;
  v_prova  public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_a FROM public.alteracao_pedido WHERE id = p_id FOR UPDATE;
  SELECT * INTO v_pedido FROM public.orders WHERE id = v_a.order_id FOR UPDATE;
  IF v_pedido.id IS NULL
     OR NOT (public.pode_aprovar_comercial()
             OR (v_pedido.salesperson_id IS NOT NULL
                 AND v_pedido.salesperson_id = public.get_current_salesperson_id())) THEN
    RAISE EXCEPTION '[ALTERACAO_NAO_ENCONTRADA] Alteracao nao encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF v_a.status <> 'aguardando_cliente' THEN
    RAISE EXCEPTION '[FALTA_APROVACAO_INTERNA] A alteracao nao esta aguardando a aprovacao do cliente.'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_prova FROM public.quote_client_approval_evidence WHERE id = p_prova_id;
  IF v_prova.id IS NULL OR v_prova.quote_id IS DISTINCT FROM v_pedido.quote_id THEN
    RAISE EXCEPTION '[PROVA_INVALIDA] O e-mail informado nao e deste pedido.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_prova.created_at < v_a.aprovada_em
     OR (v_prova.received_at IS NOT NULL AND v_prova.received_at < v_a.solicitado_em) THEN
    RAISE EXCEPTION '[PROVA_ANTIGA] O cliente precisa aprovar a alteracao: anexe o e-mail novo dele.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_prova.is_free_email AND v_prova.override_by IS NULL THEN
    RAISE EXCEPTION '[EMAIL_GRATUITO] E-mail gratuito nao formaliza; o coordenador precisa liberar com justificativa.'
      USING ERRCODE = 'check_violation';
  END IF;

  -- O que foi aprovado tem de ser exatamente o que esta no pedido agora.
  IF v_pedido.status NOT IN ('confirmed', 'preparing')
     OR v_pedido.total IS DISTINCT FROM v_a.valor_anterior
     OR EXISTS (
       SELECT 1 FROM jsonb_array_elements(v_a.itens) x
         LEFT JOIN public.order_items i ON i.id::text = x->>'item_id' AND i.order_id = v_a.order_id
        WHERE i.id IS NULL
           OR i.quantity IS DISTINCT FROM (x->'de'->>'quantidade')::int
           OR i.unit_price IS DISTINCT FROM (x->'de'->>'preco')::numeric) THEN
    RAISE EXCEPTION '[PEDIDO_MUDOU] O pedido mudou ou ja foi despachado desde o pedido de alteracao. Cancele e refaca.'
      USING ERRCODE = 'check_violation';
  END IF;

  PERFORM set_config('champions.alteracao_pedido', v_a.order_id::text, true);
  UPDATE public.order_items i
     SET quantity = (x->'para'->>'quantidade')::int,
         unit_price = (x->'para'->>'preco')::numeric,
         total_price = CASE WHEN i.total_price IS NULL THEN NULL
                            ELSE (x->'para'->>'quantidade')::int * (x->'para'->>'preco')::numeric END
    FROM jsonb_array_elements(v_a.itens) x
   WHERE i.id::text = x->>'item_id' AND i.order_id = v_a.order_id;
  UPDATE public.orders
     SET total = v_a.valor_novo,
         subtotal = subtotal + (v_a.valor_novo - v_a.valor_anterior),
         prazo_prometido = COALESCE(v_a.prazo_novo, prazo_prometido),
         notes = CASE WHEN v_a.outras_mudancas IS NULL THEN notes
                      ELSE concat_ws(E'\n\n', NULLIF(btrim(COALESCE(notes, '')), ''),
                             'Alteracao aprovada em ' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY')
                             || ': ' || v_a.outras_mudancas) END,
         updated_at = now()
   WHERE id = v_a.order_id;
  PERFORM set_config('champions.alteracao_pedido', '', true);

  UPDATE public.alteracao_pedido
     SET status = 'aplicada', prova_cliente_id = p_prova_id, encerrada_por = v_uid, encerrada_em = now()
   WHERE id = p_id;
  INSERT INTO public.order_status_events (order_id, status, description)
  VALUES (v_a.order_id, v_pedido.status, 'Pedido alterado com 4 aprovacoes internas e aprovacao do cliente: ' || v_a.motivo);

  -- Quem aprovou precisa saber que agora vale (compra, arte e cobranca dependem disso).
  PERFORM private.alteracao_pedido_avisar(
    ARRAY(SELECT d.aprovador FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = p_id),
    v_a.order_id, 'Cliente aprovou: a alteracao do pedido ja vale', v_a.motivo);
END;
$function$
