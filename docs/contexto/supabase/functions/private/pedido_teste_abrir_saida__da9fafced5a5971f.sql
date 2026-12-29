CREATE OR REPLACE FUNCTION private.pedido_teste_abrir_saida(p_order_number text, p_horas integer, p_quem text, p_motivo text)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  v_order uuid;
  v_ate   timestamptz;
BEGIN
  -- Duas aberturas ao mesmo tempo, uma de cada vez.
  LOCK TABLE private.pedido_teste_saida IN SHARE ROW EXCLUSIVE MODE;
  IF p_horas IS NULL OR p_horas NOT BETWEEN 1 AND 24 THEN
    RAISE EXCEPTION '[PRAZO_INVALIDO] De 1 a 24 horas.' USING ERRCODE = '22023';
  END IF;
  SELECT o.id INTO v_order FROM public.orders o WHERE o.order_number = p_order_number;
  IF v_order IS NULL THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] %', p_order_number USING ERRCODE = '22023';
  ELSIF NOT private.pedido_e_de_teste(v_order) THEN
    RAISE EXCEPTION '[NAO_E_TESTE] O pedido % nao esta marcado como teste.', p_order_number USING ERRCODE = '22023';
  ELSIF EXISTS (SELECT 1 FROM private.pedido_teste_saida s WHERE s.order_id = v_order) THEN
    RAISE EXCEPTION '[JA_FOI_ABERTO] O pedido % ja teve a sua saida. Use outro.', p_order_number USING ERRCODE = '22023';
  ELSIF EXISTS (SELECT 1 FROM private.pedido_teste_saida s WHERE s.fechada_em IS NULL AND s.vale_ate > clock_timestamp()) THEN
    RAISE EXCEPTION '[JA_HA_UM_ABERTO] Feche a saida que esta aberta antes de abrir outra.' USING ERRCODE = '22023';
  END IF;
  INSERT INTO private.pedido_teste_saida (order_id, order_number, aberta_por, motivo, aberta_em, vale_ate)
  VALUES (v_order, p_order_number, p_quem, p_motivo, clock_timestamp(), clock_timestamp() + make_interval(hours => p_horas))
  RETURNING vale_ate INTO v_ate;
  RAISE NOTICE 'saida do pedido de teste % aberta por % ate %', p_order_number, p_quem, v_ate;
  -- Pedido que ja estava confirmado: o aviso que ficou retido sai agora.
  PERFORM private.pedido_formalizado_publicar(v_order);
  RETURN v_ate;
END;
$function$
