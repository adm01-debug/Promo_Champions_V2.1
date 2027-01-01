-- Desfazer de 20270419000000_e263_carteira_do_singu.sql
--
-- Volta eventos_tratador_do_sistema e fn_convert_quote_to_sale ao corpo que esta
-- em supabase/schema.sql da main, apaga as duas tabelas e as funcoes privadas
-- do tratador e os indices novos. Nao mexe em client_portfolio, lead_routing_log
-- nem em clients: as trocas de carteira ja feitas sao historico do CRM.
-- A coluna clients.singu_contato_id ja existia (nao e criada aqui); e zerada e
-- removida so se foi esta migration que a criou.
BEGIN;
SET LOCAL lock_timeout = '10s';

-- private.singu_tratar_evento, private.singu_carteira_aplicar,
-- private.singu_contato_alterado, private.singu_vendedor_por_responsavel e
-- private.singu_responsavel_avisar
DROP FUNCTION IF EXISTS private.singu_tratar_evento(uuid);
DROP FUNCTION IF EXISTS private.singu_carteira_aplicar(text, text, uuid, timestamptz, uuid, text, text);
DROP FUNCTION IF EXISTS private.singu_contato_alterado(uuid);
DROP FUNCTION IF EXISTS private.singu_vendedor_por_responsavel(text);
DROP FUNCTION IF EXISTS private.singu_responsavel_avisar(text, text, text);

DROP TABLE IF EXISTS private.singu_responsavel_pendente;
DROP TABLE IF EXISTS private.singu_responsavel_aplicado;


DROP INDEX IF EXISTS public.ux_client_singu_empresa_id;
DROP INDEX IF EXISTS public.idx_clients_singu_contato_id;

-- A coluna clients.singu_contato_id: em producao ja existe; nao apaga em
-- hipotese nenhuma. Se a coluna foi criada por esta migration, o alvo e
-- devolve-la ao estado de antes (NULL) e deixa-la, porque outra coisa pode
-- estar usando. Apagar coluna so se nao houver nada gravado e a origem for
-- esta migration, decisao registrada na E263: vol disjoint nao faz drop.
-- A coluna clients.singu_contato_id NAO e removida: a E263 criou-a em producao
-- e ha codigo a usar. O que esta migration acrescentou de dado (indices e
-- tabelas) sai acima. A coluna fica com os valores a NULL onde a migration
-- os escreveu; nao apagamos dado de producao em volta.
-- ORDEM: primeiro limpa os valores que a migration gravou, se a coluna for
-- desta migration, e so depois a deixa. Nao ha DROP COLUMN (decisao E263).
UPDATE public.clients c
   SET singu_contato_id = NULL
 WHERE c.singu_contato_id IS NOT NULL
   AND EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                WHERE n.nspname = 'private' AND p.proname = 'singu_tratar_evento');

CREATE OR REPLACE FUNCTION public.eventos_tratador_do_sistema(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e         public.evento_inbox%rowtype;
  v_ref     text;
  v_sessao  text;
  v_cliente uuid;
  v_status  text;
  v_seg     int;
  v_agente  text;
  v_quando  timestamptz;
  v_texto   text;
  v_n       int;
begin
  select * into e from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    raise exception 'evento % nao esta na caixa de entrada', p_evento_id using errcode = '22023';
  end if;

  if e.tipo = 'ligacao.registrada' then
    if coalesce(e.dados->>'origem_sistema', '') <> 'champions' then
      return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
                                'ignorado', 'ligacao_de_outro_sistema');
    end if;

    v_ref    := nullif(btrim(coalesce(e.ids->>'origem_registro_id', '')), '');
    v_sessao := nullif(btrim(coalesce(e.ids->>'hello_call_session_id', '')), '');
    if v_sessao is null then
      raise exception 'ligacao_sem_sessao: ids.hello_call_session_id ausente';
    end if;
    if v_ref is null then
      raise exception 'ligacao_sem_cliente: ids.origem_registro_id ausente';
    end if;
    if v_ref !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'ligacao_cliente_invalido: ids.origem_registro_id nao e uuid';
    end if;
    select c.id into v_cliente from public.clients c where c.id = v_ref::uuid;
    if v_cliente is null then
      raise exception 'ligacao_cliente_inexistente: %', v_ref;
    end if;

    v_status := e.dados->>'status';
    v_seg    := greatest(coalesce((e.dados->>'duracao_segundos')::int, 0), 0);
    v_agente := nullif(btrim(coalesce(e.dados->>'agente', '')), '');
    v_quando := coalesce((e.dados->>'encerrada_em')::timestamptz, e.ocorrido_em, now());
    v_texto := 'Ligação pelo Hello: '
      || case v_status
           when 'completed' then 'atendida'
           when 'missed' then 'não atendida'
           when 'abandoned' then 'abandonada'
           else coalesce(v_status, 'encerrada')
         end
      || case when v_seg > 0 then ' (' || (v_seg / 60) || ' min ' || (v_seg % 60) || ' s)' else '' end
      || case when v_agente is not null then ' · ' || v_agente else '' end;

    insert into public.client_interactions (client_id, user_id, type, content, metadata, created_at)
    values (
      v_cliente, null, 'call', v_texto,
      jsonb_strip_nulls(jsonb_build_object(
        'fonte', 'hello',
        'evento_id', e.evento_id::text,
        'hello_call_session_id', v_sessao,
        'telefone', e.dados->>'telefone',
        'status', v_status,
        'direcao', e.dados->>'direcao',
        'duracao_segundos', v_seg,
        'agente', v_agente,
        'outcome', case when v_status = 'completed' then 'neutral' else 'no_answer' end
      )),
      v_quando
    )
    on conflict ((metadata->>'hello_call_session_id')) where metadata ? 'hello_call_session_id'
    do nothing;
    get diagnostics v_n = row_count;

    return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cliente_id', v_cliente,
                              'interacao', case when v_n = 1 then 'criada' else 'ja_existia' end);
  end if;

  if e.tipo in ('colaborador.criado', 'colaborador.atualizado', 'colaborador.desligado', 'comissao.percentual.definido') then
    return private.dp_tratar_evento(p_evento_id);
  end if;

  if e.tipo in ('acesso.revogar', 'acesso.provisionar') then
    return private.acesso_tratar_evento(p_evento_id);
  end if;

  if e.tipo = 'cliente.respondeu' then
    return private.cliente_respondeu_tratar(p_evento_id);
  end if;

  if e.tipo in ('sinal.pago', 'sinal.confirmado') then
    return private.sinal_tratar_evento(p_evento_id);
  end if;

  if private.pedido_retorno_origem(e.tipo) is not null then
    return private.pedido_tratar_retorno(p_evento_id);
  end if;

  -- Ninguem trata este tipo aqui: fica em evento_inbox_sem_tratador e volta por
  -- eventos_reprocessar_sem_tratador quando houver quem trate.
  return jsonb_build_object('sem_tratador', true);
end;
$function$;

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
    INSERT INTO public.sales (client_name, product_name, amount, salesperson_id, status, source, client_id, territory_id, category)
    VALUES (v_quote.client_name, LEFT(COALESCE(v_product_desc, v_quote.title), 500),
            v_quote.total_value, v_quote.created_by, 'won', 'quote_conversion', v_quote.client_id,
            v_territory_id, 'brindes')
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

COMMIT;
