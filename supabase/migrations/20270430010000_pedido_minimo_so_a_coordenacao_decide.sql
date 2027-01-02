-- types-drift: pre-migration
-- Pedido abaixo do minimo: so o Coordenador Comercial ou a Coordenacao do Financeiro autoriza
-- (decisao do dono de 02/01/2027). Completa 20270331000000 e 20270335000000.
--
-- 1. Excecao do tipo 'pedido_minimo': o banco recusa decisao de qualquer outro papel, inclusive
--    admin e gestor. Frete, prazo e desconto nao mudam.
-- 2. Modo 'bloquear': converter em venda, enviar pela edge ou confirmar por integracao cria a
--    solicitacao sozinho (uma pendente por orcamento) e o pedido espera.
-- 3. Aviso aos dois papeis; admin e gestor so quando nenhum dos dois tem outra pessoa.
-- 4. 'bloquear' so e gravado quando alguem tem um dos dois papeis.
--
-- Nao troca o modo (segue 'avisar' em producao) e nao da papel a ninguem.
--
-- Desfazer: `supabase/volta/20270430010000_pedido_minimo_so_a_coordenacao_decide.volta.sql`.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ apoio
CREATE OR REPLACE FUNCTION public.pode_decidir_pedido_minimo()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles r
                  WHERE r.user_id = auth.uid()
                    AND r.role::text IN ('coordenador_comercial', 'coordenador_financeiro'))
$$;

COMMENT ON FUNCTION public.pode_decidir_pedido_minimo() IS
  'Decisao de 02/01/2027: pedido abaixo do minimo so passa com o Coordenador Comercial ou a Coordenacao do Financeiro.';

-- Devolve true quando ha uma solicitacao esperando decisao (a que ja existia ou a criada agora).
-- Quem pede e a pessoa logada; sem usuario (edge, integracao), o vendedor do orcamento.
CREATE OR REPLACE FUNCTION private.pedido_minimo_solicitar(p_quote_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  BEGIN
    INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por)
    SELECT 'pedido_minimo', q.id,
           'Pedido automático: abaixo do mínimo e o vendedor ainda não informou o motivo.',
           COALESCE(auth.uid(), s.auth_user_id)
      FROM public.quotes q
      LEFT JOIN public.salespeople s ON s.id = q.created_by
     WHERE q.id = p_quote_id
       AND NOT EXISTS (SELECT 1 FROM public.comercial_excecao e
                        WHERE e.tipo = 'pedido_minimo' AND e.referencia_id = q.id
                          AND COALESCE(e.decisao, 'pendente') = 'pendente');
  EXCEPTION WHEN unique_violation OR check_violation OR no_data_found THEN
    -- Sem valor fechado, ja confirmado ou pedido ao mesmo tempo: nunca derruba quem chamou.
    RAISE WARNING 'pedido_minimo_solicitar(%): %', p_quote_id, SQLERRM;
  END;
  RETURN EXISTS (SELECT 1 FROM public.comercial_excecao e
                  WHERE e.tipo = 'pedido_minimo' AND e.referencia_id = p_quote_id
                    AND COALESCE(e.decisao, 'pendente') = 'pendente');
END;
$$;
CREATE OR REPLACE FUNCTION private.pedido_minimo_avisar(
  p_menos uuid, p_titulo text, p_texto text, p_url text, p_rotulo text, p_metadata jsonb
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.notifications
    (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT DISTINCT r.user_id, 'excecao_pedido_minimo', p_titulo, p_texto,
         'approval', 'high', p_url, p_rotulo, p_metadata
    FROM public.user_roles r
   WHERE r.user_id IS DISTINCT FROM p_menos
     AND (r.role::text IN ('coordenador_comercial', 'coordenador_financeiro')
          OR (r.role::text IN ('admin', 'manager')
              AND NOT EXISTS (SELECT 1 FROM public.user_roles c
                               WHERE c.role::text IN ('coordenador_comercial', 'coordenador_financeiro')
                                 AND c.user_id IS DISTINCT FROM p_menos)))
$$;

-- A Coordenacao do Financeiro alcanca so as excecoes de pedido minimo. Quem decide de fato e
-- o gatilho: admin e gestor continuam alcancando a linha, mas nao a decidem.
DROP POLICY IF EXISTS comercial_excecao_minimo_select ON public.comercial_excecao;
CREATE POLICY comercial_excecao_minimo_select ON public.comercial_excecao
  FOR SELECT TO authenticated
  USING (tipo = 'pedido_minimo' AND public.pode_decidir_pedido_minimo());

DROP POLICY IF EXISTS comercial_excecao_minimo_update ON public.comercial_excecao;
CREATE POLICY comercial_excecao_minimo_update ON public.comercial_excecao
  FOR UPDATE TO authenticated
  USING (tipo = 'pedido_minimo' AND public.pode_decidir_pedido_minimo())
  WITH CHECK (tipo = 'pedido_minimo' AND public.pode_decidir_pedido_minimo());

-- ------------------------------------------------------------------ a excecao
CREATE OR REPLACE FUNCTION private.tg_excecao_pedido_minimo_confere()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q public.quotes%ROWTYPE;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF 'pedido_minimo' NOT IN (OLD.tipo, NEW.tipo) THEN
      RETURN NEW;
    END IF;
    IF (NEW.tipo, NEW.referencia_id, NEW.valor_referencia, NEW.solicitado_por)
       IS DISTINCT FROM (OLD.tipo, OLD.referencia_id, OLD.valor_referencia, OLD.solicitado_por) THEN
      RAISE EXCEPTION '[EXCECAO_NAO_MUDA] A excecao vale para o orcamento e o valor em que foi pedida.'
        USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.decisao IS DISTINCT FROM OLD.decisao AND OLD.solicitado_por = auth.uid() THEN
      RAISE EXCEPTION '[NAO_DECIDE_O_PROPRIO] Quem pediu a excecao nao pode decidir.'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.decisao IS DISTINCT FROM OLD.decisao AND NOT public.pode_decidir_pedido_minimo() THEN
      RAISE EXCEPTION '[SO_COORDENACAO_DECIDE] Pedido abaixo do minimo so e decidido pelo %.'
        , 'Coordenador Comercial ou pela Coordenacao do Financeiro'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.tipo <> 'pedido_minimo' THEN
    RETURN NEW;
  END IF;
  -- Gente logada so cria pendente (policy de insert); sem usuario, vale a mesma regra.
  IF auth.uid() IS NULL AND COALESCE(NEW.decisao, 'pendente') <> 'pendente' THEN
    RAISE EXCEPTION '[SO_COORDENACAO_DECIDE] A excecao de pedido minimo nasce pendente.'
      USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_q FROM public.quotes WHERE id = NEW.referencia_id;
  -- Orcamento de outro vendedor responde igual a orcamento inexistente.
  IF v_q.id IS NULL
     OR (auth.uid() IS NOT NULL
         AND NOT (public.pode_aprovar_comercial()
                  OR COALESCE(v_q.created_by = public.get_current_salesperson_id(), false))) THEN
    RAISE EXCEPTION '[ORCAMENTO_NAO_ENCONTRADO] Orcamento nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF char_length(btrim(COALESCE(NEW.motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Explique por que este orcamento sai abaixo do minimo.'
      USING ERRCODE = 'check_violation';
  END IF;
  -- Convertido com o pedido ainda esperando (integracao) continua podendo pedir. Dentro do
  -- gatilho do pedido (profundidade 2) a linha que espera ainda nao esta gravada.
  IF (v_q.status = 'converted' AND pg_trigger_depth() < 2
      AND NOT EXISTS (SELECT 1 FROM public.orders o
                       WHERE o.quote_id = v_q.id AND o.status = 'pending'))
     OR EXISTS (SELECT 1 FROM public.orders o
                 WHERE o.quote_id = v_q.id
                   AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')) THEN
    RAISE EXCEPTION '[ORCAMENTO_FORA_DE_FASE] Este orcamento ja virou pedido confirmado.'
      USING ERRCODE = 'check_violation';
  END IF;
  NEW.valor_referencia := private.valor_em_reais(v_q.total_value, v_q.currency, v_q.exchange_rate);
  IF NEW.valor_referencia <= 0 THEN
    RAISE EXCEPTION '[ORCAMENTO_SEM_VALOR] Feche o valor do orcamento antes de pedir a excecao.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------ orcamento, envio e pedido
CREATE OR REPLACE FUNCTION private.tg_quotes_pedido_minimo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_param record;
  v_valor numeric := private.valor_em_reais(NEW.total_value, NEW.currency, NEW.exchange_rate);
  v_antes numeric;
BEGIN
  IF auth.uid() IS NULL OR NEW.status NOT IN ('sent', 'approved', 'accepted', 'won', 'converted') THEN
    RETURN NEW;
  END IF;
  -- Toda passagem de situacao e toda mudanca de valor; editar outro campo nao confere.
  IF TG_OP = 'UPDATE' THEN
    v_antes := private.valor_em_reais(OLD.total_value, OLD.currency, OLD.exchange_rate);
    IF NEW.status IS NOT DISTINCT FROM OLD.status AND v_valor = v_antes THEN
      RETURN NEW;
    END IF;
    -- Aprovado que vira pedido: quem confere e o pedido (tg_orders_pedido_minimo), e o que ja
    -- estava confirmado nao muda. Depois de convertido, subir o valor nao pede nada.
    IF NEW.status = 'converted'
       AND OLD.status IN ('approved', 'accepted', 'won', 'converted')
       AND v_valor >= v_antes THEN
      RETURN NEW;
    END IF;
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  IF v_param.pedido_minimo_modo = 'bloquear'
     AND v_valor < v_param.pedido_minimo
     AND NOT private.pedido_minimo_liberado(NEW.id, v_valor) THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, so com excecao aprovada pelo Coordenador Comercial ou pela Coordenacao do Financeiro.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.orcamento_preparar_envio(p_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q         public.quotes%ROWTYPE;
  v_param     record;
  v_valor     numeric;
  v_abaixo    boolean;
  v_bloqueado boolean;
  v_hoje      date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_teto      date;
BEGIN
  SELECT * INTO v_q FROM public.quotes WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  v_valor := private.valor_em_reais(v_q.total_value, v_q.currency, v_q.exchange_rate);
  v_abaixo := v_valor < v_param.pedido_minimo;
  v_bloqueado := v_abaixo
                 AND v_param.pedido_minimo_modo = 'bloquear'
                 AND NOT private.pedido_minimo_liberado(p_quote_id, v_valor);

  IF v_q.status IN ('draft', 'expired', 'rejected') AND NOT v_bloqueado THEN
    v_teto := v_hoje + v_param.validade_dias;
    IF v_q.valid_until IS NULL OR v_q.valid_until > v_teto OR v_q.valid_until < v_hoje THEN
      UPDATE public.quotes SET valid_until = v_teto WHERE id = p_quote_id;
      v_q.valid_until := v_teto;
    END IF;
  END IF;

  IF v_bloqueado THEN
    PERFORM private.pedido_minimo_solicitar(p_quote_id);
  END IF;

  RETURN jsonb_build_object(
    'valid_until', v_q.valid_until,
    'pedido_minimo', v_param.pedido_minimo,
    'abaixo_do_minimo', v_abaixo,
    'bloqueado', v_bloqueado
  );
END;
$$;

CREATE OR REPLACE FUNCTION private.tg_orders_pedido_minimo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c_formalizado constant text[] := ARRAY['confirmed', 'preparing', 'shipped', 'delivered'];
  v_param record;
  v_moeda text;
  v_taxa  numeric;
  v_valor numeric;
  v_texto text;
BEGIN
  IF NEW.status IS NULL OR NOT (NEW.status = ANY (c_formalizado)) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = ANY (c_formalizado) THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  SELECT q.currency, q.exchange_rate INTO v_moeda, v_taxa FROM public.quotes q WHERE q.id = NEW.quote_id;
  v_valor := private.valor_em_reais(NEW.total, v_moeda, v_taxa);
  IF v_param.pedido_minimo IS NULL
     OR v_valor >= v_param.pedido_minimo
     OR private.pedido_minimo_liberado(NEW.quote_id, v_valor) THEN
    RETURN NEW;
  END IF;

  IF v_param.pedido_minimo_modo = 'bloquear' AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, o pedido so e confirmado com excecao aprovada pelo Coordenador Comercial ou pela Coordenacao do Financeiro.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;

  v_texto := 'Pedido ' || COALESCE(NEW.order_number, NEW.id::text) || ' de R$ '
             || replace(to_char(v_valor, 'FM999999999990.00'), '.', ',');
  IF v_param.pedido_minimo_modo = 'bloquear' THEN
    -- Integracao: segura em vez de recusar, para nao perder o pedido.
    NEW.status := CASE WHEN TG_OP = 'UPDATE' THEN OLD.status ELSE 'pending' END;
    PERFORM private.pedido_minimo_solicitar(NEW.quote_id);
    PERFORM private.pedido_minimo_avisar(NULL, 'Pedido abaixo do minimo aguardando excecao', v_texto,
      '/acompanhamento-pedidos/' || NEW.id, 'Ver pedido',
      jsonb_build_object('order_id', NEW.id, 'quote_id', NEW.quote_id, 'segurado', true));
  ELSE
    PERFORM private.pedido_minimo_avisar(auth.uid(), 'Pedido confirmado abaixo do minimo', v_texto,
      '/acompanhamento-pedidos/' || NEW.id, 'Ver pedido',
      jsonb_build_object('order_id', NEW.id, 'quote_id', NEW.quote_id, 'segurado', false));
  END IF;
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------ conversao em venda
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
  v_vend_carteira uuid;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = _quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento n?o encontrado' USING ERRCODE = 'P0002';
  END IF;


  -- E263: o vendedor do pedido e o da CARTA (carteira ativa do cliente), venha o
  -- pedido de qualquer site, inclusive Sicoob. So o created_by do orcamento nao e
  -- dono do pedido: quem manda e o responsavel definido no Singu.
  SELECT cp.salesperson_id INTO v_vend_carteira
    FROM public.client_portfolio cp
   WHERE cp.client_id = v_quote.client_id
     AND cp.is_active IS TRUE
     AND cp.deleted_at IS NULL
   ORDER BY cp.assigned_at DESC, cp.id DESC
   LIMIT 1;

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

  -- Abaixo do minimo no modo 'bloquear': pede a autorizacao e para aqui, antes de criar
  -- venda ou pedido. Sem como registrar a solicitacao, segue e o gatilho do pedido recusa.
  IF EXISTS (SELECT 1 FROM public.comercial_parametro_orcamento_vigente() p
              WHERE p.pedido_minimo_modo = 'bloquear'
                AND private.valor_em_reais(v_quote.total_value, v_quote.currency, v_quote.exchange_rate)
                    < p.pedido_minimo)
     AND NOT private.pedido_minimo_liberado(
           _quote_id, private.valor_em_reais(v_quote.total_value, v_quote.currency, v_quote.exchange_rate))
     AND NOT EXISTS (SELECT 1 FROM public.orders o
                      WHERE o.quote_id = _quote_id
                        AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered'))
     AND private.pedido_minimo_solicitar(_quote_id) THEN
    RETURN jsonb_build_object('aguardando_autorizacao', true, 'sale_id', NULL, 'order_id', NULL,
      'order_number', NULL, 'idempotent', false);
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
           salesperson_id = COALESCE(v_vend_carteira, salesperson_id, v_quote.created_by),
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
          _quote_id, v_quote.client_id, COALESCE(v_vend_carteira, v_quote.created_by), v_caller, v_quote.notes,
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

-- ------------------------------------------------------------------ parametro
CREATE OR REPLACE FUNCTION public.comercial_parametro_orcamento_definir(
  p_validade_dias integer,
  p_pedido_minimo numeric,
  p_pedido_minimo_modo text,
  p_motivo text DEFAULT NULL,
  p_alteracao_aprovacao_horas integer DEFAULT NULL,
  p_alteracao_aprovacao_modo text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  IF p_pedido_minimo_modo = 'bloquear'
     AND NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.role::text IN ('coordenador_comercial', 'coordenador_financeiro')) THEN
    RAISE EXCEPTION '[SEM_QUEM_DECIDA] Antes de barrar, de o papel de Coordenador Comercial ou de Coordenacao do Financeiro a alguem.'
      USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO public.comercial_parametro_orcamento
    (validade_dias, pedido_minimo, pedido_minimo_modo, motivo, criado_por,
     alteracao_aprovacao_horas, alteracao_aprovacao_modo)
  SELECT p_validade_dias, p_pedido_minimo, p_pedido_minimo_modo,
         NULLIF(btrim(COALESCE(p_motivo, '')), ''), auth.uid(),
         COALESCE(p_alteracao_aprovacao_horas, v.alteracao_aprovacao_horas, 4),
         COALESCE(p_alteracao_aprovacao_modo, v.alteracao_aprovacao_modo, 'avisar')
    FROM (SELECT 1) um
    LEFT JOIN public.comercial_parametro_orcamento_vigente() v ON true;
END;
$$;

-- ------------------------------------------------------------------ a fila de quem decide
-- A lista de quem decide. A Coordenacao do Financeiro nao le orcamento nem cliente pela RLS,
-- entao numero, cliente e valor saem daqui. Admin e gestor veem, sem decidir.
CREATE OR REPLACE FUNCTION public.pedido_minimo_fila()
RETURNS TABLE (id uuid, quote_id uuid, numero text, cliente text, valor numeric, motivo text,
               decisao text, observacao text, created_at timestamptz, decidido_em timestamptz,
               pode_decidir boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  v_decide boolean := public.pode_decidir_pedido_minimo();
BEGIN
  IF NOT (v_decide OR COALESCE(public.pode_aprovar_comercial(), false)) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT e.id, e.referencia_id,
           COALESCE(NULLIF(btrim(q.quote_number), ''), q.title)::text,
           q.client_name::text, e.valor_referencia, e.motivo,
           COALESCE(e.decisao, 'pendente'), e.observacao, e.created_at, e.decidido_em,
           v_decide AND COALESCE(e.decisao, 'pendente') = 'pendente'
             AND e.solicitado_por IS DISTINCT FROM auth.uid()
      FROM public.comercial_excecao e
      LEFT JOIN public.quotes q ON q.id = e.referencia_id
     WHERE e.tipo = 'pedido_minimo'
     ORDER BY (COALESCE(e.decisao, 'pendente') = 'pendente') DESC, e.created_at DESC
     LIMIT 100;
END;
$$;

REVOKE ALL ON FUNCTION public.pode_decidir_pedido_minimo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_decidir_pedido_minimo() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.pedido_minimo_fila() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedido_minimo_fila() TO authenticated;
REVOKE ALL ON FUNCTION private.pedido_minimo_solicitar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_minimo_avisar(uuid, text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_excecao_pedido_minimo_confere() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_orders_pedido_minimo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_quotes_pedido_minimo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orcamento_preparar_envio(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.orcamento_preparar_envio(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text, integer, text) TO authenticated;
REVOKE ALL ON FUNCTION public.fn_convert_quote_to_sale(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_convert_quote_to_sale(uuid) TO authenticated, service_role;

COMMIT;
