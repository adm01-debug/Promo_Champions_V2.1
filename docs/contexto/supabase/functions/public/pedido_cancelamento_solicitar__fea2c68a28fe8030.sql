CREATE OR REPLACE FUNCTION public.pedido_cancelamento_solicitar(p_order_id uuid, p_motivo text, p_mensagem_cliente text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid      uuid := auth.uid();
  o          public.orders%ROWTYPE;
  v_motivo   text := btrim(COALESCE(p_motivo, ''), E' \t\r\n\u00a0');
  v_mensagem text := btrim(COALESCE(p_mensagem_cliente, ''), E' \t\r\n\u00a0');
  v_caminho  text;
  v_id       uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  -- a mesma resposta para "nao existe" e "nao e seu"
  IF o.id IS NULL OR NOT private.pedido_cancelamento_ve(o.salesperson_id) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido não encontrado ou de outro vendedor.' USING ERRCODE = 'PT404';
  END IF;
  IF length(v_motivo) NOT BETWEEN 5 AND 1000 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que o pedido vai ser cancelado (de 5 a 1.000 letras).' USING ERRCODE = '22023';
  END IF;
  IF length(v_mensagem) NOT BETWEEN 3 AND 2000 THEN
    RAISE EXCEPTION '[MENSAGEM_OBRIGATORIA] Cole o que o cliente escreveu (até 2.000 letras).' USING ERRCODE = '22023';
  END IF;
  IF o.status = 'cancelled' THEN
    RAISE EXCEPTION '[JA_CANCELADO] Este pedido já está cancelado.' USING ERRCODE = '22023';
  END IF;
  v_caminho := private.pedido_cancelamento_caminho(o.id);
  IF v_caminho = 'nao_cancela' THEN
    RAISE EXCEPTION '[JA_DESPACHADO] Pedido despachado ou entregue não se cancela por aqui.' USING ERRCODE = '22023';
  END IF;

  BEGIN
    INSERT INTO private.pedido_cancelamento (order_id, motivo, mensagem_cliente, solicitado_por, material_comprado, direto, status)
    VALUES (o.id, v_motivo, v_mensagem, v_uid, private.pedido_material_comprado(o.id), v_caminho = 'direto', 'aguardando_decisao')
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION '[JA_EXISTE_ABERTO] Já há um cancelamento em andamento neste pedido.' USING ERRCODE = '22023';
  END;
  IF v_caminho = 'direto' THEN
    PERFORM private.pedido_cancelamento_efetivar(v_id, v_uid, NULL);
    RETURN 'cancelado';
  END IF;
  PERFORM private.pedido_cancelamento_chamar(v_id);
  RETURN v_caminho;
END;
$function$
