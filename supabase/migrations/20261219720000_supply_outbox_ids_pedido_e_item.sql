-- Payload do supply_outbox passa a levar os ids do Champions (PR 1 da corrente
-- pedido -> compra -> recebimento -> triagem ok -> Finance).
--
-- Regra de negocio (dono, 13/12/2026):
--   N2 - uma compra ao fornecedor pode juntar itens de varios pedidos do
--        Champions, entao o id do pedido viaja POR ITEM;
--   N3 - uma O.S. do Design por item do pedido.
--
-- Chaves novas no payload (texto uuid, como o jsonb_build_object serializa):
--   champions_pedido_id = orders.id
--   champions_item_id   = order_items.id
-- O 'os_id' (= order_items.id) continua igual: o Supply usa ele como chave de
-- idempotencia (supply-dispatch/contract.ts) e nada do lado de la quebra.
--
-- Reescreve a partir das versoes vigentes (ultima CREATE OR REPLACE na main):
--   * tg_supply_enqueue_from_order_item: 20261128130000_analise_credito_primeira_venda.sql (6);
--   * aplicar_decisao_credito:           20261128130000_analise_credito_primeira_venda.sql (8).
-- O 20261127100000_backfill_supply_outbox_pedidos_pendentes.sql e um INSERT
-- unico (nao e funcao) e ja rodou; nao ha o que reescrever nele.
-- Unica mudanca nas duas funcoes: as 2 chaves novas no jsonb_build_object.
-- Idempotente: so CREATE OR REPLACE + REVOKE/GRANT iguais aos vigentes.

CREATE OR REPLACE FUNCTION public.tg_supply_enqueue_from_order_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_email text;
  v_cliente text;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = NEW.order_id;
  IF v_order.id IS NULL THEN
    RETURN NEW;
  END IF;

  IF v_order.credit_status = 'aguardando_credito' THEN
    RETURN NEW;
  END IF;

  SELECT s.email INTO v_email
    FROM public.salespeople s
   WHERE s.id = v_order.salesperson_id;

  v_cliente := NULLIF(btrim(COALESCE(v_order.metadata ->> 'client_name', '')), '');

  INSERT INTO public.supply_outbox (order_id, order_item_id, event, payload)
  VALUES (
    v_order.id,
    NEW.id,
    'pedido.criado',
    jsonb_build_object(
      'os_id', NEW.id,
      'champions_pedido_id', v_order.id,
      'champions_item_id', NEW.id,
      'os_number', v_order.order_number,
      'produto', NEW.product_name,
      'quantidade', GREATEST(COALESCE(NEW.quantity, 1), 1),
      'empresa', v_cliente,
      'observacoes', 'Pedido ' || v_order.order_number || ' aprovado no Promo Champions.',
      'source', 'promo_champions',
      'solicitante_email', v_email
    )
  )
  ON CONFLICT (order_item_id, event) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.aplicar_decisao_credito(
  p_order_id uuid,
  p_decisao text,
  p_limite numeric DEFAULT NULL,
  p_parcelas integer DEFAULT NULL,
  p_parecer text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_email text;
  v_cliente text;
  v_itens integer := 0;
BEGIN
  IF p_decisao NOT IN ('aprovado', 'reprovado') THEN
    RAISE EXCEPTION 'decisao_invalida';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('status', 'pedido_nao_encontrado');
  END IF;

  IF v_order.credit_status <> 'aguardando_credito' THEN
    RETURN jsonb_build_object('status', 'ja_decidido', 'credit_status', v_order.credit_status);
  END IF;

  UPDATE public.orders
     SET credit_status = p_decisao,
         credit_limit_approved = p_limite,
         credit_max_installments = p_parcelas,
         credit_notes = left(p_parecer, 2000),
         credit_decided_at = now(),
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
      ELSE 'Credito reprovado pelo Financeiro' || COALESCE(': ' || left(p_parecer, 300), '')
    END
  );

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

  RETURN jsonb_build_object('status', 'aplicado', 'credit_status', p_decisao, 'itens_supply', v_itens);
END;
$$;

REVOKE ALL ON FUNCTION public.aplicar_decisao_credito(uuid, text, numeric, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.aplicar_decisao_credito(uuid, text, numeric, integer, text) TO service_role;
