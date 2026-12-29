CREATE OR REPLACE FUNCTION private.pedido_cancelamento_efetivar(p_id uuid, p_por uuid, p_observacao text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c      private.pedido_cancelamento%ROWTYPE;
  o      public.orders%ROWTYPE;
  v_dest text;
  v_fase text;
  v_dp   text;
  i      record;
BEGIN
  SELECT * INTO c FROM private.pedido_cancelamento WHERE id = p_id;
  SELECT * INTO o FROM public.orders WHERE id = c.order_id;
  v_dest := CASE WHEN c.material_comprado = 'nao' OR (c.direto AND c.material_comprado <> 'sim') THEN 'devolver' ELSE 'credito_cliente' END;
  v_fase := CASE WHEN o.etapa IS NULL THEN 'arte'
                 WHEN o.etapa IN ('arte_fechada', 'compra_emitida') THEN 'compra'
                 WHEN o.etapa = 'material_aprovado' THEN 'gravacao'
                 ELSE 'expedicao' END;
  UPDATE private.pedido_cancelamento
     SET status = 'aprovado', decidido_por = p_por, decidido_em = now(), observacao = p_observacao, destino_do_sinal = v_dest, fase = v_fase
   WHERE id = p_id;

  -- A mesma permissao da alteracao aprovada: private.tg_orders_guarda_formalizado a reconhece.
  PERFORM set_config('champions.alteracao_pedido', o.id::text, true);
  UPDATE public.orders SET status = 'cancelled', cancellation_reason = c.motivo WHERE id = o.id;
  PERFORM set_config('champions.alteracao_pedido', '', true);
  UPDATE public.sales s SET status = 'cancelled', loss_reason = COALESCE(NULLIF(btrim(s.loss_reason), ''), 'Desistiu da compra')
    FROM public.quotes q
   WHERE q.id = o.quote_id AND s.id = q.sale_id AND s.status IN ('won', 'completed', 'closed');
  UPDATE public.alteracao_pedido SET status = 'cancelada', encerrada_por = p_por, encerrada_em = now()
   WHERE order_id = o.id AND status IN ('em_aprovacao', 'aguardando_cliente');
  UPDATE public.pedido_envio_parcial SET status = 'cancelado' WHERE order_id = o.id AND status = 'pendente';
  -- O que ainda nao saiu para Compras, Financeiro e venda nao sai mais.
  UPDATE public.supply_outbox SET status = 'dead', last_error = 'pedido cancelado antes do envio', updated_at = now() WHERE order_id = o.id AND status = 'pending';
  UPDATE public.credit_outbox SET status = 'dead', last_error = 'pedido cancelado antes do envio', updated_at = now() WHERE order_id = o.id AND status = 'pending';
  UPDATE public.sales_outbox  SET status = 'dead', last_error = 'pedido cancelado antes do envio', updated_at = now() WHERE order_id = o.id AND status = 'pending';

  -- Quem aprovou vai com o id do DP, nunca com e-mail. Sem o id, o Financeiro trata como pendencia.
  v_dp := COALESCE((SELECT v.dp_colaborador_id FROM private.vendedor_dp v JOIN public.salespeople s ON s.id = v.salesperson_id
                     WHERE s.auth_user_id = p_por LIMIT 1),
                   (SELECT NULLIF(btrim(u.raw_app_meta_data->>'dp_colaborador_id'), '') FROM auth.users u WHERE u.id = p_por));
  FOR i IN SELECT oi.id FROM public.order_items oi WHERE oi.order_id = o.id AND NOT oi.eh_frete ORDER BY oi.created_at, oi.id LOOP
    PERFORM private.champions_fato_publicar(
      'pedido.cancelado', 'promo_champions',
      -- custo_incorrido vai nulo, nao ausente: o Champions nao sabe, e cada setor informa o seu.
      jsonb_build_object('fase_em_que_cancelou', v_fase, 'motivo', c.motivo, 'custo_incorrido', NULL, 'destino_do_sinal', v_dest,
                         'material_comprado', c.material_comprado, 'pedido_numero', o.order_number,
                         'aprovado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
        || CASE WHEN v_dp IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('aprovado_por_dp_colaborador_id', v_dp) END,
      jsonb_strip_nulls(jsonb_build_object('champions_pedido_id', o.id::text, 'champions_item_id', i.id::text,
                                           'champions_cancelamento_id', p_id::text, 'singu_empresa_id', NULLIF(btrim(o.singu_empresa_id), ''))),
      'cancelamento:' || p_id || ':' || i.id, 1);
  END LOOP;

  -- Quem fez nao precisa de aviso; quem pediu e o vendedor do pedido, sim.
  PERFORM private.pedido_cancelamento_avisar(
    ARRAY(SELECT x FROM unnest(ARRAY[c.solicitado_por, (SELECT s.auth_user_id FROM public.salespeople s WHERE s.id = o.salesperson_id)]) x WHERE x IS DISTINCT FROM p_por),
    o.id, 'Pedido cancelado', CASE WHEN c.direto THEN 'ainda nao estava confirmado'
                                   WHEN v_dest = 'devolver' THEN 'o sinal volta inteiro ao cliente' ELSE 'o sinal vira credito do cliente' END);
END;
$function$
