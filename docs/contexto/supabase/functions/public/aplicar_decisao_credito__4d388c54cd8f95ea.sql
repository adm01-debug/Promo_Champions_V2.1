CREATE OR REPLACE FUNCTION public.aplicar_decisao_credito(p_order_id uuid, p_decisao text, p_limite numeric DEFAULT NULL::numeric, p_parcelas integer DEFAULT NULL::integer, p_parecer text DEFAULT NULL::text, p_sinal_percentual numeric DEFAULT NULL::numeric, p_sinal_valor numeric DEFAULT NULL::numeric, p_modo_fiscal text DEFAULT NULL::text, p_modo_fiscal_versao integer DEFAULT NULL::integer, p_motivo_recusa text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_order public.orders%ROWTYPE;
  v_email text;
  v_cliente text;
  v_itens integer := 0;
  -- Valor que o Champions nao conhece fica guardado como veio, para o Financeiro conferir. O credito segue.
  v_modo text := CASE WHEN private.modo_fiscal_nome(p_modo_fiscal) IS NOT NULL THEN p_modo_fiscal END;
  v_conferir text := CASE WHEN private.modo_fiscal_nome(p_modo_fiscal) IS NULL THEN left(NULLIF(btrim(p_modo_fiscal), ''), 100) END;
BEGIN
  IF p_decisao NOT IN ('aprovado', 'reprovado') THEN
    RAISE EXCEPTION 'decisao_invalida';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('status', 'pedido_nao_encontrado');
  END IF;

  IF v_order.credit_status <> 'aguardando_credito' THEN
    -- A mesma decisao chega pela porta e pelo barramento: a segunda completa o que a primeira nao trouxe.
    IF v_order.credit_status = 'aprovado' AND p_decisao = 'aprovado' THEN
      UPDATE public.orders
         SET sinal_percentual = COALESCE(sinal_percentual, p_sinal_percentual),
             sinal_valor = COALESCE(sinal_valor, p_sinal_valor),
             modo_fiscal = COALESCE(modo_fiscal, v_modo),
             modo_fiscal_versao = COALESCE(modo_fiscal_versao, CASE WHEN v_modo IS NOT NULL THEN COALESCE(p_modo_fiscal_versao, 1) END),
             modo_fiscal_em = COALESCE(modo_fiscal_em, CASE WHEN v_modo IS NOT NULL THEN now() END),
             modo_fiscal_a_conferir = CASE WHEN v_modo IS NULL THEN modo_fiscal_a_conferir END
       WHERE id = p_order_id
         AND ((sinal_percentual IS NULL AND p_sinal_percentual IS NOT NULL) OR (sinal_valor IS NULL AND p_sinal_valor IS NOT NULL)
              OR (modo_fiscal IS NULL AND v_modo IS NOT NULL));
    ELSIF v_order.credit_status = 'reprovado' AND p_decisao = 'reprovado' AND p_motivo_recusa IS NOT NULL THEN
      UPDATE public.orders SET credit_refusal_reason = p_motivo_recusa WHERE id = p_order_id AND credit_refusal_reason IS NULL;
    END IF;
    RETURN jsonb_build_object('status', 'ja_decidido', 'credit_status', v_order.credit_status);
  END IF;

  UPDATE public.orders
     SET credit_status = p_decisao,
         credit_limit_approved = p_limite,
         credit_max_installments = p_parcelas,
         credit_notes = left(p_parecer, 2000),
         credit_decided_at = now(),
         sinal_percentual = CASE WHEN p_decisao = 'aprovado' THEN p_sinal_percentual END,
         sinal_valor = CASE WHEN p_decisao = 'aprovado' THEN p_sinal_valor END,
         modo_fiscal = CASE WHEN p_decisao = 'aprovado' THEN v_modo END,
         modo_fiscal_versao = CASE WHEN p_decisao = 'aprovado' AND v_modo IS NOT NULL THEN COALESCE(p_modo_fiscal_versao, 1) END,
         modo_fiscal_em = CASE WHEN p_decisao = 'aprovado' AND v_modo IS NOT NULL THEN now() END,
         modo_fiscal_a_conferir = CASE WHEN p_decisao = 'aprovado' THEN v_conferir END,
         credit_refusal_reason = CASE WHEN p_decisao = 'reprovado' THEN p_motivo_recusa END,
         updated_at = now()
   WHERE id = p_order_id;

  INSERT INTO public.order_status_events (order_id, status, description)
  VALUES (
    p_order_id,
    'credito_' || p_decisao,
    CASE
      WHEN p_decisao = 'aprovado' THEN
        'Credito aprovado pelo Financeiro'
        || COALESCE(' - limite R$ ' || to_char(p_limite, 'FM999G999G990D00'), '')
        || COALESCE(' - ate ' || p_parcelas || 'x', '')
        || COALESCE(' - sinal de ' || trim_scale(p_sinal_percentual) || '%', '')
        || COALESCE(' - ' || private.modo_fiscal_nome(v_modo), '')
      ELSE 'Credito reprovado pelo Financeiro' || COALESCE(': ' || left(p_parecer, 300), '')
    END
  );

  IF p_decisao = 'aprovado' AND v_conferir IS NOT NULL THEN
    PERFORM private.modo_fiscal_pedir_conferencia(p_order_id, v_conferir);
  END IF;

  IF p_decisao = 'aprovado' THEN
    SELECT s.email INTO v_email FROM public.salespeople s WHERE s.id = v_order.salesperson_id;
    v_cliente := NULLIF(btrim(COALESCE(v_order.metadata ->> 'client_name', '')), '');

    INSERT INTO public.supply_outbox (order_id, order_item_id, event, payload)
    SELECT
      v_order.id,
      i.id,
      'pedido.criado',
      jsonb_build_object(
        'os_id', i.id,
        'champions_pedido_id', v_order.id,
        'champions_item_id', i.id,
        'os_number', v_order.order_number,
        'produto', i.product_name,
        'quantidade', GREATEST(COALESCE(i.quantity, 1), 1),
        'empresa', v_cliente,
        'observacoes', 'Pedido ' || v_order.order_number || ' aprovado no Promo Champions.',
        'source', 'promo_champions',
        'solicitante_email', v_email
      )
    FROM public.order_items i
    WHERE i.order_id = v_order.id
    ON CONFLICT (order_item_id, event) DO NOTHING;

    GET DIAGNOSTICS v_itens = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object('status', 'aplicado', 'credit_status', p_decisao, 'itens_supply', v_itens,
                            'modo_fiscal_a_conferir', p_decisao = 'aprovado' AND v_conferir IS NOT NULL);
END;
$function$
