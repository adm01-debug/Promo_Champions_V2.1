CREATE OR REPLACE FUNCTION public.alteracao_pedido_solicitar(p_order_id uuid, p_itens jsonb, p_motivo text, p_prazo_novo date DEFAULT NULL::date, p_outras_mudancas text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  v_pedido  public.orders%ROWTYPE;
  v_linha   record;
  v_itens   jsonb := '[]'::jsonb;
  v_dif     numeric := 0;
  v_outras  text := NULLIF(btrim(COALESCE(p_outras_mudancas, '')), '');
  v_prazo   date := p_prazo_novo;
  v_id      uuid;
  v_sem     text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_pedido FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_pedido.id IS NULL
     OR NOT (public.pode_aprovar_comercial()
             OR (v_pedido.salesperson_id IS NOT NULL
                 AND v_pedido.salesperson_id = public.get_current_salesperson_id())) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_pedido.status NOT IN ('confirmed', 'preparing') THEN
    RAISE EXCEPTION '[PEDIDO_FORA_DE_FASE] So pedido formalizado e ainda nao despachado passa por alteracao.'
      USING ERRCODE = 'check_violation';
  END IF;
  -- A nova aprovacao do cliente e anexada ao orcamento de origem (RN-24).
  IF v_pedido.quote_id IS NULL THEN
    RAISE EXCEPTION '[PEDIDO_SEM_ORCAMENTO] Este pedido nao tem orcamento de origem para receber a nova aprovacao do cliente.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF char_length(btrim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Explique por que o pedido precisa mudar.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_itens IS NOT NULL AND jsonb_typeof(p_itens) <> 'array' THEN
    RAISE EXCEPTION '[ITENS_INVALIDOS] Lista de itens invalida.' USING ERRCODE = 'check_violation';
  END IF;

  FOR v_linha IN
    SELECT e->>'item_id' AS item_id, (e->>'quantidade')::numeric AS quantidade, (e->>'preco')::numeric AS preco,
           count(*) OVER (PARTITION BY e->>'item_id') AS vezes,
           i.id, i.product_name, i.quantity, i.unit_price
      FROM jsonb_array_elements(COALESCE(p_itens, '[]'::jsonb)) e
      LEFT JOIN public.order_items i ON i.id::text = e->>'item_id' AND i.order_id = p_order_id
  LOOP
    IF v_linha.id IS NULL OR v_linha.vezes > 1
       OR v_linha.quantidade IS NULL OR v_linha.quantidade < 0 OR v_linha.quantidade <> trunc(v_linha.quantidade)
       OR v_linha.preco IS NULL OR v_linha.preco < 0 OR v_linha.preco <> round(v_linha.preco, 2) THEN
      RAISE EXCEPTION '[ITENS_INVALIDOS] Item repetido, de outro pedido, ou com quantidade ou preco invalido.'
        USING ERRCODE = 'check_violation';
    END IF;
    CONTINUE WHEN v_linha.quantidade = v_linha.quantity AND v_linha.preco = v_linha.unit_price;
    v_dif := v_dif + v_linha.quantidade * v_linha.preco - v_linha.quantity * v_linha.unit_price;
    v_itens := v_itens || jsonb_build_object(
      'item_id', v_linha.id, 'produto', v_linha.product_name,
      'de', jsonb_build_object('quantidade', v_linha.quantity, 'preco', v_linha.unit_price),
      'para', jsonb_build_object('quantidade', v_linha.quantidade::int, 'preco', v_linha.preco));
  END LOOP;

  IF v_prazo IS NOT DISTINCT FROM v_pedido.prazo_prometido THEN
    v_prazo := NULL;
  END IF;
  IF jsonb_array_length(v_itens) = 0 AND v_prazo IS NULL AND v_outras IS NULL THEN
    RAISE EXCEPTION '[NADA_MUDOU] Nenhuma mudanca foi informada.' USING ERRCODE = 'check_violation';
  END IF;
  IF jsonb_array_length(v_itens) > 0 AND NOT EXISTS (
    SELECT 1 FROM public.order_items i
      LEFT JOIN jsonb_array_elements(v_itens) x ON x->>'item_id' = i.id::text
     WHERE i.order_id = p_order_id AND COALESCE((x->'para'->>'quantidade')::int, i.quantity) > 0
  ) THEN
    RAISE EXCEPTION '[PEDIDO_VAZIO] Tirar todos os itens e cancelamento, nao alteracao.' USING ERRCODE = 'check_violation';
  END IF;
  -- Desconto e frete do pedido ficam como estavam: o total anda so pela diferenca dos itens.
  IF v_pedido.total + v_dif < 0 THEN
    RAISE EXCEPTION '[VALOR_INVALIDO] O pedido ficaria com valor negativo.' USING ERRCODE = 'check_violation';
  END IF;

  BEGIN
    INSERT INTO public.alteracao_pedido
      (order_id, itens, prazo_anterior, prazo_novo, outras_mudancas, valor_anterior, valor_novo, motivo, solicitado_por)
    VALUES (p_order_id, v_itens, v_pedido.prazo_prometido, v_prazo, v_outras,
            v_pedido.total, v_pedido.total + v_dif, btrim(p_motivo), v_uid)
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION '[JA_EXISTE_ABERTA] Ja ha uma alteracao em andamento neste pedido.' USING ERRCODE = 'unique_violation';
  END;

  PERFORM private.alteracao_pedido_avisar(
    ARRAY(SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.ativo AND a.user_id <> v_uid
          UNION SELECT r.user_id FROM public.user_roles r
                 WHERE r.role::text = 'coordenador_comercial' AND r.user_id <> v_uid),
    p_order_id, 'Alteracao de pedido aguardando sua aprovacao', btrim(p_motivo));

  -- Area sem ninguem cadastrado travaria em silencio: avisa quem cadastra.
  SELECT string_agg(x.area, ', ') INTO v_sem
    FROM unnest(ARRAY['comercial', 'compras', 'financeiro', 'arte_final']) AS x(area)
   WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_aprovador a WHERE a.area = x.area AND a.ativo)
     AND NOT (x.area = 'comercial'
              AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.role::text = 'coordenador_comercial'));
  IF v_sem IS NOT NULL THEN
    PERFORM private.alteracao_pedido_avisar(
      ARRAY(SELECT r.user_id FROM public.user_roles r WHERE r.role::text = 'admin'),
      p_order_id, 'Alteracao de pedido parada: falta aprovador', 'cadastre quem aprova por: ' || v_sem);
  END IF;
  RETURN v_id;
END;
$function$
