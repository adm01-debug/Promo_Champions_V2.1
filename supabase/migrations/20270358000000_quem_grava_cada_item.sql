-- types-drift: pre-migration
-- Cada item do pedido passa a dizer quem grava: o fornecedor, a Promo, parte de cada um, ou ninguem.
--
-- Causa: alguns fornecedores ja entregam gravado. O orcamento do Gifts passa a trazer isso (gravacao_externa no
-- item e em cada gravacao), e o Champions perdia a informacao do item no caminho ate o pedido.
--
-- 1. order_items.gravacao_externa: true = tudo vem gravado do fornecedor; false = nada vem gravado; vazio = parte
--    de cada um, ou nao informado. Quando o item vem vazio e todas as gravacoes dizem, vale o que elas dizem.
--    Vazio nunca vira false.
-- 2. O aviso a Compras (fila do Supply) e o pedido.formalizado v2 levam a informacao.
-- 3. Pedido confirmado com item nao informado avisa quem responde por Compras (sem ninguem, o administrador),
--    uma vez, e nao trava nada.
-- 4. public.pedido_item_definir_gravacao: vendedor do pedido, gestao ou Compras define na tela. Depois da compra
--    do item, nao muda mais.
--
-- Pedidos que ja existem nao mudam, e ninguem e avisado sobre eles.
--
-- Rollback: DROP do gatilho trg_order_items_quem_grava em order_items; recriar tg_supply_outbox_personalizacao,
-- tg_publica_pedido_formalizado e private.pedido_formalizado_montar do schema.sql anterior; DROP das funcoes criadas aqui. As colunas podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS gravacao_externa boolean,
  ADD COLUMN IF NOT EXISTS gravacao_definida_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS gravacao_definida_em timestamptz;
COMMENT ON COLUMN public.order_items.gravacao_externa IS 'true = vem gravado do fornecedor; false = nada vem gravado; vazio = parte de cada um (ver personalizacao) ou nao informado.';
COMMENT ON COLUMN public.order_items.gravacao_definida_por IS 'Quem definiu na tela. Vazio = veio do orcamento.';

-- As gravacoes do item. A mesma lista guarda, quando o item nao casou, linhas do orcamento, que nao sao gravacao.
CREATE OR REPLACE FUNCTION private.item_gravacoes(i public.order_items)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT COALESCE(jsonb_agg(p), '[]'::jsonb)
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(i.personalizacao) = 'array' THEN i.personalizacao ELSE '[]' END) p
   WHERE jsonb_typeof(p) = 'object' AND p ?| ARRAY['technique_name', 'location_name', 'gifts_tecnica_id']
$$;

-- fornecedor | interna | misto | nenhuma | nao_informado
CREATE OR REPLACE FUNCTION private.item_quem_grava(i public.order_items)
RETURNS text
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT CASE
      WHEN i.eh_frete THEN 'nenhuma'
      WHEN i.gravacao_externa THEN 'fornecedor'
      WHEN NOT i.gravacao_externa THEN CASE WHEN g.n > 0 OR NULLIF(btrim(i.tecnica), '') IS NOT NULL THEN 'interna' ELSE 'nenhuma' END
      WHEN g.n = 0 OR g.fora + g.dentro < g.n THEN 'nao_informado'
      WHEN g.dentro = 0 THEN 'fornecedor'
      WHEN g.fora = 0 THEN 'interna'
      ELSE 'misto' END
    FROM (SELECT count(*) AS n, count(*) FILTER (WHERE p->'gravacao_externa' = 'true'::jsonb) AS fora, count(*) FILTER (WHERE p->'gravacao_externa' = 'false'::jsonb) AS dentro
            FROM jsonb_array_elements(private.item_gravacoes(i)) p) g
$$;

CREATE OR REPLACE FUNCTION private.tg_order_items_quem_grava()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cand jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Na tela, so pela funcao que confere a compra e registra quem definiu.
    IF auth.uid() IS NOT NULL AND current_setting('champions.quem_grava', true) IS DISTINCT FROM OLD.id::text THEN
      NEW.gravacao_externa := OLD.gravacao_externa; NEW.gravacao_definida_por := OLD.gravacao_definida_por; NEW.gravacao_definida_em := OLD.gravacao_definida_em;
    END IF;
    RETURN NEW;
  END IF;
  NEW.gravacao_definida_por := NULL;
  NEW.gravacao_definida_em := NULL;
  IF NEW.gravacao_externa IS NOT NULL THEN
    RETURN NEW;
  END IF;
  v_cand := public.fn_itens_do_orcamento_para_item(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.gifts_item_id);
  IF jsonb_array_length(v_cand) = 1 AND jsonb_typeof(v_cand->0->'gravacao_externa') = 'boolean' THEN
    NEW.gravacao_externa := (v_cand->0->>'gravacao_externa')::boolean;
  ELSE
    NEW.gravacao_externa := CASE private.item_quem_grava(NEW) WHEN 'fornecedor' THEN true WHEN 'interna' THEN false END;
  END IF;
  RETURN NEW;
END;
$$;
-- Depois de trg_order_items_personalizacao_gifts, que traz as gravacoes do orcamento.
DROP TRIGGER IF EXISTS trg_order_items_quem_grava ON public.order_items;
CREATE TRIGGER trg_order_items_quem_grava
  BEFORE INSERT OR UPDATE OF gravacao_externa, gravacao_definida_por, gravacao_definida_em ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION private.tg_order_items_quem_grava();

CREATE OR REPLACE FUNCTION private.quem_grava_conferir(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF private.pedido_e_de_teste(p_order_id)
     OR NOT EXISTS (SELECT 1 FROM public.order_items i WHERE i.order_id = p_order_id AND private.item_quem_grava(i) = 'nao_informado')
     OR EXISTS (SELECT 1 FROM public.notifications n WHERE n.type = 'quem_grava_a_conferir' AND n.metadata->>'order_id' = p_order_id::text) THEN
    RETURN;
  END IF;
  WITH compras AS (
    SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.area = 'compras' AND a.ativo
  )
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT u.user_id, 'quem_grava_a_conferir', 'Confira quem grava os itens do pedido ' || o.order_number,
         'O orcamento nao diz se o fornecedor entrega gravado. O pedido segue; defina antes de comprar.',
         'approval', 'high', '/acompanhamento-pedidos/' || o.id, 'Conferir', jsonb_build_object('order_id', o.id)
    FROM public.orders o, (SELECT c.user_id FROM compras c
          UNION SELECT r.user_id FROM public.user_roles r WHERE r.role::text = 'admin' AND NOT EXISTS (SELECT 1 FROM compras)) u
   WHERE o.id = p_order_id;
EXCEPTION WHEN OTHERS THEN
  -- O aviso nunca impede o pedido.
  RAISE WARNING 'aviso de quem grava falhou no pedido %: % (%)', p_order_id, SQLERRM, SQLSTATE;
END;
$$;

-- Igual a que esta no ar, com a conferencia de quem grava quando o pedido e formalizado.
CREATE OR REPLACE FUNCTION public.tg_publica_pedido_formalizado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- So a ENTRADA no estado formalizado; andar de confirmed para shipped nao repete.
  IF TG_OP = 'UPDATE' AND OLD.status IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN NULL;
  END IF;
  PERFORM private.quem_grava_conferir(NEW.id);
  PERFORM private.pedido_formalizado_publicar(NEW.id);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- O barramento nunca derruba a venda (mesma decisao de tg_sales_outbox_from_order).
  RAISE WARNING 'barramento: pedido.formalizado falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION private.item_ja_comprado(p_order_id uuid, p_item_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.pedido_fato f
                  WHERE f.order_id = p_order_id AND (f.order_item_id = p_item_id OR f.order_item_id IS NULL)
                    AND (f.tipo = 'compra.emitida' OR private.pedido_etapa_ordem(f.etapa) >= private.pedido_etapa_ordem('compra_emitida')))
$$;

CREATE OR REPLACE FUNCTION private.pode_definir_quem_grava(p_salesperson_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND (private.pedido_cancelamento_ve(p_salesperson_id) OR 'compras' = ANY (private.alteracao_pedido_areas_de(auth.uid())))
$$;

CREATE OR REPLACE FUNCTION public.pedido_quem_grava(p_order_id uuid)
RETURNS TABLE (item_id uuid, quem text, pode_definir boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT i.id, private.item_quem_grava(i),
         o.status IN ('pending', 'confirmed', 'preparing') AND NOT private.item_ja_comprado(o.id, i.id)
    FROM public.orders o JOIN public.order_items i ON i.order_id = o.id
   WHERE o.id = p_order_id AND NOT i.eh_frete AND private.pode_definir_quem_grava(o.salesperson_id)
$$;
COMMENT ON FUNCTION public.pedido_quem_grava(uuid) IS 'Quem grava cada item do pedido, e se ainda da para mudar.';

CREATE OR REPLACE FUNCTION public.pedido_item_definir_gravacao(p_item_id uuid, p_externa boolean)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  i public.order_items%ROWTYPE;
  o public.orders%ROWTYPE;
BEGIN
  SELECT * INTO i FROM public.order_items WHERE id = p_item_id AND NOT eh_frete;
  SELECT * INTO o FROM public.orders WHERE id = i.order_id FOR UPDATE;
  IF o.id IS NULL OR NOT private.pode_definir_quem_grava(o.salesperson_id) THEN
    RAISE EXCEPTION '[ITEM_NAO_ENCONTRADO] Item nao encontrado.' USING ERRCODE = 'PT404';
  ELSIF p_externa IS NULL THEN
    RAISE EXCEPTION '[ESCOLHA_QUEM_GRAVA] Diga se o fornecedor entrega gravado.' USING ERRCODE = '22023';
  ELSIF o.status NOT IN ('pending', 'confirmed', 'preparing') OR private.item_ja_comprado(o.id, i.id) THEN
    RAISE EXCEPTION '[JA_COMPRADO] O item ja foi comprado: quem grava nao muda mais aqui.' USING ERRCODE = 'check_violation';
  END IF;

  PERFORM set_config('champions.quem_grava', i.id::text, true);
  UPDATE public.order_items SET gravacao_externa = p_externa, gravacao_definida_por = auth.uid(), gravacao_definida_em = now()
   WHERE id = i.id AND gravacao_externa IS DISTINCT FROM p_externa;
  PERFORM set_config('champions.quem_grava', '', true);

  UPDATE public.supply_outbox f
     SET payload = (f.payload - 'gravacoes') || jsonb_build_object('gravacao_externa', p_externa), updated_at = now()
   WHERE f.order_item_id = i.id AND f.status = 'pending';
  -- O que ja saiu nao muda sozinho: a tela pede para avisar Compras.
  RETURN CASE WHEN EXISTS (SELECT 1 FROM public.supply_outbox f WHERE f.order_item_id = i.id AND f.status IN ('processing', 'delivered'))
              THEN 'avisar_compras' ELSE 'definido' END;
END;
$$;
COMMENT ON FUNCTION public.pedido_item_definir_gravacao(uuid, boolean) IS 'Define se o fornecedor entrega o item gravado. So antes da compra do item.';

-- Igual a que esta no ar, com quem grava.
CREATE OR REPLACE FUNCTION public.tg_supply_outbox_personalizacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_item public.order_items%ROWTYPE;
  v_novo jsonb := '{}'::jsonb;
BEGIN
  IF NEW.order_item_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_item FROM public.order_items WHERE id = NEW.order_item_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(v_item.tecnica), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('tecnica', v_item.tecnica);
  END IF;
  IF NULLIF(btrim(v_item.color_name), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('cor', v_item.color_name);
  END IF;
  IF NULLIF(btrim(v_item.local_aplicacao), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('local', v_item.local_aplicacao);
  END IF;
  IF v_item.quantidade_personalizada IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('quantidade_personalizada', v_item.quantidade_personalizada);
  END IF;
  IF v_item.gifts_item_id IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('gifts_item_id', v_item.gifts_item_id);
  END IF;

  IF private.item_quem_grava(v_item) IN ('fornecedor', 'interna', 'nenhuma') THEN
    v_novo := v_novo || jsonb_build_object('gravacao_externa', private.item_quem_grava(v_item) = 'fornecedor');
  ELSIF private.item_quem_grava(v_item) = 'misto' THEN
    v_novo := v_novo || jsonb_build_object('gravacoes', (
      SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object('tecnica', p->'technique_name', 'local', p->'location_name', 'gravacao_externa', p->'gravacao_externa')))
        FROM jsonb_array_elements(private.item_gravacoes(v_item)) p));
  END IF;

  IF v_novo <> '{}'::jsonb THEN
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || v_novo;
  END IF;

  RETURN NEW;
END;
$function$;

-- Igual a que esta no ar, com gravacao_externa em cada item.
CREATE OR REPLACE FUNCTION private.pedido_formalizado_montar(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  o         public.orders%ROWTYPE;
  q         public.quotes%ROWTYPE;
  ev        public.quote_client_approval_evidence%ROWTYPE;
  v_empresa text;
  v_cnpj    text;
  v_dp      text;
  v_meio    text;
  v_tipo    text;
  v_quando  timestamptz;
  v_itens   jsonb;
  v_entregas jsonb;
  v_n       integer;
  v_sem_produto integer;
  v_sem_fornec  integer;
  v_linha_torta integer;
  v_produtos numeric;
  v_frete   numeric;
  v_falta   text[] := '{}';
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  SELECT * INTO q FROM public.quotes WHERE id = o.quote_id;
  SELECT * INTO ev FROM public.quote_client_approval_evidence WHERE id = q.approval_evidence_id;
  SELECT COALESCE(NULLIF(btrim(o.cliente_razao_social), ''), NULLIF(btrim(c.company), '')),
         private.cnpj_limpo(COALESCE(o.cliente_cnpj, c.cnpj))
    INTO v_empresa, v_cnpj
    FROM (SELECT 1) um LEFT JOIN public.clients c ON c.id = o.client_id;
  SELECT v.dp_colaborador_id INTO v_dp FROM private.vendedor_dp v WHERE v.salesperson_id = o.salesperson_id;
  SELECT min(e.created_at) INTO v_quando
    FROM public.order_status_events e WHERE e.order_id = o.id AND e.status = 'confirmed';

  -- Regra do dono (14/12/2026, DD-20): venda fechada e sempre por e-mail.
  v_meio := CASE ev.source WHEN 'manual_upload' THEN 'email_anexado' WHEN 'fuxico' THEN 'email_resposta' END;
  v_tipo := COALESCE(o.tipo_pedido,
    CASE WHEN o.data_evento IS NOT NULL THEN 'evento'
         WHEN o.prioridade_producao = 'urgente' THEN 'urgente' ELSE 'padrao' END);

  SELECT count(*), count(*) FILTER (WHERE i.gifts_produto_id IS NULL), count(*) FILTER (WHERE i.fornecimento IS NULL),
         -- total da linha que nao sai de quantidade x preco, fora o arredondamento do preco em centavos
         count(*) FILTER (WHERE abs(COALESCE(i.total_price, i.quantity * i.unit_price) - i.quantity * i.unit_price)
                                > i.quantity * 0.005 + 0.01),
         COALESCE(sum(COALESCE(i.total_price, i.quantity * i.unit_price)), 0),
         jsonb_agg(jsonb_build_object(
           'champions_item_id', i.id::text,
           'gifts_produto_id', i.gifts_produto_id,
           'gifts_variante_id', i.gifts_variante_id,
           'gifts_item_id', i.gifts_item_id::text,
           'nome', i.product_name,
           'sku', NULLIF(btrim(i.sku), ''),
           'cor', NULLIF(btrim(i.color_name), ''),
           'tamanho', i.tamanho,
           'ncm', CASE WHEN length(i.ncm) >= 8 THEN i.ncm END,
           'fornecimento', i.fornecimento,
           -- true = tudo vem gravado do fornecedor; na mistura e no que nao foi informado, o campo nao vai
           'gravacao_externa', i.gravacao_externa,
           'quantidade', i.quantity,
           'valor_unitario', i.unit_price,
           'valor_total', COALESCE(i.total_price, i.quantity * i.unit_price),
           'personalizacoes', COALESCE(
             (SELECT jsonb_agg(jsonb_build_object(
                       'gifts_tecnica_id', NULLIF(p->>'gifts_tecnica_id', ''),
                       'gifts_area_id', NULLIF(p->>'gifts_area_id', ''),
                       'tecnica', COALESCE(NULLIF(btrim(p->>'technique_name'), ''), 'a definir na arte'),
                       'local', COALESCE(NULLIF(btrim(p->>'location_name'), ''), 'a definir na arte'),
                       'cores', CASE WHEN p->>'colors_count' ~ '^[1-9][0-9]?$' THEN (p->>'colors_count')::int END,
                       'quantidade', CASE WHEN p->>'personalized_quantity' ~ '^[0-9]+$'
                                          THEN (p->>'personalized_quantity')::numeric END))
                FROM jsonb_array_elements(CASE WHEN jsonb_typeof(i.personalizacao) = 'array'
                                               THEN i.personalizacao ELSE '[]' END) p
               -- sem estes campos a linha e o item do orcamento guardado como prova, nao uma gravacao
               WHERE p ?| ARRAY['technique_name', 'location_name', 'gifts_tecnica_id']),
             CASE WHEN NULLIF(btrim(i.tecnica), '') IS NOT NULL THEN jsonb_build_array(jsonb_build_object(
                    'tecnica', btrim(i.tecnica),
                    'local', COALESCE(NULLIF(btrim(i.local_aplicacao), ''), 'a definir na arte'),
                    'quantidade', i.quantidade_personalizada)) END)
         ) ORDER BY i.created_at, i.id)
    INTO v_n, v_sem_produto, v_sem_fornec, v_linha_torta, v_produtos, v_itens
    FROM public.order_items i
   WHERE i.order_id = o.id AND NOT i.eh_frete;
  SELECT COALESCE(o.shipping, 0) + COALESCE(sum(COALESCE(i.total_price, i.quantity * i.unit_price)), 0)
    INTO v_frete FROM public.order_items i WHERE i.order_id = o.id AND i.eh_frete;

  -- O Gifts cita o item pela linha dele; o contrato pede o id do item no Champions.
  SELECT jsonb_agg(CASE WHEN x.divisao IS NULL THEN x.e - 'itens' ELSE x.e || jsonb_build_object('itens', x.divisao) END ORDER BY x.n)
    INTO v_entregas
    FROM (SELECT e.v AS e, e.n,
                 (SELECT jsonb_agg(jsonb_build_object('champions_item_id', i.id::text, 'quantidade', (d->>'quantidade')::numeric))
                    FROM jsonb_array_elements(COALESCE(e.v->'itens', '[]')) d
                    JOIN public.order_items i ON i.order_id = o.id AND NOT i.eh_frete
                     AND (i.id::text = d->>'champions_item_id' OR i.gifts_item_id::text = d->>'gifts_item_id')) AS divisao
            FROM jsonb_array_elements(private.entregas_limpas(o.entregas)) WITH ORDINALITY e(v, n)) x;

  IF o.singu_empresa_id IS NULL THEN v_falta := v_falta || 'empresa'::text; END IF;
  IF o.singu_contato_id IS NULL THEN v_falta := v_falta || 'contato'::text; END IF;
  IF v_dp IS NULL THEN v_falta := v_falta || 'vendedor'::text; END IF;
  IF v_meio IS NULL THEN v_falta := v_falta || 'prova_do_aceite'::text; END IF;
  IF v_empresa IS NULL THEN v_falta := v_falta || 'razao_social'::text; END IF;
  IF v_cnpj IS NULL THEN v_falta := v_falta || 'cnpj'::text; END IF;
  IF o.prazo_prometido IS NULL THEN v_falta := v_falta || 'prazo'::text; END IF;
  IF v_tipo = 'evento' AND o.data_evento IS NULL THEN v_falta := v_falta || 'data_evento'::text; END IF;
  IF v_n = 0 THEN v_falta := v_falta || 'itens'::text; END IF;
  IF v_sem_produto > 0 THEN v_falta := v_falta || 'item_sem_produto'::text; END IF;
  IF v_sem_fornec > 0 THEN v_falta := v_falta || 'fornecimento'::text; END IF;
  -- O Financeiro cobra o total e Compras compra os itens: os dois tem de contar a mesma historia.
  IF v_n > 0 AND (v_linha_torta > 0 OR abs(v_produtos + v_frete - o.total) > 0.05) THEN
    v_falta := v_falta || 'total_nao_confere'::text;
  END IF;
  IF v_entregas IS NULL OR EXISTS (
       SELECT 1 FROM jsonb_array_elements(v_entregas) e
        WHERE NOT (e ?& ARRAY['logradouro', 'numero', 'bairro', 'cidade', 'uf', 'cep'])
           OR length(e->>'cep') <> 8 OR e->>'uf' !~ '^[A-Z]{2}$') THEN
    v_falta := v_falta || 'endereco_entrega'::text;
  ELSIF jsonb_array_length(v_entregas) > 1 AND EXISTS (
       -- mais de um endereco: a soma por item tem de fechar com o pedido
       SELECT 1 FROM public.order_items i
        WHERE i.order_id = o.id AND NOT i.eh_frete
          AND i.quantity <> COALESCE((SELECT sum((d->>'quantidade')::numeric)
                                        FROM jsonb_array_elements(v_entregas) e,
                                             jsonb_array_elements(COALESCE(e->'itens', '[]')) d
                                       WHERE d->>'champions_item_id' = i.id::text), 0)) THEN
    v_falta := v_falta || 'divisao_por_endereco'::text;
  END IF;

  RETURN jsonb_build_object(
    'faltas', to_jsonb(v_falta),
    'ids', jsonb_strip_nulls(jsonb_build_object(
      'champions_pedido_id', o.id::text,
      'singu_empresa_id', o.singu_empresa_id,
      'singu_contato_id', o.singu_contato_id,
      'dp_colaborador_id', v_dp,
      'gifts_orcamento_id', NULLIF(q.external_quote_id, ''),
      'champions_prazo_avaliacao_id', o.prazo_avaliacao_id::text)),
    'dados', jsonb_strip_nulls(jsonb_build_object(
      'numero', o.order_number,
      'formalizado_em', to_char(COALESCE(v_quando, now()) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'meio', v_meio,
      'email_corporativo', NOT ev.is_free_email,
      'tipo', v_tipo,
      'valor_total', o.total,
      'valor_produtos', v_produtos,
      'valor_frete', v_frete,
      'gifts_orcamento_id', NULLIF(q.external_quote_id, ''),
      'cliente', jsonb_build_object(
        'razao_social', v_empresa, 'cnpj', v_cnpj,
        'inscricao_estadual', NULLIF(btrim(o.cliente_inscricao_estadual), '')),
      'pagamento', CASE WHEN NULLIF(btrim(o.condicao_pagamento), '') IS NOT NULL
                        THEN jsonb_build_object('condicao', btrim(o.condicao_pagamento)) END,
      'prazo', jsonb_build_object(
        'entrega_prometida_ate', o.prazo_prometido,
        'data_evento', o.data_evento,
        'prioridade', CASE WHEN o.prioridade_producao IN ('normal', 'prioridade', 'urgente')
                           THEN o.prioridade_producao ELSE 'normal' END),
      'entregas', v_entregas,
      'itens', v_itens)));
END;
$function$;

REVOKE ALL ON FUNCTION private.item_gravacoes(public.order_items) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.item_quem_grava(public.order_items) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_order_items_quem_grava() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_publica_pedido_formalizado() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.quem_grava_conferir(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.item_ja_comprado(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pode_definir_quem_grava(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_formalizado_montar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_supply_outbox_personalizacao() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pedido_quem_grava(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_item_definir_gravacao(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.item_gravacoes(public.order_items), private.item_quem_grava(public.order_items), private.item_ja_comprado(uuid, uuid), private.quem_grava_conferir(uuid),
  private.pode_definir_quem_grava(uuid), private.pedido_formalizado_montar(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.pedido_quem_grava(uuid), public.pedido_item_definir_gravacao(uuid, boolean) TO authenticated, service_role;

COMMIT;
