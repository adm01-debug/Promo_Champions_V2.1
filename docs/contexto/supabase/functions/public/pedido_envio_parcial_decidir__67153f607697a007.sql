CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_decidir(p_id uuid, p_autorizar boolean, p_observacao text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_s   public.pedido_envio_parcial%ROWTYPE;
  v_obs text := NULLIF(btrim(COALESCE(p_observacao, '')), '');
  v_num text;
  v_dp  text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  IF p_autorizar IS NULL THEN
    RAISE EXCEPTION 'decisao_invalida' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_s FROM public.pedido_envio_parcial WHERE id = p_id FOR UPDATE;
  IF v_s.id IS NULL OR v_s.status <> 'pendente' THEN
    RAISE EXCEPTION '[JA_DECIDIDO] Este pedido de envio parcial nao esta mais pendente.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_s.solicitado_por = v_uid THEN
    RAISE EXCEPTION '[NAO_DECIDE_O_PROPRIO] Quem pediu o envio parcial nao pode autorizar.'
      USING ERRCODE = '42501';
  END IF;
  IF p_autorizar THEN
    PERFORM private.pedido_envio_parcial_conferir(v_s.order_id, v_s.itens);
  ELSIF v_obs IS NULL THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que recusou.' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.pedido_envio_parcial
     SET status = CASE WHEN p_autorizar THEN 'autorizado' ELSE 'recusado' END,
         decidido_por = v_uid, decidido_em = now(), observacao = v_obs
   WHERE id = p_id;

  -- A autorizacao sai para a Logistica com o que pode ser despachado. A recusa nao sai: o pedido de autorizacao
  -- nunca foi avisado aos setores, e sem autorizacao ninguem despacha parte.
  IF p_autorizar THEN
    v_num := (SELECT o.order_number FROM public.orders o WHERE o.id = v_s.order_id);
    -- Quem pediu vai com o id do DP, nunca com e-mail.
    v_dp := COALESCE((SELECT v.dp_colaborador_id FROM private.vendedor_dp v JOIN public.salespeople s ON s.id = v.salesperson_id
                       WHERE s.auth_user_id = v_s.solicitado_por LIMIT 1),
                     (SELECT NULLIF(btrim(u.raw_app_meta_data->>'dp_colaborador_id'), '') FROM auth.users u WHERE u.id = v_s.solicitado_por));
    PERFORM private.champions_fato_publicar(
      'pedido.decisao_tomada', 'promo_champions',
      jsonb_build_object('pedido_numero', v_num, 'assunto', 'envio_parcial', 'decisao', 'aprovada',
        'tomada_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
        'decisoes', jsonb_build_array(jsonb_build_object('area', 'comercial', 'aprovou', true,
          'decidida_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))),
        'itens', (SELECT jsonb_agg(jsonb_build_object('champions_item_id', x->>'item_id', 'quantidade', (x->>'quantidade')::int))
                    FROM jsonb_array_elements(v_s.itens) x)),
      jsonb_strip_nulls(jsonb_build_object('champions_pedido_id', v_s.order_id::text, 'champions_decisao_id', p_id::text, 'dp_colaborador_id', v_dp)),
      'pedido:' || v_s.order_id || ':decisao:' || p_id || ':tomada', 1);
  END IF;

  IF v_s.solicitado_por IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    SELECT v_s.solicitado_por, 'envio_parcial',
           CASE WHEN p_autorizar THEN 'Envio parcial autorizado' ELSE 'Envio parcial recusado' END,
           'Pedido ' || o.order_number || COALESCE(': ' || v_obs, ''),
           'approval', 'high', '/acompanhamento-pedidos/' || o.id, 'Ver pedido',
           jsonb_build_object('order_id', o.id, 'envio_parcial_id', p_id)
      FROM public.orders o WHERE o.id = v_s.order_id;
  END IF;
END;
$function$
