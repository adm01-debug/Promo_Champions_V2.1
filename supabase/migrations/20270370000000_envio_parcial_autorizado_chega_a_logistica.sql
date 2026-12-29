-- Envio parcial autorizado sai do Champions: aviso pedido.decisao_tomada, com os itens que podem ser despachados.
--
-- A 332 criou o pedido e a autorizacao, mas a autorizacao ficava so aqui dentro. O contrato ja existe no kit
-- (pedido.decisao_tomada v1, assunto envio_parcial). Pedido de teste nao sai: private.champions_fato_publicar retem.
-- Destino: Loggi, declarado e desligado. Liga quando ele souber tratar o aviso e a senha da ligacao existir.
--
-- Junto, na conferencia: linha de frete nao e peca. Ela contava no total, entao mandar todas as pecas passava por
-- "parcial", e o frete podia ir na lista do que despachar.
--
-- Volta: reaplicar as duas funcoes da 20270332000000. O destino pode ficar, desligado.

BEGIN;

CREATE OR REPLACE FUNCTION private.pedido_envio_parcial_conferir(p_order_id uuid, p_itens jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
$$;

CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_decidir(
  p_id uuid,
  p_autorizar boolean,
  p_observacao text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
$$;

-- `url` e provisoria de proposito (o gate de migrations proibe a do projeto): o despachante pula destino desligado.
INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo)
SELECT 'loggi', 'https://placeholder.invalid/eventos-inbox', ARRAY['pedido.decisao_tomada'], 'PROMO_EVENTOS_LOGGI', 'ativa', false
 WHERE NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'loggi');

COMMIT;
