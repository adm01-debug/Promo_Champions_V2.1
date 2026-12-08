-- Venda vinda de orcamento passa a nascer com territory_id.
--
-- CAUSA
-- public.fn_convert_quote_to_sale e o segundo caminho de criacao de venda (o
-- primeiro e o formulario, src/services/salesService.ts). O INSERT dela em
-- public.sales nunca preencheu `territory_id`
-- (20261208450000_quote_to_sale_audit_failure_visivel.sql:88-91). Desde
-- 20261208541000 o vinculo do territorio E o territory_id: o gatilho
-- tr_territory_conquest -> private.handle_territory_conquest retorna cedo
-- quando ele e NULL, e private.sincronizar_territorio tambem. Resultado: toda
-- venda fechada a partir de orcamento aprovado nao conquista territorio
-- nenhum, e o mapa de territorios nao se mexe.
--
-- CONSERTO
-- A funcao resolve o territorio pelo item de MAIOR VALOR do orcamento, na
-- mesma ordem que a tela usa (src/components/sales/territorioDaVenda.ts):
-- primeiro o territorio cujo nome bate com o nome do produto do item, depois
-- o territorio cujo nome bate com a categoria desse produto. Nao achou nada,
-- `territory_id` fica NULL e o comportamento e o de hoje — nenhuma venda deixa
-- de ser criada por falta de territorio.
--
-- O que NAO muda: nenhuma tabela, coluna, grant ou policy. So o corpo da
-- funcao (CREATE OR REPLACE preserva privilegios). O resto do corpo e a
-- definicao vigente em producao (20261208450000), copiada sem alteracao.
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
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] SessÃ£o invÃ¡lida ou expirada' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = _quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] OrÃ§amento nÃ£o encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF v_quote.sale_id IS NOT NULL THEN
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
      RAISE EXCEPTION '[FORBIDDEN] VocÃª nÃ£o tem permissÃ£o para converter este orÃ§amento' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF v_quote.status NOT IN ('accepted','approved','won') THEN
    RAISE EXCEPTION '[INVALID_STATUS] OrÃ§amento precisa estar aprovado/aceito. Status atual: %', v_quote.status USING ERRCODE = '22023';
  END IF;

  IF v_quote.total_value IS NULL OR v_quote.total_value < 0 THEN
    RAISE EXCEPTION '[INVALID_TOTAL] Valor total do orÃ§amento invÃ¡lido' USING ERRCODE = '22023';
  END IF;

  SELECT COUNT(*), COALESCE(SUM(total_price), 0)::numeric(15,2)
    INTO v_item_count, v_items_total FROM public.quote_items WHERE quote_id = _quote_id;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION '[EMPTY_ITEMS] OrÃ§amento sem itens nÃ£o pode virar venda' USING ERRCODE = '22023';
  END IF;

  IF ABS(v_items_total - v_quote.total_value) > 0.02 THEN
    RAISE EXCEPTION '[TOTAL_MISMATCH] Total do orÃ§amento (%) nÃ£o bate com a soma dos itens (%)',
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

  INSERT INTO public.sales (client_name, product_name, amount, salesperson_id, status, source, client_id, territory_id)
  VALUES (v_quote.client_name, LEFT(COALESCE(v_product_desc, v_quote.title), 500),
          v_quote.total_value, v_quote.created_by, 'won', 'quote_conversion', v_quote.client_id,
          v_territory_id)
  RETURNING id INTO v_sale_id;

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
    INSERT INTO public.order_items (order_id, product_name, quantity, unit_price)
    SELECT v_order_id, product_name, quantity, unit_price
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
