-- Status oficial do orçamento só no Champions (decisão do dono, 13/12/2026).
--
-- Causa: sync_quote_from_webhook (versão vigente = 20261219200000, conferida
-- por md5 de pg_get_functiondef contra o banco oficial em 13/12/2026) gravava
-- `status = p_status` e `approved_at/rejected_at` vindos do Promo Gifts. Com
-- isso uma aprovação marcada no Gifts virava aprovação no CRM sem prova
-- nenhuma e disparava, na mesma transação, tr_sync_quote_to_sale (venda
-- 'closed' = ganho) e trg_convert_quote_to_order (pedido).
--
-- Regra nova (só esta função muda; assinatura igual, a edge
-- receive-quote-webhook continua chamando do mesmo jeito):
--   * p_status em approved/accepted/won/rejected/converted é ignorado:
--       - orçamento existente: o status atual do Champions fica;
--       - orçamento novo: entra como 'sent' (sent_at = agora se não veio) e a
--         venda nova nasce em 'proposal', não em 'won'/'lost'.
--   * approved_at/rejected_at nunca mais vêm do Gifts (p_approved_at e
--     p_rejected_at seguem na assinatura e são ignorados).
--   * Orçamento já approved/accepted/won/converted no Champions não tem o
--     status alterado pelo Gifts (nem para draft/sent). 'rejected' pode ser
--     reaberto pelo Gifts com draft/sent (proposta revisada e reenviada).
--   * draft/sent/expired e todos os outros campos continuam como antes.
--   * Retorno ganha status_recebido/status_aplicado (observabilidade).
--
-- SECURITY DEFINER mantido de propósito (já era assim desde 20261001200000):
-- a função é chamada só pela edge com service_role e escreve em quotes,
-- quote_items e sales numa transação; search_path fixo em public.
--
-- Rollback: reaplicar o CREATE OR REPLACE FUNCTION public.sync_quote_from_webhook
-- de supabase/migrations/20261219200000_consolida_rebaixamento_cotacao_expirada.sql.
-- Sem perda de dado: a função não apaga nada e nenhuma coluna muda.

CREATE OR REPLACE FUNCTION public.sync_quote_from_webhook(
  p_external_quote_id  text,
  p_quote_number       text,
  p_title              text,
  p_description        text,
  p_client_name        text,
  p_client_email       text,
  p_client_phone       text,
  p_seller_name        text,
  p_external_seller_id text,
  p_status             text,
  p_pipeline_status    text,
  p_total_value        numeric,
  p_subtotal           numeric,
  p_discount_percent   numeric,
  p_discount_amount    numeric,
  p_items              jsonb,
  p_valid_until        timestamptz,
  p_notes              text,
  p_sent_at            timestamptz,
  p_approved_at        timestamptz,
  p_rejected_at        timestamptz,
  p_quote_created_at   timestamptz,
  p_sale_product_name  text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id         uuid;
  v_salesperson_id    uuid;
  v_quote_id          uuid;
  v_sale_id           uuid;
  v_quote_inserted    boolean := false;
  v_now               timestamptz := now();
  v_items_sem_produto int := 0;
  -- Status que só o Champions decide (decisão do dono 13/12/2026): o Gifts
  -- guarda uma cópia do orçamento, mas aprovação, recusa e conversão em
  -- pedido são do CRM. 'accepted'/'won' entram por serem sinônimos de
  -- aprovado aceitos pelo quotes_status_check.
  v_status_oficiais   constant text[] := ARRAY['approved','accepted','won','rejected','converted'];
  -- Orçamento que já está num destes status não tem o status mexido pelo
  -- Gifts (os demais campos continuam sincronizando). 'rejected' fica de
  -- fora de propósito: o vendedor pode revisar no Gifts e reenviar
  -- (rejected -> sent/draft), como já acontecia.
  v_status_travados   constant text[] := ARRAY['approved','accepted','won','converted'];
  v_status_atual      text;
  v_status_efetivo    text;
  v_status_bloqueado  boolean := p_status = ANY (v_status_oficiais);
BEGIN
  -- 1) Upsert de cliente — mesmo helper que a edge function chamava via RPC
  IF p_client_email IS NOT NULL OR p_client_phone IS NOT NULL THEN
    v_client_id := public.upsert_client_from_quote(
      p_client_name, p_client_email, p_client_phone, NULL
    );
  END IF;

  -- 2) Vendedor externo → salesperson interno (external_seller_map)
  IF p_external_seller_id IS NOT NULL THEN
    SELECT salesperson_id INTO v_salesperson_id
    FROM public.external_seller_map
    WHERE external_source = 'gift_store'
      AND external_id = p_external_seller_id;
  END IF;

  -- 3) Quote existente — FOR UPDATE serializa retries concorrentes do mesmo
  --    external_quote_id dentro da transação
  SELECT id, sale_id, status INTO v_quote_id, v_sale_id, v_status_atual
  FROM public.quotes
  WHERE external_quote_id = p_external_quote_id
  LIMIT 1
  FOR UPDATE;

  IF v_quote_id IS NULL THEN
    -- Orçamento novo vindo do Gifts já com status oficial: entra como
    -- 'sent' (esteve na mão do cliente), sem approved_at/rejected_at. A
    -- aprovação só vale registrada no Champions.
    v_status_efetivo := CASE WHEN v_status_bloqueado THEN 'sent' ELSE p_status END;
    BEGIN
      INSERT INTO public.quotes (
        client_name, client_email, client_phone, seller_name,
        external_seller_id, client_id, created_by, title, description,
        total_value, status, external_reference, external_quote_id,
        quote_number, subtotal, discount_percent, discount_amount,
        items, valid_until, notes, source, synced_from_external,
        sync_status, last_synced_at, sent_at, approved_at, rejected_at,
        created_at, updated_at
      ) VALUES (
        p_client_name, p_client_email, p_client_phone, p_seller_name,
        p_external_seller_id, v_client_id, v_salesperson_id, p_title,
        p_description, p_total_value, v_status_efetivo, p_quote_number,
        p_external_quote_id, p_quote_number, p_subtotal,
        p_discount_percent, p_discount_amount, p_items, p_valid_until,
        p_notes, 'gift_store', true, 'synced', v_now,
        COALESCE(p_sent_at, CASE WHEN v_status_bloqueado THEN v_now END),
        NULL, NULL,
        COALESCE(p_quote_created_at, v_now), v_now
      )
      RETURNING id INTO v_quote_id;
      v_quote_inserted := true;
    EXCEPTION WHEN unique_violation THEN
      -- Dois webhooks concorrentes criando o mesmo external_quote_id:
      -- cai no caminho de update em vez de estourar 23505.
      SELECT id, sale_id, status INTO v_quote_id, v_sale_id, v_status_atual
      FROM public.quotes
      WHERE external_quote_id = p_external_quote_id
      LIMIT 1
      FOR UPDATE;
    END;
  END IF;

  IF NOT v_quote_inserted THEN
    -- Status oficial vindo do Gifts é ignorado; orçamento já aprovado ou
    -- convertido no Champions não volta atrás por sincronização.
    v_status_efetivo := CASE
      WHEN v_status_bloqueado OR v_status_atual = ANY (v_status_travados)
        THEN v_status_atual
      ELSE p_status
    END;
    UPDATE public.quotes SET
      client_name          = p_client_name,
      client_email         = p_client_email,
      client_phone         = p_client_phone,
      seller_name          = p_seller_name,
      external_seller_id   = p_external_seller_id,
      client_id            = v_client_id,
      created_by           = v_salesperson_id,
      title                = p_title,
      description          = p_description,
      total_value          = p_total_value,
      status               = v_status_efetivo,
      external_reference   = p_quote_number,
      quote_number         = p_quote_number,
      subtotal             = p_subtotal,
      discount_percent     = p_discount_percent,
      discount_amount      = p_discount_amount,
      items                = p_items,
      valid_until          = p_valid_until,
      notes                = p_notes,
      source               = 'gift_store',
      synced_from_external = true,
      sync_status          = 'synced',
      last_synced_at       = v_now,
      sent_at              = COALESCE(p_sent_at, sent_at),
      updated_at           = v_now
    WHERE id = v_quote_id;
  END IF;

  -- 4) Substituição atômica dos itens normalizados (delete + insert na mesma
  --    transação — antes eram duas chamadas PostgREST independentes)
  IF p_items IS NOT NULL
     AND jsonb_typeof(p_items) = 'array'
     AND jsonb_array_length(p_items) > 0 THEN
    DELETE FROM public.quote_items WHERE quote_id = v_quote_id;

    INSERT INTO public.quote_items (
      quote_id, product_id, product_name, quantity, unit_price,
      discount_amount, total_price
    )
    SELECT
      v_quote_id,
      prod.id,
      it.item->>'product_name',
      ROUND((it.item->>'quantity')::numeric)::int,
      (it.item->>'unit_price')::numeric,
      0,
      COALESCE(
        (it.item->>'subtotal')::numeric,
        (it.item->>'quantity')::numeric * (it.item->>'unit_price')::numeric
      )
    FROM jsonb_array_elements(p_items) AS it(item)
    LEFT JOIN public.products AS prod
      ON prod.id::text = it.item->>'product_id';

    -- Observabilidade: itens cujo product_id externo não existe em products
    SELECT COUNT(*) INTO v_items_sem_produto
    FROM jsonb_array_elements(p_items) AS it(item)
    LEFT JOIN public.products AS prod
      ON prod.id::text = it.item->>'product_id'
    WHERE NULLIF(it.item->>'product_id', '') IS NOT NULL
      AND prod.id IS NULL;
  END IF;

  -- 5) Pipeline (sales) + vínculo sale_id no quote.
  --
  -- Venda já existente: o UPDATE de `quotes` acima já disparou
  -- tr_sync_quote_to_sale (AFTER UPDATE OF status, total_value), que grava
  -- o novo status/amount em public.sales com a proteção de estado terminal
  -- de sync_quote_to_sale_status() — esse é o único caminho de status
  -- agora. Escrever `status`/`amount` aqui de novo era o segundo caminho,
  -- sem proteção nenhuma, que sempre vencia por rodar depois (ver
  -- comentário no topo do arquivo desta migration). Só seguem aqui os
  -- campos que a trigger não cobre.
  IF v_sale_id IS NOT NULL THEN
    UPDATE public.sales SET
      client_name    = p_client_name,
      product_name   = p_sale_product_name,
      client_id      = v_client_id,
      salesperson_id = v_salesperson_id,
      updated_at     = v_now
    WHERE id = v_sale_id;
  ELSE
    -- Venda nova: não há estado anterior para proteger, o status inicial
    -- vem do mapeamento do webhook.
    INSERT INTO public.sales (
      client_name, product_name, amount, status, category,
      client_id, salesperson_id, source, created_at
    ) VALUES (
      p_client_name, p_sale_product_name, p_total_value,
      CASE WHEN v_status_bloqueado THEN 'proposal' ELSE p_pipeline_status END,
      'brindes', v_client_id, v_salesperson_id, 'gift_store',
      COALESCE(p_quote_created_at, v_now)
    )
    RETURNING id INTO v_sale_id;

    UPDATE public.quotes SET sale_id = v_sale_id WHERE id = v_quote_id;
  END IF;

  RETURN jsonb_build_object(
    'quote_id',          v_quote_id,
    'sale_id',           v_sale_id,
    'client_id',         v_client_id,
    'salesperson_id',    v_salesperson_id,
    'itens_sem_produto', v_items_sem_produto,
    'status_recebido',   p_status,
    'status_aplicado',   v_status_efetivo
  );
END;
$$;
