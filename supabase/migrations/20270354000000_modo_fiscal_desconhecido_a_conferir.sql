-- types-drift: pre-migration
-- Modo fiscal que o Champions nao conhece nao segura mais a aprovacao do credito.
--
-- Causa: a decisao do credito traz o modo fiscal como texto livre no contrato, e o pedido so aceita dois
-- valores. Com um terceiro, a decisao inteira falhava e o pedido ficava esperando credito.
--
-- 1. O valor desconhecido fica em orders.modo_fiscal_a_conferir, como veio, e modo_fiscal continua vazio. A
--    aprovacao, o sinal e o envio a Compras seguem normalmente.
-- 2. Quem responde pelo Financeiro no Champions e avisado; sem ninguem cadastrado, o administrador. A
--    resposta da porta diz ao Financeiro que o modo ficou a conferir.
-- 3. Quando o Financeiro manda um modo conhecido, o "a conferir" some.
-- 4. Recusa que chegou sem o motivo e completada pela segunda copia da decisao, como a aprovacao ja era.
--
-- Pedidos que ja existem nao mudam.
--
-- Rollback: recriar aplicar_decisao_credito, aplicar_modo_fiscal e private.tg_orders_so_o_financeiro_define de
-- 20270352000000, com o gatilho; DROP FUNCTION private.modo_fiscal_pedir_conferencia(uuid, text). A coluna
-- pode ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS modo_fiscal_a_conferir text;
COMMENT ON COLUMN public.orders.modo_fiscal_a_conferir IS 'Modo fiscal que o Financeiro mandou e o Champions nao conhece, como veio. Vazio quando modo_fiscal vale.';

CREATE OR REPLACE FUNCTION private.tg_orders_so_o_financeiro_define()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Pedido nasce antes da analise: nada disto vem de quem o cria.
    NEW.sinal_percentual := NULL; NEW.sinal_valor := NULL; NEW.modo_fiscal := NULL; NEW.modo_fiscal_versao := NULL;
    NEW.modo_fiscal_em := NULL; NEW.modo_fiscal_motivo := NULL; NEW.credit_refusal_reason := NULL;
    NEW.modo_fiscal_a_conferir := NULL;
  ELSIF auth.uid() IS NOT NULL THEN
    NEW.sinal_percentual := OLD.sinal_percentual; NEW.sinal_valor := OLD.sinal_valor;
    NEW.modo_fiscal := OLD.modo_fiscal; NEW.modo_fiscal_versao := OLD.modo_fiscal_versao;
    NEW.modo_fiscal_em := OLD.modo_fiscal_em; NEW.modo_fiscal_motivo := OLD.modo_fiscal_motivo;
    NEW.credit_refusal_reason := OLD.credit_refusal_reason; NEW.modo_fiscal_a_conferir := OLD.modo_fiscal_a_conferir;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_orders_so_o_financeiro_define ON public.orders;
CREATE TRIGGER trg_orders_so_o_financeiro_define
  BEFORE INSERT OR UPDATE OF sinal_percentual, sinal_valor, modo_fiscal, modo_fiscal_versao, modo_fiscal_em, modo_fiscal_motivo, modo_fiscal_a_conferir, credit_refusal_reason
  ON public.orders
  FOR EACH ROW EXECUTE FUNCTION private.tg_orders_so_o_financeiro_define();

CREATE OR REPLACE FUNCTION private.modo_fiscal_pedir_conferencia(p_order_id uuid, p_valor text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH financeiro AS (
    SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.area = 'financeiro' AND a.ativo
  )
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, metadata)
  SELECT u.user_id, 'modo_fiscal_a_conferir', 'Confira o modo fiscal do pedido ' || o.order_number,
         'O credito foi aprovado, mas o modo fiscal veio como "' || p_valor || '", que o Champions nao conhece. Defina de novo no Financeiro.',
         'financeiro', 'high', '/acompanhamento-pedidos/' || o.id, jsonb_build_object('order_id', o.id, 'recebido', p_valor)
    FROM public.orders o,
         LATERAL (SELECT f.user_id FROM financeiro f
                  UNION SELECT r.user_id FROM public.user_roles r WHERE r.role::text = 'admin' AND NOT EXISTS (SELECT 1 FROM financeiro)) u
   WHERE o.id = p_order_id
$$;

-- Igual a de 20270352000000, com o modo desconhecido separado e o motivo da recusa completado.
CREATE OR REPLACE FUNCTION public.aplicar_decisao_credito(p_order_id uuid, p_decisao text, p_limite numeric DEFAULT NULL::numeric, p_parcelas integer DEFAULT NULL::integer, p_parecer text DEFAULT NULL::text, p_sinal_percentual numeric DEFAULT NULL::numeric, p_sinal_valor numeric DEFAULT NULL::numeric, p_modo_fiscal text DEFAULT NULL::text, p_modo_fiscal_versao integer DEFAULT NULL::integer, p_motivo_recusa text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_order public.orders%ROWTYPE;
  v_email text;
  v_cliente text;
  v_itens integer := 0;
  -- Valor que o Champions nao conhece fica guardado como veio, para o Financeiro conferir. O credito segue.
  v_modo text := CASE WHEN private.modo_fiscal_nome(p_modo_fiscal) IS NOT NULL THEN p_modo_fiscal END;
  v_conferir text := CASE WHEN private.modo_fiscal_nome(p_modo_fiscal) IS NULL THEN left(NULLIF(btrim(p_modo_fiscal), ''), 100) END;
BEGIN
  IF p_decisao NOT IN ('aprovado', 'reprovado') THEN
    RAISE EXCEPTION 'decisao_invalida';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('status', 'pedido_nao_encontrado');
  END IF;

  IF v_order.credit_status <> 'aguardando_credito' THEN
    -- A mesma decisao chega pela porta e pelo barramento: a segunda completa o que a primeira nao trouxe.
    IF v_order.credit_status = 'aprovado' AND p_decisao = 'aprovado' THEN
      UPDATE public.orders
         SET sinal_percentual = COALESCE(sinal_percentual, p_sinal_percentual),
             sinal_valor = COALESCE(sinal_valor, p_sinal_valor),
             modo_fiscal = COALESCE(modo_fiscal, v_modo),
             modo_fiscal_versao = COALESCE(modo_fiscal_versao, CASE WHEN v_modo IS NOT NULL THEN COALESCE(p_modo_fiscal_versao, 1) END),
             modo_fiscal_em = COALESCE(modo_fiscal_em, CASE WHEN v_modo IS NOT NULL THEN now() END),
             modo_fiscal_a_conferir = CASE WHEN v_modo IS NULL THEN modo_fiscal_a_conferir END
       WHERE id = p_order_id
         AND ((sinal_percentual IS NULL AND p_sinal_percentual IS NOT NULL) OR (sinal_valor IS NULL AND p_sinal_valor IS NOT NULL)
              OR (modo_fiscal IS NULL AND v_modo IS NOT NULL));
    ELSIF v_order.credit_status = 'reprovado' AND p_decisao = 'reprovado' AND p_motivo_recusa IS NOT NULL THEN
      UPDATE public.orders SET credit_refusal_reason = p_motivo_recusa WHERE id = p_order_id AND credit_refusal_reason IS NULL;
    END IF;
    RETURN jsonb_build_object('status', 'ja_decidido', 'credit_status', v_order.credit_status);
  END IF;

  UPDATE public.orders
     SET credit_status = p_decisao,
         credit_limit_approved = p_limite,
         credit_max_installments = p_parcelas,
         credit_notes = left(p_parecer, 2000),
         credit_decided_at = now(),
         sinal_percentual = CASE WHEN p_decisao = 'aprovado' THEN p_sinal_percentual END,
         sinal_valor = CASE WHEN p_decisao = 'aprovado' THEN p_sinal_valor END,
         modo_fiscal = CASE WHEN p_decisao = 'aprovado' THEN v_modo END,
         modo_fiscal_versao = CASE WHEN p_decisao = 'aprovado' AND v_modo IS NOT NULL THEN COALESCE(p_modo_fiscal_versao, 1) END,
         modo_fiscal_em = CASE WHEN p_decisao = 'aprovado' AND v_modo IS NOT NULL THEN now() END,
         modo_fiscal_a_conferir = CASE WHEN p_decisao = 'aprovado' THEN v_conferir END,
         credit_refusal_reason = CASE WHEN p_decisao = 'reprovado' THEN p_motivo_recusa END,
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
        || COALESCE(' - sinal de ' || trim_scale(p_sinal_percentual) || '%', '')
        || COALESCE(' - ' || private.modo_fiscal_nome(v_modo), '')
      ELSE 'Credito reprovado pelo Financeiro' || COALESCE(': ' || left(p_parecer, 300), '')
    END
  );

  IF p_decisao = 'aprovado' AND v_conferir IS NOT NULL THEN
    PERFORM private.modo_fiscal_pedir_conferencia(p_order_id, v_conferir);
  END IF;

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

  RETURN jsonb_build_object('status', 'aplicado', 'credit_status', p_decisao, 'itens_supply', v_itens,
                            'modo_fiscal_a_conferir', p_decisao = 'aprovado' AND v_conferir IS NOT NULL);
END;
$function$;

-- Igual a de 20270352000000: um modo conhecido encerra a conferencia.
CREATE OR REPLACE FUNCTION public.aplicar_modo_fiscal(p_order_id uuid, p_modo_fiscal text, p_versao integer, p_motivo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
$$;

REVOKE ALL ON FUNCTION private.modo_fiscal_pedir_conferencia(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_orders_so_o_financeiro_define() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.aplicar_decisao_credito(uuid, text, numeric, integer, text, numeric, numeric, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.aplicar_modo_fiscal(uuid, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.modo_fiscal_pedir_conferencia(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.aplicar_decisao_credito(uuid, text, numeric, integer, text, numeric, numeric, text, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.aplicar_modo_fiscal(uuid, text, integer, text) TO service_role;

COMMIT;
