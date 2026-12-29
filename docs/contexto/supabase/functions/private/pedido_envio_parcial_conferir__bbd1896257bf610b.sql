CREATE OR REPLACE FUNCTION private.pedido_envio_parcial_conferir(p_order_id uuid, p_itens jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_status text;
  v_linha  record;
  v_saida  jsonb := '[]'::jsonb;
  v_agora  bigint := 0;
  v_resta  bigint;
BEGIN
  SELECT status INTO v_status FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_status IS NULL THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_status NOT IN ('confirmed', 'preparing') THEN
    RAISE EXCEPTION '[PEDIDO_FORA_DE_FASE] Envio parcial so em pedido formalizado e ainda nao despachado.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION '[ITENS_INVALIDOS] Informe ao menos um item.' USING ERRCODE = 'check_violation';
  END IF;

  FOR v_linha IN
    WITH pedido AS (
      SELECT e->>'item_id' AS item_id, (e->>'quantidade')::numeric AS quantidade
        FROM jsonb_array_elements(p_itens) e
    )
    SELECT p.item_id, count(*) AS vezes, min(p.quantidade) AS quantidade,
           i.id, i.product_name, i.quantity,
           COALESCE((
             SELECT sum((x->>'quantidade')::int)
               FROM public.pedido_envio_parcial a, jsonb_array_elements(a.itens) x
              WHERE a.order_id = p_order_id AND a.status = 'autorizado'
                AND x->>'item_id' = i.id::text), 0) AS ja_autorizado
      FROM pedido p
      LEFT JOIN public.order_items i ON i.id::text = p.item_id AND i.order_id = p_order_id AND NOT i.eh_frete
     GROUP BY p.item_id, i.id, i.product_name, i.quantity
  LOOP
    IF v_linha.id IS NULL OR v_linha.vezes > 1
       OR v_linha.quantidade IS NULL OR v_linha.quantidade < 1
       OR v_linha.quantidade <> trunc(v_linha.quantidade) THEN
      RAISE EXCEPTION '[ITENS_INVALIDOS] Item repetido, de outro pedido ou com quantidade invalida.'
        USING ERRCODE = 'check_violation';
    END IF;
    IF v_linha.quantidade > v_linha.quantity - v_linha.ja_autorizado THEN
      RAISE EXCEPTION '[QUANTIDADE_MAIOR_QUE_O_SALDO] % tem saldo de % para envio.',
        v_linha.product_name, v_linha.quantity - v_linha.ja_autorizado
        USING ERRCODE = 'check_violation';
    END IF;
    v_agora := v_agora + v_linha.quantidade::bigint;
    v_saida := v_saida || jsonb_build_object(
      'item_id', v_linha.id, 'produto', v_linha.product_name, 'quantidade', v_linha.quantidade::int);
  END LOOP;

  SELECT COALESCE((SELECT sum(i.quantity) FROM public.order_items i WHERE i.order_id = p_order_id AND NOT i.eh_frete), 0)
       - COALESCE((SELECT sum((x->>'quantidade')::int)
                     FROM public.pedido_envio_parcial a, jsonb_array_elements(a.itens) x
                    WHERE a.order_id = p_order_id AND a.status = 'autorizado'), 0)
    INTO v_resta;
  IF v_agora >= v_resta THEN
    RAISE EXCEPTION '[NAO_E_PARCIAL] Isto e tudo o que falta enviar: nao precisa de autorizacao de envio parcial.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN v_saida;
END;
$function$
