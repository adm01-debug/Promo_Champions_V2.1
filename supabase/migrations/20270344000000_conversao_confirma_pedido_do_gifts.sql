-- types-drift: pre-migration
-- Converter o orcamento que veio do Gifts passa a confirmar o pedido.
--
-- Causa: a sincronizacao ja liga o orcamento a venda do funil (quotes.sale_id), e
-- fn_convert_quote_to_sale tratava "tem venda" como "ja convertido": respondia sem fazer nada e o
-- pedido ficava pendente para sempre, sem avisar os outros setores.
--
-- As duas conversoes e a sincronizacao tambem passam a levar gifts_item_id, cor e SKU de cada linha:
-- sem isso, duas cores do mesmo produto com quantidade e preco iguais ficavam indistinguiveis.
--
-- Agora so 'converted' e idempotente. A venda que ja existe e aproveitada, nao duplicada.
-- Mesmas assinaturas e mesmas permissoes. Nenhum dado e alterado aqui.
--
-- Rollback: recriar as tres funcoes como no schema.sql anterior a esta migration.

BEGIN;

CREATE OR REPLACE FUNCTION public.fn_convert_quote_to_sale(_quote_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_quote        public.quotes%ROWTYPE;
  v_sale_id      uuid;
  v_order_id     uuid;
  v_caller       uuid := auth.uid();
  v_is_admin     boolean;
  v_caller_sp    uuid;
  v_item_count   int;
  v_items_total  numeric(15,2);
  v_product_desc text;
  v_order_number text;
  v_attempts     int := 0;
  v_reused_order boolean := false;
  v_territory_id uuid;
  v_sale_status  text;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = _quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento não encontrado' USING ERRCODE = 'P0002';
  END IF;

  -- Ja convertido. Ter venda ligada nao basta: o orcamento que vem do Gifts ja nasce com a
  -- venda do funil, e o pedido dele so e confirmado aqui.
  IF v_quote.status = 'converted' AND v_quote.sale_id IS NOT NULL THEN
    SELECT id, order_number
      INTO v_order_id, v_order_number
      FROM public.orders WHERE quote_id = _quote_id
      ORDER BY created_at ASC LIMIT 1;
    RETURN jsonb_build_object(
      'sale_id', v_quote.sale_id,
      'order_id', v_order_id,
      'order_number', v_order_number,
      'idempotent', true
    );
  END IF;

  SELECT public.has_role(v_caller, 'admin'::public.app_role) INTO v_is_admin;
  IF NOT v_is_admin THEN
    SELECT id INTO v_caller_sp FROM public.salespeople
     WHERE auth_user_id = v_caller AND is_active = true LIMIT 1;
    IF v_caller_sp IS NULL OR v_caller_sp IS DISTINCT FROM v_quote.created_by THEN
      RAISE EXCEPTION '[FORBIDDEN] Você não tem permissão para converter este orçamento' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF v_quote.status NOT IN ('accepted','approved','won') THEN
    RAISE EXCEPTION '[INVALID_STATUS] Orçamento precisa estar aprovado/aceito. Status atual: %', v_quote.status USING ERRCODE = '22023';
  END IF;

  IF v_quote.total_value IS NULL OR v_quote.total_value < 0 THEN
    RAISE EXCEPTION '[INVALID_TOTAL] Valor total do orçamento inválido' USING ERRCODE = '22023';
  END IF;

  SELECT COUNT(*), COALESCE(SUM(total_price), 0)::numeric(15,2)
    INTO v_item_count, v_items_total FROM public.quote_items WHERE quote_id = _quote_id;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION '[EMPTY_ITEMS] Orçamento sem itens não pode virar venda' USING ERRCODE = '22023';
  END IF;

  IF ABS(v_items_total - v_quote.total_value) > 0.02 THEN
    RAISE EXCEPTION '[TOTAL_MISMATCH] Total do orçamento (%) não bate com a soma dos itens (%)',
      v_quote.total_value, v_items_total USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(string_agg(product_name || ' x' || quantity, ', ' ORDER BY created_at), v_quote.title)
    INTO v_product_desc FROM public.quote_items WHERE quote_id = _quote_id;

  -- Territorio da venda: o vinculo e o territory_id, nunca o nome do produto
  -- (20261208541000_territorio_fonte_unica.sql:29-31). Resolve pelo item de
  -- maior valor do orcamento; o `ORDER BY ... DESC` do casamento exato poe o
  -- nome do produto na frente da categoria dentro do mesmo item.
  SELECT t.id INTO v_territory_id
    FROM public.quote_items qi
    LEFT JOIN public.products p ON p.id = qi.product_id
    JOIN public.territories t
      ON lower(t.name) = lower(qi.product_name)
      OR lower(t.name) = lower(p.category)
   WHERE qi.quote_id = _quote_id
   ORDER BY qi.total_price DESC,
            (lower(t.name) = lower(qi.product_name)) DESC,
            t.name ASC
   LIMIT 1;

  -- Venda que ja existe e aproveitada: contar outra dobraria comissao e ranking. Venda perdida
  -- (sem volta para ganha) fica como esta, e a conversao abre uma nova.
  IF v_quote.sale_id IS NOT NULL THEN
    SELECT s.status INTO v_sale_status FROM public.sales s
     WHERE s.id = v_quote.sale_id AND s.deleted_at IS NULL FOR UPDATE;
    IF v_sale_status IN ('won', 'closed', 'completed') THEN
      v_sale_id := v_quote.sale_id;
    ELSIF v_sale_status IS NOT NULL
          AND public.is_valid_status_transition('sales', v_sale_status, 'won') THEN
      UPDATE public.sales
         SET status = 'won', amount = v_quote.total_value,
             territory_id = COALESCE(territory_id, v_territory_id), updated_at = now()
       WHERE id = v_quote.sale_id;
      v_sale_id := v_quote.sale_id;
    END IF;
  END IF;
  IF v_sale_id IS NULL THEN
    INSERT INTO public.sales (client_name, product_name, amount, salesperson_id, status, source, client_id, territory_id)
    VALUES (v_quote.client_name, LEFT(COALESCE(v_product_desc, v_quote.title), 500),
            v_quote.total_value, v_quote.created_by, 'won', 'quote_conversion', v_quote.client_id,
            v_territory_id)
    RETURNING id INTO v_sale_id;
  END IF;

  SELECT id, order_number INTO v_order_id, v_order_number
  FROM public.orders WHERE quote_id = _quote_id
  ORDER BY created_at ASC LIMIT 1
  FOR UPDATE;

  IF v_order_id IS NOT NULL THEN
    v_reused_order := true;
    UPDATE public.orders
       SET status   = 'confirmed',
           total    = v_quote.total_value,
           subtotal = COALESCE(v_quote.subtotal, v_quote.total_value),
           user_id  = COALESCE(user_id, v_caller),
           metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
             'sale_id', v_sale_id,
             'converted_by', v_caller,
             'converted_at', now(),
             'source', 'quote_conversion'
           ),
           updated_at = now()
     WHERE id = v_order_id;
  ELSE
    LOOP
      v_attempts := v_attempts + 1;
      v_order_number := 'ORC-' || to_char(now(), 'YYYYMMDD') || '-'
                        || lpad(nextval('public.orders_conversion_seq')::text, 8, '0');
      BEGIN
        INSERT INTO public.orders (order_number, status, subtotal, shipping, total,
          quote_id, client_id, salesperson_id, user_id, notes, metadata)
        VALUES (v_order_number, 'confirmed',
          COALESCE(v_quote.subtotal, v_quote.total_value), 0, v_quote.total_value,
          _quote_id, v_quote.client_id, v_quote.created_by, v_caller, v_quote.notes,
          jsonb_build_object('source','quote_conversion','sale_id',v_sale_id,
            'quote_number',v_quote.quote_number,'converted_by',v_caller,'converted_at',now()))
        RETURNING id INTO v_order_id;
        EXIT;
      EXCEPTION WHEN unique_violation THEN
        IF v_attempts >= 5 THEN RAISE; END IF; CONTINUE;
      END;
    END LOOP;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.order_items WHERE order_id = v_order_id) THEN
    INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, gifts_item_id, color_name, sku)
    SELECT v_order_id, product_name, quantity, unit_price, gifts_item_id, color_name, sku
      FROM public.quote_items WHERE quote_id = _quote_id;
  END IF;

  UPDATE public.quotes
     SET sale_id = v_sale_id, status = 'converted',
         approved_at = COALESCE(approved_at, now()), updated_at = now()
   WHERE id = _quote_id;

  -- Auditoria: usar colunas reais (entity_type/entity_id/actor_id)
  BEGIN
    INSERT INTO public.audit_logs (action, entity_type, entity_id, actor_id, metadata)
    VALUES ('convert_quote_to_sale','quote',_quote_id::text,v_caller,
      jsonb_build_object('quote_id',_quote_id,'sale_id',v_sale_id,'order_id',v_order_id,
        'order_number',v_order_number,'total_value',v_quote.total_value,
        'item_count',v_item_count,'reused_order',v_reused_order));
  EXCEPTION WHEN OTHERS THEN
    -- F3066: nao engolir. A venda segue (efeito de negocio), mas a falha da
    -- trilha de auditoria fica registrada e rastreavel.
    BEGIN
      INSERT INTO public.edge_call_failures (function_name, target_function, context, error_message)
      VALUES ('fn_convert_quote_to_sale', 'audit_logs',
        jsonb_build_object('quote_id', _quote_id, 'sale_id', v_sale_id,
          'order_id', v_order_id, 'order_number', v_order_number,
          'actor_id', v_caller),
        'audit_log_insert_failed: ' || SQLERRM);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'fn_convert_quote_to_sale: audit_logs e edge_call_failures falharam (%).', SQLERRM;
    END;
  END;

  RETURN jsonb_build_object('sale_id', v_sale_id, 'order_id', v_order_id,
    'order_number', v_order_number, 'items_count', v_item_count,
    'reused_order', v_reused_order, 'idempotent', false);
END;
$function$;

-- A linha do Gifts, a cor e o SKU seguem do orcamento ate o item do pedido.
CREATE OR REPLACE FUNCTION public.convert_quote_to_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_existing_order uuid;
  v_order_id       uuid;
  v_order_number   text;
BEGIN
  -- Only act when status transitions to 'approved'.
  IF NEW.status <> 'approved' THEN
    RETURN NEW;
  END IF;

  -- Idempotency: skip if status was already approved (avoids re-fire on
  -- unrelated column updates).
  IF TG_OP = 'UPDATE' AND OLD.status = 'approved' THEN
    RETURN NEW;
  END IF;

  -- Idempotency: skip if an order already exists for this quote.
  SELECT id INTO v_existing_order
  FROM public.orders
  WHERE quote_id = NEW.id
  LIMIT 1;

  IF v_existing_order IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Guard: if quote_items haven't been synced yet (e.g. webhook hasn't
  -- completed its second step), skip creation entirely. The explicit RPC
  -- fn_convert_quote_to_sale will handle it correctly after sync.
  IF NOT EXISTS (
    SELECT 1 FROM public.quote_items WHERE quote_id = NEW.id LIMIT 1
  ) THEN
    RETURN NEW;
  END IF;

  -- Derive order number from quote_number (same strategy as original trigger).
  v_order_number := COALESCE(
    'PED-' || NULLIF(NEW.quote_number, ''),
    'PED-' || substr(NEW.id::text, 1, 8) || '-' || to_char(now(), 'YYMMDDHH24MISS')
  );

  -- Ensure uniqueness.
  WHILE EXISTS (SELECT 1 FROM public.orders WHERE order_number = v_order_number) LOOP
    v_order_number := v_order_number || '-' || substr(md5(random()::text), 1, 4);
  END LOOP;

  -- Insert order using the column set that actually exists on public.orders.
  INSERT INTO public.orders (
    order_number,
    status,
    subtotal,
    shipping,
    total,
    quote_id,
    client_id,
    salesperson_id,
    notes,
    metadata
  )
  VALUES (
    v_order_number,
    'pending',
    COALESCE(NEW.subtotal, NEW.total_value, 0),
    0,
    COALESCE(NEW.total_value, 0),
    NEW.id,
    NEW.client_id,
    NEW.created_by,
    NEW.notes,
    jsonb_build_object(
      'source',             COALESCE(NEW.source, 'manual'),
      'external_quote_id',  NEW.external_quote_id,
      'quote_number',       NEW.quote_number,
      'external_seller_id', NEW.external_seller_id,
      'client_name',        NEW.client_name,
      'client_email',       NEW.client_email,
      'client_phone',       NEW.client_phone
    )
  )
  RETURNING id INTO v_order_id;

  -- Copy items from the normalized quote_items table (not the JSONB blob).
  -- Uses only columns that exist on public.order_items.
  INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, gifts_item_id, color_name, sku)
  SELECT
    v_order_id,
    qi.product_name,
    qi.quantity,
    qi.unit_price,
    qi.gifts_item_id,
    qi.color_name,
    qi.sku
  FROM public.quote_items qi
  WHERE qi.quote_id = NEW.id;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_quote_from_webhook(p_external_quote_id text, p_quote_number text, p_title text, p_description text, p_client_name text, p_client_email text, p_client_phone text, p_seller_name text, p_external_seller_id text, p_status text, p_pipeline_status text, p_total_value numeric, p_subtotal numeric, p_discount_percent numeric, p_discount_amount numeric, p_items jsonb, p_valid_until timestamp with time zone, p_notes text, p_sent_at timestamp with time zone, p_approved_at timestamp with time zone, p_rejected_at timestamp with time zone, p_quote_created_at timestamp with time zone, p_sale_product_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      discount_amount, total_price, gifts_item_id, color_name, sku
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
      ),
      CASE WHEN it.item->>'gifts_item_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
           THEN (it.item->>'gifts_item_id')::uuid END,
      NULLIF(btrim(it.item->>'color_name'), ''),
      left(NULLIF(btrim(it.item->>'product_sku'), ''), 120)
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
$function$;

COMMIT;
