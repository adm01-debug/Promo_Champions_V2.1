-- Volta da 20270372500000_item_sem_valor_nao_vira_pedido.
-- Restaura os corpos de funcao que estavam em producao antes dela, extraidos do
-- supabase/schema.sql da main (retrato do banco). Nenhuma tabela criada por ela e
-- derrubada aqui: as colunas (quotes.aprovacao_em_espera, quotes.provas_superadas,
-- order_items.cortesia) e o indice colaborador_dp_trilha_por_pessoa ficam, sem uso.
-- Os gatilhos voltam ao comportamento anterior pela propria funcao de gatilho.
\set ON_ERROR_STOP on
BEGIN;

CREATE OR REPLACE FUNCTION private.item_a_confirmar(x jsonb)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT CASE
      WHEN x->>'gifts_tipo' = 'frete' THEN NULL
      WHEN COALESCE(NULLIF(btrim(x->>'valor_situacao'), ''), 'confirmado') <> 'confirmado'
        THEN COALESCE(NULLIF(btrim(x->>'a_confirmar_motivo'), ''), CASE WHEN v.valor > 0 THEN 'falta_confirmar' ELSE 'sem_valor' END)
      WHEN v.valor > 0 THEN NULL
      WHEN x->'cortesia' = 'true'::jsonb AND length(btrim(COALESCE(x->>'cortesia_motivo', ''))) >= 3 THEN NULL
      ELSE 'sem_valor' END
    FROM (SELECT CASE WHEN x->>'unit_price' ~ '^[0-9]+(\.[0-9]+)?$' THEN (x->>'unit_price')::numeric ELSE 0 END AS valor) v
$function$;

CREATE OR REPLACE FUNCTION private.itens_marcas_do_valor(p_itens jsonb, p_do_gifts boolean)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT COALESCE(jsonb_agg(m.marca ORDER BY m.marca), '[]')
    FROM (SELECT jsonb_build_array(COALESCE(i.x->>'gifts_item_id', i.x->>'product_name'), i.x->>'valor_situacao', i.x->>'a_confirmar_motivo', i.x->>'gifts_tipo', private.item_a_confirmar(i.x) IS NOT NULL) AS marca
            FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_itens) = 'array' THEN p_itens ELSE '[]' END) i(x)
           WHERE jsonb_typeof(i.x) = 'object'
             -- tipo "frete" tambem dispensa o valor, e tambem so vem do Gifts
             AND (i.x->>'valor_situacao' IS NOT NULL OR i.x->>'a_confirmar_motivo' IS NOT NULL OR i.x->>'gifts_tipo' IS NOT NULL OR (p_do_gifts AND private.item_a_confirmar(i.x) IS NOT NULL))) m
$function$;

CREATE OR REPLACE FUNCTION private.orcamento_itens_a_confirmar(q quotes)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH linhas AS (
    SELECT i.x FROM jsonb_array_elements(CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]' END) i(x) WHERE jsonb_typeof(i.x) = 'object'
    UNION ALL
    -- Orcamento feito aqui: o pedido copia de quote_items. No do Gifts elas sao regravadas depois, a partir de items.
    SELECT jsonb_build_object('product_name', qi.product_name, 'unit_price', qi.unit_price) FROM public.quote_items qi
     WHERE qi.quote_id = q.id AND q.external_quote_id IS NULL AND qi.unit_price <= 0
       AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]' END) j(y)
                        WHERE j.y->>'product_name' = qi.product_name AND private.item_a_confirmar(j.y || jsonb_build_object('unit_price', 0)) IS NULL)
  )
  SELECT COALESCE(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('gifts_item_id', l.x->'gifts_item_id', 'item', l.x->'product_name',
                    'motivo', private.item_a_confirmar(l.x), 'texto', left(NULLIF(btrim(l.x->>'a_confirmar_texto'), ''), 200)))), '[]')
    FROM linhas l WHERE private.item_a_confirmar(l.x) IS NOT NULL
$function$;

CREATE OR REPLACE FUNCTION private.orcamento_retrato(q quotes)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH linhas AS (
    SELECT jsonb_agg(l.x ORDER BY l.x) AS x
      FROM (SELECT jsonb_build_array(i.product_name, i.quantity, i.unit_price, i.gifts_item_id, i.color_name, i.sku, COALESCE(i.discount_amount, 0)) AS x FROM public.quote_items i WHERE i.quote_id = q.id) l
  ), itens AS (
    SELECT jsonb_agg(l.x ORDER BY l.x) AS x
      FROM (SELECT jsonb_build_array(i.x->>'product_name', trim_scale(CASE WHEN i.x->>'quantity' ~ '^[0-9]+(\.[0-9]+)?$' THEN (i.x->>'quantity')::numeric END),
                     trim_scale(CASE WHEN i.x->>'unit_price' ~ '^[0-9]+(\.[0-9]+)?$' THEN (i.x->>'unit_price')::numeric ELSE 0 END), i.x->>'gifts_item_id', i.x->>'color_name', i.x->>'product_sku') AS x
              FROM jsonb_array_elements(CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]' END) i(x) WHERE jsonb_typeof(i.x) = 'object') l
  )
  SELECT md5(jsonb_build_array(q.total_value, q.subtotal, trim_scale(COALESCE(q.discount_percent, 0)), COALESCE(q.discount_amount, 0), q.currency, q.exchange_rate, linhas.x,
                               CASE WHEN q.external_quote_id IS NOT NULL OR linhas.x IS NULL THEN itens.x END)::text) FROM linhas, itens
$function$;

CREATE OR REPLACE FUNCTION private.tg_order_items_valor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cand jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() THEN
      NEW.cortesia := OLD.cortesia;
    END IF;
  ELSE
    IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() THEN
      NEW.cortesia := false;
    END IF;
    IF NEW.unit_price <= 0 AND NOT NEW.cortesia THEN
      v_cand := public.fn_itens_do_orcamento_para_item(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.gifts_item_id);
      NEW.cortesia := COALESCE(jsonb_array_length(v_cand) = 1 AND v_cand->0->'cortesia' = 'true'::jsonb AND private.item_a_confirmar(v_cand->0) IS NULL, false);
      -- Orcamento feito aqui: a mesma regra de private.orcamento_itens_a_confirmar, que olha so o nome.
      NEW.cortesia := NEW.cortesia OR EXISTS (SELECT 1 FROM public.orders o JOIN public.quotes q ON q.id = o.quote_id AND q.external_quote_id IS NULL,
             jsonb_array_elements(CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]' END) i(x)
        WHERE o.id = NEW.order_id AND i.x->>'product_name' = NEW.product_name AND i.x->'cortesia' = 'true'::jsonb AND private.item_a_confirmar(i.x || '{"unit_price": 0}') IS NULL);
    END IF;
  END IF;
  IF COALESCE(NEW.unit_price, 0) <= 0 AND NOT NEW.eh_frete AND NOT NEW.cortesia THEN
    RAISE EXCEPTION '[ITEM_SEM_VALOR] O item % esta sem valor. Confirme o preco, ou peca a gestao para marcar como cortesia.', NEW.product_name USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.tg_quotes_avisa_valor_pendente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_nome  text := COALESCE(NEW.quote_number, NEW.title);
  v_vend  uuid := (SELECT s.auth_user_id FROM public.salespeople s WHERE s.id = NEW.created_by AND s.is_active);
  v_itens text;
BEGIN
  IF NEW.aprovacao_em_espera IS NOT DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.aprovacao_em_espera END) THEN
    -- Feito aqui e nada mais falta (a gestao marcou a cortesia): a aprovacao se completa. No do Gifts, quem completa e a porta dele.
    IF NEW.aprovacao_em_espera IS NOT NULL AND NEW.external_quote_id IS NULL AND NEW.status = 'sent' AND private.orcamento_itens_a_confirmar(NEW) = '[]'::jsonb THEN
      UPDATE public.quotes SET status = NEW.aprovacao_em_espera->>'status', approved_at = now(), approved_by = NULLIF(NEW.aprovacao_em_espera->>'por', '')::uuid WHERE id = NEW.id;
    END IF;
    RETURN NULL;
  END IF;
  IF NEW.aprovacao_em_espera IS NULL THEN
    IF NEW.status = 'sent' AND v_vend IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      VALUES (v_vend, 'orcamento_valor_mudou', 'sales', 'high', 'O orcamento mudou: o cliente precisa aprovar de novo',
              NEW.client_name || ', orcamento ' || v_nome || '. A aprovacao anterior era de outro valor ou de outros itens.', '/orcamentos', jsonb_build_object('quote_id', NEW.id));
    END IF;
    RETURN NULL;
  END IF;

  SELECT string_agg(DISTINCT i->>'item', ', ') INTO v_itens FROM jsonb_array_elements(NEW.aprovacao_em_espera->'itens') i;
  WITH compras AS (
    SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.area = 'compras' AND a.ativo
  ), falta AS (
    SELECT bool_or(i->>'motivo' = 'custo_subiu') AS vendedor, bool_or(i->>'motivo' <> 'custo_subiu') AS compras FROM jsonb_array_elements(NEW.aprovacao_em_espera->'itens') i
  )
  INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
  SELECT u.user_id, 'orcamento_aguarda_valor', 'approval', 'high', u.titulo, NEW.client_name || ', orcamento ' || v_nome || ': ' || left(v_itens, 300), '/orcamentos',
         jsonb_build_object('quote_id', NEW.id)
    FROM (SELECT v_vend AS user_id, CASE WHEN f.vendedor THEN 'O cliente aprovou, mas o custo subiu: reveja o preco' ELSE 'O cliente aprovou: o pedido espera Compras confirmar o valor' END AS titulo FROM falta f
          UNION ALL SELECT c.user_id, 'Confirme o valor: o cliente ja aprovou' FROM compras c, falta f WHERE f.compras AND c.user_id IS DISTINCT FROM v_vend
          UNION ALL SELECT r.user_id, 'O cliente aprovou, e falta quem confirme o valor' FROM public.user_roles r, falta f
                     WHERE r.role::text = 'admin' AND f.compras AND NOT EXISTS (SELECT 1 FROM compras) AND r.user_id IS DISTINCT FROM v_vend) u
   WHERE u.user_id IS NOT NULL AND NOT NEW.eh_teste;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION private.tg_quotes_item_sem_valor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c_aprovados constant text[] := ARRAY['approved', 'accepted', 'won', 'converted'];
  v_espera jsonb;
  v_caiu   boolean := false;
BEGIN
  -- Cortesia e decisao da gestao. O Gifts chega sem usuario logado.
  IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() AND EXISTS (
       SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(NEW.items) = 'array' THEN NEW.items ELSE '[]' END) n(x)
        WHERE n.x->'cortesia' = 'true'::jsonb
          AND NOT (TG_OP = 'UPDATE' AND COALESCE(OLD.items, '[]') @> jsonb_build_array(n.x))) THEN
    RAISE EXCEPTION '[CORTESIA_SO_GESTAO] So a gestao marca um item como cortesia.' USING ERRCODE = '42501';
  END IF;
  IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() AND (
       CASE WHEN TG_OP = 'INSERT' THEN private.itens_marcas_do_valor(NEW.items, false) <> '[]'::jsonb
            ELSE (OLD.external_quote_id IS NOT NULL AND NEW.external_quote_id IS DISTINCT FROM OLD.external_quote_id)
              OR private.itens_marcas_do_valor(NEW.items, OLD.external_quote_id IS NOT NULL) <> private.itens_marcas_do_valor(OLD.items, OLD.external_quote_id IS NOT NULL) END) THEN
    RAISE EXCEPTION '[CONFIRMACAO_SO_GESTAO] So Compras, pelo Gifts, ou a gestao confirma o valor de um item.' USING ERRCODE = '42501';
  END IF;

  NEW.provas_superadas := CASE WHEN TG_OP = 'UPDATE' THEN OLD.provas_superadas ELSE '{}' END;
  NEW.aprovacao_em_espera := CASE WHEN TG_OP = 'UPDATE' THEN OLD.aprovacao_em_espera END;
  IF NEW.aprovacao_em_espera IS NOT NULL THEN
    IF NEW.total_value IS DISTINCT FROM OLD.total_value THEN
      v_caiu := true;
    ELSIF NEW.status = 'expired' AND auth.uid() IS NULL THEN
      NEW.status := OLD.status;
    ELSIF NEW.status = ANY (c_aprovados) AND NEW.approval_evidence_id IS NOT DISTINCT FROM OLD.approval_evidence_id THEN
      -- A mesma aprovacao tenta se completar: so vale se o orcamento ainda for o que o cliente viu.
      v_caiu := OLD.aprovacao_em_espera->>'retrato' IS DISTINCT FROM private.orcamento_retrato(NEW);
      IF NOT v_caiu THEN
        IF private.orcamento_itens_a_confirmar(NEW) = '[]'::jsonb THEN
          NEW.aprovacao_em_espera := NULL;
        ELSE
          NEW.status := 'sent';
          NEW.approved_at := NULL;
          NEW.approved_by := NULL;
        END IF;
        RETURN NEW;
      END IF;
    ELSIF NEW.status <> ALL (c_aprovados || ARRAY['sent']) THEN
      NEW.aprovacao_em_espera := NULL;
    END IF;
  END IF;
  IF v_caiu THEN
    NEW.aprovacao_em_espera := NULL;
    NEW.provas_superadas := array_append(OLD.provas_superadas, OLD.approval_evidence_id);
    -- Aprovacao nova, com outra prova, chegando junto: segue adiante e e conferida como qualquer outra.
    IF NEW.approval_evidence_id IS NOT DISTINCT FROM OLD.approval_evidence_id THEN
      NEW.approval_evidence_id := NULL;
      IF NEW.status = ANY (c_aprovados) THEN
        NEW.status := 'sent';
        NEW.approved_at := NULL;
        NEW.approved_by := NULL;
      END IF;
      RETURN NEW;
    END IF;
  END IF;
  IF NOT (NEW.status = ANY (c_aprovados)) OR (TG_OP = 'UPDATE' AND OLD.status = ANY (c_aprovados)) THEN
    RETURN NEW;
  END IF;

  IF cardinality(NEW.provas_superadas) > 0 AND EXISTS (
       SELECT 1 FROM public.quote_client_approval_evidence n JOIN public.quote_client_approval_evidence v ON v.id = ANY (NEW.provas_superadas)
        WHERE n.id = NEW.approval_evidence_id AND (v.id = n.id OR v.file_sha256 = n.file_sha256 OR v.message_id = n.message_id)) THEN
    RAISE EXCEPTION '[PROVA_DE_OUTRA_VERSAO] O orcamento mudou depois deste e-mail. Anexe a nova aprovacao do cliente.' USING ERRCODE = 'check_violation';
  END IF;

  v_espera := private.orcamento_itens_a_confirmar(NEW);
  IF v_espera = '[]'::jsonb THEN
    NEW.aprovacao_em_espera := NULL;
    RETURN NEW;
  END IF;
  -- A prova do cliente fica ligada ao orcamento; a aprovacao so conta quando se completar.
  NEW.aprovacao_em_espera := jsonb_build_object('status', NEW.status, 'desde', now(), 'por', auth.uid(), 'itens', v_espera, 'retrato', private.orcamento_retrato(NEW));
  NEW.status := 'sent';
  NEW.approved_at := NULL;
  NEW.approved_by := NULL;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.orcamento_confirmar_itens(p_external_quote_id text, p_itens jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  q         public.quotes%ROWTYPE;
  v_itens   jsonb;
  v_faltam  jsonb;
  v_nasceu  boolean := false;
  v_espera  jsonb;
BEGIN
  IF p_itens IS NOT NULL AND (jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_itens) i WHERE i->>'valor_situacao' IS DISTINCT FROM 'confirmado' OR COALESCE(i->>'gifts_item_id', '') = ''
                 OR i ?| ARRAY['unit_price', 'subtotal', 'total', 'preco', 'valor', 'cortesia'])) THEN
    RAISE EXCEPTION 'itens_invalidos: cada item leva so gifts_item_id e valor_situacao confirmado' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO q FROM public.quotes WHERE external_quote_id = p_external_quote_id AND deleted_at IS NULL LIMIT 1 FOR UPDATE;
  IF q.id IS NULL THEN
    RETURN jsonb_build_object('resultado', 'orcamento_nao_encontrado');
  END IF;

  -- Sem itens: so confere de novo, depois de o Gifts mandar o orcamento completo.
  SELECT COALESCE(jsonb_agg(CASE WHEN EXISTS (SELECT 1 FROM jsonb_array_elements(p_itens) i WHERE i->>'gifts_item_id' = l.x->>'gifts_item_id')
                        THEN (l.x - 'a_confirmar_motivo' - 'a_confirmar_texto') || '{"valor_situacao": "confirmado"}' ELSE l.x END ORDER BY l.n), q.items)
    INTO v_itens FROM jsonb_array_elements(q.items) WITH ORDINALITY l(x, n);
  v_espera := q.aprovacao_em_espera;
  UPDATE public.quotes SET items = v_itens WHERE id = q.id AND items IS DISTINCT FROM v_itens RETURNING * INTO q;
  IF NOT FOUND THEN
    SELECT * INTO q FROM public.quotes WHERE external_quote_id = p_external_quote_id AND deleted_at IS NULL LIMIT 1;
  END IF;

  v_faltam := private.orcamento_itens_a_confirmar(q);
  IF v_espera IS NOT NULL AND q.aprovacao_em_espera IS NOT NULL AND v_faltam = '[]'::jsonb THEN
    UPDATE public.quotes SET status = v_espera->>'status', approved_at = now(), approved_by = NULLIF(v_espera->>'por', '')::uuid WHERE id = q.id;
    v_nasceu := EXISTS (SELECT 1 FROM public.orders o WHERE o.quote_id = q.id);
  END IF;
  RETURN jsonb_build_object('resultado', 'ok', 'quote_id', q.id, 'itens_a_confirmar', jsonb_array_length(v_faltam), 'pedido_criado', v_nasceu);
END;
$function$;

CREATE OR REPLACE FUNCTION public.register_quote_client_approval(p_quote_id uuid, p_evidence_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid       uuid := auth.uid();
  v_aprovados constant text[] := ARRAY['approved', 'accepted', 'won', 'converted'];
  v_quote     public.quotes%ROWTYPE;
  v_ev        public.quote_client_approval_evidence%ROWTYPE;
  v_ja_espera boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_quote
    FROM public.quotes
   WHERE id = p_quote_id AND deleted_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento não encontrado' USING ERRCODE = 'P0002';
  END IF;

  -- Defesa em profundidade além da RLS.
  IF NOT public.is_admin_or_manager(v_uid)
     AND v_quote.created_by IS DISTINCT FROM public.get_current_salesperson_id() THEN
    RAISE EXCEPTION '[FORBIDDEN] Só o vendedor do orçamento ou a gestão registram a aprovação' USING ERRCODE = '42501';
  END IF;

  v_ja_espera := v_quote.aprovacao_em_espera IS NOT NULL AND v_quote.approval_evidence_id = p_evidence_id;
  IF v_quote.status = ANY (v_aprovados) THEN
    IF v_quote.approval_evidence_id = p_evidence_id THEN
      RETURN jsonb_build_object('quote_id', v_quote.id, 'status', v_quote.status,
                                'evidence_id', p_evidence_id, 'idempotent', true);
    END IF;
    RAISE EXCEPTION '[ALREADY_APPROVED] Orçamento já está %', v_quote.status USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = p_evidence_id;
  IF NOT FOUND OR v_ev.quote_id IS DISTINCT FROM p_quote_id THEN
    RAISE EXCEPTION '[APPROVAL_EVIDENCE_MISMATCH] A prova informada não é deste orçamento.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_ev.is_free_email AND v_ev.override_by IS NULL THEN
    RAISE EXCEPTION '[FREE_EMAIL_NEEDS_OVERRIDE] E-mail gratuito (%) não formaliza aprovação; o coordenador precisa liberar com justificativa.', v_ev.sender_domain
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.quotes
     SET status               = 'approved',
         approved_at          = now(),
         approved_by          = v_uid,
         approval_channel     = 'email',
         approval_evidence_id = p_evidence_id
   WHERE id = p_quote_id
  RETURNING * INTO v_quote;

  RETURN jsonb_build_object(
    'quote_id', p_quote_id,
    'status', CASE WHEN v_quote.aprovacao_em_espera IS NOT NULL THEN 'aguardando_valor' WHEN v_quote.status = 'sent' THEN 'aprovar_de_novo' ELSE 'approved' END,
    'evidence_id', p_evidence_id,
    'approved_by', v_uid,
    'override', v_ev.override_by IS NOT NULL,
    'idempotent', v_ja_espera AND v_quote.aprovacao_em_espera IS NOT NULL
  );
END;
$function$;

COMMIT;
