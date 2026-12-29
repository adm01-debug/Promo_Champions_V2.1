CREATE OR REPLACE FUNCTION public.aplicar_modo_fiscal(p_order_id uuid, p_modo_fiscal text, p_versao integer, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  o public.orders%ROWTYPE;
  v_motivo text := left(NULLIF(btrim(COALESCE(p_motivo, '')), ''), 1000);
  v_recusa text;
BEGIN
  IF private.modo_fiscal_nome(p_modo_fiscal) IS NULL OR p_versao IS NULL OR p_versao < 1 OR v_motivo IS NULL THEN
    RAISE EXCEPTION 'modo_fiscal_invalido' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF o.id IS NULL THEN
    RETURN jsonb_build_object('status', 'pedido_nao_encontrado');
  END IF;
  -- Antes das recusas: repeticao de um aviso ja aplicado nao vira recusa depois que a nota sai.
  IF p_versao <= COALESCE(o.modo_fiscal_versao, 0) THEN
    RETURN jsonb_build_object('status', 'versao_ja_aplicada', 'modo_fiscal', o.modo_fiscal, 'modo_fiscal_versao', o.modo_fiscal_versao);
  END IF;
  v_recusa := CASE
    WHEN o.credit_status IS DISTINCT FROM 'aprovado' THEN 'O pedido ainda nao tem credito aprovado no Champions.'
    WHEN o.status = 'cancelled' THEN 'O pedido foi cancelado.'
    WHEN EXISTS (SELECT 1 FROM public.pedido_fato f WHERE f.order_id = o.id AND f.etapa = 'faturado')
      THEN 'A nota fiscal deste pedido ja foi emitida.' END;
  IF v_recusa IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'recusado', 'motivo', v_recusa, 'modo_fiscal', o.modo_fiscal, 'modo_fiscal_versao', o.modo_fiscal_versao);
  END IF;

  UPDATE public.orders
     SET modo_fiscal = p_modo_fiscal, modo_fiscal_versao = p_versao, modo_fiscal_em = now(), modo_fiscal_motivo = v_motivo,
         modo_fiscal_a_conferir = NULL
   WHERE id = p_order_id;
  INSERT INTO public.order_status_events (order_id, status, description)
  VALUES (p_order_id, 'modo_fiscal_alterado', 'Modo fiscal mudou para ' || private.modo_fiscal_nome(p_modo_fiscal) || ': ' || v_motivo);
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, metadata)
  SELECT s.auth_user_id, 'modo_fiscal_alterado', 'O Financeiro mudou o modo fiscal do pedido ' || o.order_number,
         'Agora: ' || private.modo_fiscal_nome(p_modo_fiscal) || '. Motivo: ' || v_motivo,
         'sales', 'high', '/acompanhamento-pedidos/' || o.id, jsonb_build_object('order_id', o.id, 'versao', p_versao)
    FROM public.salespeople s
   WHERE s.id = o.salesperson_id AND s.auth_user_id IS NOT NULL AND p_modo_fiscal IS DISTINCT FROM o.modo_fiscal;
  RETURN jsonb_build_object('status', 'aplicado', 'modo_fiscal', p_modo_fiscal, 'modo_fiscal_versao', p_versao);
END;
$function$
