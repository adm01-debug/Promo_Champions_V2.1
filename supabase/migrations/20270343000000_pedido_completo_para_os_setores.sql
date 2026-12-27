-- types-drift: pre-migration
-- Pedido completo: pedido.formalizado sai na versao 2 do contrato do kit (0.23), com itens, entrega,
-- prazo e vendedor, para Compras, Financeiro, Arte e Logistica nao redigitarem nada.
--
-- 1. O Champions passa a guardar o que faltava: tipo do pedido, enderecos de entrega e dados de
--    faturamento (orders), e produto e variante do Gifts, tamanho, NCM e liso ou fabricado (order_items).
--    Vem do orcamento do Gifts (quotes.dados_pedido e quotes.items); o que nao vier, o vendedor
--    completa na tela do pedido.
-- 2. O pedido sai uma vez so, e completo. Faltando dado, sai pedido.dados_incompletos com a lista, o
--    pedido fica em evento_publicacao_falha (versao 2, motivo dados_incompletos) e e tentado de novo
--    quando o vendedor completa ou, a cada 30 minutos, quando o dado chega de outro sistema.
-- 3. A publicacao roda no fim da transacao: na conversao do orcamento os itens entram depois do pedido.
--
-- Nenhum destino e ligado e nenhum pedido anterior e reenviado: so entra na fila o que for formalizado
-- daqui em diante ou o que alguem completar na tela.
--
-- Rollback: SELECT cron.unschedule('pedido-formalizado-pendentes-30min'); recriar
-- public.tg_publica_pedido_formalizado e o gatilho trg_publica_pedido_formalizado como em 20270299000000
-- (AFTER INSERT OR UPDATE OF status); DROP dos gatilhos trg_orders_copia_dados_setores,
-- trg_order_items_linha_do_gifts e trg_order_items_setores. As colunas podem ficar.

BEGIN;

-- ------------------------------------------------------------------ 1. o que se guarda
CREATE OR REPLACE FUNCTION private.cnpj_limpo(p text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v text := upper(regexp_replace(COALESCE(p, ''), '[^0-9A-Za-z]', '', 'g'));
  c_pesos constant int[] := ARRAY[6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  v_soma int;
  v_dv   int;
BEGIN
  -- Aceita o CNPJ alfanumerico (2026): valor do caractere = codigo ASCII - 48.
  IF v !~ '^[0-9A-Z]{12}[0-9]{2}$' OR v ~ '^(.)\1+$' THEN
    RETURN NULL;
  END IF;
  FOR n IN 12..13 LOOP
    SELECT sum((ascii(substr(v, i, 1)) - 48) * c_pesos[13 - n + i]) INTO v_soma FROM generate_series(1, n) i;
    v_dv := CASE WHEN v_soma % 11 < 2 THEN 0 ELSE 11 - v_soma % 11 END;
    IF v_dv <> substr(v, n + 1, 1)::int THEN
      RETURN NULL;
    END IF;
  END LOOP;
  RETURN v;
END;
$$;

-- So os campos do contrato, sem espaco sobrando, CEP so com digitos e referencia 1, 2, 3...
CREATE OR REPLACE FUNCTION private.entregas_limpas(p jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'entrega_ref', e.n::text,
           'singu_endereco_id', NULLIF(btrim(e.v->>'singu_endereco_id'), ''),
           'razao_social', left(NULLIF(btrim(e.v->>'razao_social'), ''), 200),
           'cnpj', private.cnpj_limpo(e.v->>'cnpj'),
           'logradouro', left(NULLIF(btrim(e.v->>'logradouro'), ''), 200),
           'numero', left(NULLIF(btrim(e.v->>'numero'), ''), 20),
           'complemento', left(NULLIF(btrim(e.v->>'complemento'), ''), 100),
           'bairro', left(NULLIF(btrim(e.v->>'bairro'), ''), 100),
           'cidade', left(NULLIF(btrim(e.v->>'cidade'), ''), 100),
           'uf', upper(NULLIF(btrim(e.v->>'uf'), '')),
           'cep', NULLIF(regexp_replace(COALESCE(e.v->>'cep', ''), '[^0-9]', '', 'g'), ''),
           'municipio_ibge', NULLIF(btrim(e.v->>'municipio_ibge'), ''),
           'itens', (SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                              'champions_item_id', NULLIF(btrim(i.v->>'champions_item_id'), ''),
                              'gifts_item_id', NULLIF(btrim(i.v->>'gifts_item_id'), ''),
                              'quantidade', (i.v->>'quantidade')::numeric)) ORDER BY i.n)
                       FROM jsonb_array_elements(CASE WHEN jsonb_typeof(e.v->'itens') = 'array' THEN e.v->'itens' ELSE '[]' END)
                            WITH ORDINALITY i(v, n)
                      WHERE i.v->>'quantidade' ~ '^[0-9]+([.][0-9]+)?$' AND (i.v->>'quantidade')::numeric > 0)
         )) ORDER BY e.n), '[]'::jsonb)
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p) = 'array' THEN p ELSE '[]' END) WITH ORDINALITY e(v, n)
   WHERE jsonb_typeof(e.v) = 'object'
$$;

ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS dados_pedido jsonb;
COMMENT ON COLUMN public.quotes.dados_pedido IS
  'Bloco do Gifts para o pedido: tipo, entregas, cliente (faturamento) e pagamento. Copiado para orders quando o pedido nasce.';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tipo_pedido text,
  ADD COLUMN IF NOT EXISTS entregas jsonb,
  ADD COLUMN IF NOT EXISTS cliente_razao_social text,
  ADD COLUMN IF NOT EXISTS cliente_cnpj text,
  ADD COLUMN IF NOT EXISTS cliente_inscricao_estadual text,
  ADD COLUMN IF NOT EXISTS condicao_pagamento text;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_tipo_pedido_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_tipo_pedido_check
  CHECK (tipo_pedido IN ('padrao', 'evento', 'urgente', 'amostra', 'reposicao'));
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_entregas_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_entregas_check
  CHECK (jsonb_typeof(entregas) = 'array');
COMMENT ON COLUMN public.orders.tipo_pedido IS
  'Tipo do pedido no contrato pedido.formalizado v2. Nulo: evento se ha data de evento, urgente se a producao e urgente, senao padrao.';
COMMENT ON COLUMN public.orders.entregas IS
  'Enderecos de entrega, no formato de dados.entregas do contrato pedido.formalizado v2.';
COMMENT ON COLUMN public.orders.cliente_razao_social IS 'Razao social de faturamento informada no pedido; nula: a do cadastro do cliente.';
COMMENT ON COLUMN public.orders.cliente_cnpj IS 'CNPJ de faturamento informado no pedido; nulo: o do cadastro do cliente.';
COMMENT ON COLUMN public.orders.cliente_inscricao_estadual IS 'Inscricao estadual de faturamento, ou ISENTO.';
COMMENT ON COLUMN public.orders.condicao_pagamento IS 'Condicao de pagamento como esta no aceite.';

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS gifts_produto_id text,
  ADD COLUMN IF NOT EXISTS gifts_variante_id text,
  ADD COLUMN IF NOT EXISTS tamanho text,
  ADD COLUMN IF NOT EXISTS ncm text,
  ADD COLUMN IF NOT EXISTS fornecimento text,
  ADD COLUMN IF NOT EXISTS eh_frete boolean NOT NULL DEFAULT false;
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_fornecimento_check;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_fornecimento_check
  CHECK (fornecimento IN ('liso', 'fabricado'));
COMMENT ON COLUMN public.order_items.gifts_produto_id IS 'Produto no Gifts, dono do cadastro. Copiado do item do orcamento.';
COMMENT ON COLUMN public.order_items.gifts_variante_id IS 'Variante do produto no Gifts.';
COMMENT ON COLUMN public.order_items.tamanho IS 'Tamanho vendido, como veio do Gifts.';
COMMENT ON COLUMN public.order_items.ncm IS 'NCM do produto, como veio do Gifts.';
COMMENT ON COLUMN public.order_items.fornecimento IS
  'liso: Compras compra ja. fabricado: espera a O.S. fechada. Vem do Gifts ou o vendedor informa.';
COMMENT ON COLUMN public.order_items.eh_frete IS
  'Linha de frete do orcamento do Gifts (gifts_tipo = frete): soma em valor_frete e nao vai como produto.';

-- A linha do Gifts acompanha o item desde o orcamento: e ela que separa duas cores do mesmo produto
-- com a mesma quantidade e o mesmo preco.
ALTER TABLE public.quote_items
  ADD COLUMN IF NOT EXISTS gifts_item_id uuid,
  ADD COLUMN IF NOT EXISTS color_name text;
COMMENT ON COLUMN public.quote_items.gifts_item_id IS 'Linha do orcamento no Gifts (quotes.items[].gifts_item_id).';
COMMENT ON COLUMN public.quote_items.color_name IS 'Cor vendida, como veio do Gifts.';

-- O orcamento passa os dados ao pedido; o que o pedido ja tem nao muda.
CREATE OR REPLACE FUNCTION private.tg_orders_copia_dados_setores()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  d jsonb;
BEGIN
  IF NEW.quote_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT q.dados_pedido INTO d FROM public.quotes q WHERE q.id = NEW.quote_id;
  IF d IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.tipo_pedido := COALESCE(NEW.tipo_pedido,
    CASE WHEN d->>'tipo' IN ('padrao', 'evento', 'urgente', 'amostra', 'reposicao') THEN d->>'tipo' END);
  NEW.entregas := COALESCE(NEW.entregas, NULLIF(private.entregas_limpas(d->'entregas'), '[]'::jsonb));
  NEW.cliente_razao_social := COALESCE(NEW.cliente_razao_social, NULLIF(btrim(d->'cliente'->>'razao_social'), ''));
  NEW.cliente_cnpj := COALESCE(NEW.cliente_cnpj, private.cnpj_limpo(d->'cliente'->>'cnpj'));
  NEW.cliente_inscricao_estadual := COALESCE(NEW.cliente_inscricao_estadual,
    NULLIF(btrim(d->'cliente'->>'inscricao_estadual'), ''));
  NEW.condicao_pagamento := COALESCE(NEW.condicao_pagamento, NULLIF(btrim(d->'pagamento'->>'condicao'), ''));
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'dados do pedido % nao copiados do orcamento: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_copia_dados_setores ON public.orders;
CREATE TRIGGER trg_orders_copia_dados_setores
  BEFORE INSERT OR UPDATE OF status, quote_id ON public.orders
  FOR EACH ROW EXECUTE FUNCTION private.tg_orders_copia_dados_setores();

-- Item sem a linha do Gifts (orcamento anterior a esta coluna, ou gravado por API). Havendo tantas
-- linhas iguais no orcamento quantas no Gifts (mesmo nome, quantidade e preco), cada item fica com
-- uma: sao iguais em tudo que o pedido cobra, e so a cor ou a variante muda. Faltando alguma, nao
-- escolhe. O nome vem antes de trg_order_items_personalizacao_gifts, que usa a linha.
CREATE OR REPLACE FUNCTION private.tg_order_items_linha_do_gifts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cand jsonb;
BEGIN
  IF NEW.gifts_item_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  v_cand := public.fn_itens_do_orcamento_para_item(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NULL);
  IF COALESCE(jsonb_array_length(v_cand), 0) < 2
     OR jsonb_array_length(v_cand) <> (
       SELECT count(*) FROM public.quote_items i JOIN public.orders o ON o.quote_id = i.quote_id
        WHERE o.id = NEW.order_id AND i.product_name = NEW.product_name
          AND i.quantity = NEW.quantity AND abs(i.unit_price - NEW.unit_price) < 0.005) THEN
    RETURN NEW;
  END IF;
  SELECT (c->>'gifts_item_id')::uuid INTO NEW.gifts_item_id
    FROM jsonb_array_elements(v_cand) c
   WHERE c->>'gifts_item_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
     AND NOT EXISTS (SELECT 1 FROM public.order_items i
                      WHERE i.order_id = NEW.order_id AND i.gifts_item_id = (c->>'gifts_item_id')::uuid)
   ORDER BY (NULLIF(btrim(NEW.color_name), '') IS NOT DISTINCT FROM NULLIF(btrim(c->>'color_name'), '')) DESC,
            c->>'gifts_item_id'
   LIMIT 1;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'linha do Gifts nao encontrada para o item %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_linha_do_gifts ON public.order_items;
CREATE TRIGGER trg_order_items_linha_do_gifts
  BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION private.tg_order_items_linha_do_gifts();

-- Roda depois de trg_order_items_personalizacao_gifts, que ja achou o gifts_item_id.
CREATE OR REPLACE FUNCTION private.tg_order_items_setores()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cand jsonb := public.fn_itens_do_orcamento_para_item(
    NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.gifts_item_id);
  s jsonb;
BEGIN
  -- Produto e frete vem do orcamento, nao de quem esta logado.
  IF auth.uid() IS NOT NULL THEN
    NEW.gifts_produto_id := NULL;
    NEW.gifts_variante_id := NULL;
    NEW.eh_frete := false;
  END IF;
  IF COALESCE(jsonb_array_length(v_cand), 0) <> 1 THEN
    RETURN NEW;
  END IF;
  s := v_cand->0;
  NEW.gifts_produto_id := COALESCE(NEW.gifts_produto_id, NULLIF(btrim(s->>'gifts_produto_id'), ''));
  NEW.gifts_variante_id := COALESCE(NEW.gifts_variante_id, NULLIF(btrim(s->>'gifts_variante_id'), ''));
  NEW.tamanho := COALESCE(NEW.tamanho, NULLIF(btrim(s->>'tamanho'), ''));
  NEW.ncm := COALESCE(NEW.ncm, NULLIF(regexp_replace(COALESCE(s->>'ncm', ''), '[^0-9]', '', 'g'), ''));
  NEW.fornecimento := COALESCE(NEW.fornecimento,
    CASE WHEN s->>'fornecimento' IN ('liso', 'fabricado') THEN s->>'fornecimento' END);
  NEW.eh_frete := NEW.eh_frete OR COALESCE(s->>'gifts_tipo', '') = 'frete';
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'dados do item % nao copiados do orcamento: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_setores ON public.order_items;
CREATE TRIGGER trg_order_items_setores
  BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION private.tg_order_items_setores();

-- ------------------------------------------------------------------ 2. montar e publicar
-- Devolve {ids, dados, faltas, publicado}. faltas vazio = da para publicar.
CREATE OR REPLACE FUNCTION private.pedido_formalizado_montar(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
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
$$;

CREATE OR REPLACE FUNCTION private.pedido_formalizado_publicar(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_chave text := 'pedido:' || p_order_id::text || ':formalizado';
  v_status text;
  v_numero text;
  p       jsonb;
  v_falta text[];
  v_id    uuid;
BEGIN
  SELECT o.status, o.order_number INTO v_status, v_numero FROM public.orders o WHERE o.id = p_order_id FOR UPDATE;
  IF v_status IS NULL OR v_status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN jsonb_build_object('publicado', false, 'motivo', 'nao_formalizado');
  END IF;
  -- Uma vez so por pedido, em qualquer versao.
  SELECT b.evento_id INTO v_id FROM public.outbox b WHERE b.tipo = 'pedido.formalizado' AND b.chave_unica = v_chave;
  IF v_id IS NOT NULL THEN
    RETURN jsonb_build_object('publicado', true, 'evento_id', v_id);
  END IF;

  p := private.pedido_formalizado_montar(p_order_id);
  SELECT COALESCE(array_agg(x ORDER BY x), '{}') INTO v_falta FROM jsonb_array_elements_text(p->'faltas') x;

  IF cardinality(v_falta) = 0 THEN
    v_id := private.champions_fato_publicar('pedido.formalizado', 'promo_champions', p->'dados', p->'ids', v_chave, 2);
    UPDATE public.evento_publicacao_falha f SET republicado_em = now(), evento_id = v_id
     WHERE f.tipo = 'pedido.formalizado' AND f.chave_negocio = v_chave
       AND f.motivo LIKE 'dados_incompletos%' AND f.republicado_em IS NULL;
    RETURN jsonb_build_object('publicado', true, 'evento_id', v_id);
  END IF;

  UPDATE public.evento_publicacao_falha f SET motivo = 'dados_incompletos: ' || array_to_string(v_falta, ', ')
   WHERE f.tipo = 'pedido.formalizado' AND f.chave_negocio = v_chave
     AND f.motivo LIKE 'dados_incompletos%' AND f.republicado_em IS NULL;
  IF NOT FOUND THEN
    INSERT INTO public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, versao, ids)
    VALUES ('pedido.formalizado', v_chave, 'promo_champions',
            'dados_incompletos: ' || array_to_string(v_falta, ', '), 2,
            jsonb_build_object('champions_pedido_id', p_order_id::text));
  END IF;
  -- Um aviso por conjunto de faltas, nas palavras do contrato. A rotina passa aqui a cada 30 minutos.
  v_chave := 'pedido:' || p_order_id::text || ':dados_incompletos:' || md5(array_to_string(v_falta, ','));
  IF EXISTS (SELECT 1 FROM public.outbox b WHERE b.tipo = 'pedido.dados_incompletos' AND b.chave_unica = v_chave) THEN
    RETURN jsonb_build_object('publicado', false, 'faltas', to_jsonb(v_falta));
  END IF;
  PERFORM private.champions_fato_publicar(
    'pedido.dados_incompletos', 'promo_champions',
    jsonb_build_object(
      'pedido_numero', v_numero,
      'verificado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'faltas', (SELECT jsonb_agg(DISTINCT CASE x
                   WHEN 'empresa' THEN 'contato' WHEN 'razao_social' THEN 'cnpj' WHEN 'data_evento' THEN 'prazo'
                   WHEN 'itens' THEN 'item_sem_produto' WHEN 'fornecimento' THEN 'item_sem_produto'
                   WHEN 'total_nao_confere' THEN 'item_sem_produto'
                   WHEN 'divisao_por_endereco' THEN 'endereco_entrega' ELSE x END) FROM unnest(v_falta) x)),
    (SELECT jsonb_object_agg(k, v) FROM jsonb_each(p->'ids') AS j(k, v)
      WHERE k IN ('champions_pedido_id', 'singu_empresa_id', 'dp_colaborador_id', 'gifts_orcamento_id')),
    v_chave, 1);
  RETURN jsonb_build_object('publicado', false, 'faltas', to_jsonb(v_falta));
END;
$$;

CREATE OR REPLACE FUNCTION public.tg_publica_pedido_formalizado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- So a ENTRADA no estado formalizado; andar de confirmed para shipped nao repete.
  IF TG_OP = 'UPDATE' AND OLD.status IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN NULL;
  END IF;
  PERFORM private.pedido_formalizado_publicar(NEW.id);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- O barramento nunca derruba a venda (mesma decisao de tg_sales_outbox_from_order).
  RAISE WARNING 'barramento: pedido.formalizado falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_publica_pedido_formalizado ON public.orders;
CREATE CONSTRAINT TRIGGER trg_publica_pedido_formalizado
  AFTER INSERT OR UPDATE OF status ON public.orders
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW WHEN (NEW.status IN ('confirmed', 'preparing', 'shipped', 'delivered'))
  EXECUTE FUNCTION public.tg_publica_pedido_formalizado();

-- O que faltava pode chegar de outro sistema (vendedor do DP, contato do Singu, prazo).
CREATE OR REPLACE FUNCTION private.pedido_formalizado_tentar_pendentes(p_limite integer DEFAULT 2000)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  r record;
  v_n integer := 0;
BEGIN
  FOR r IN
    SELECT o.id
      FROM public.evento_publicacao_falha f
      JOIN public.orders o ON o.id::text = f.ids->>'champions_pedido_id'
       AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')
     WHERE f.tipo = 'pedido.formalizado' AND f.versao = 2
       AND f.motivo LIKE 'dados_incompletos%' AND f.republicado_em IS NULL
     ORDER BY f.criado_em DESC
     LIMIT p_limite
  LOOP
    BEGIN
      IF (private.pedido_formalizado_publicar(r.id)->>'publicado')::boolean THEN
        v_n := v_n + 1;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'pedido.formalizado do pedido % nao saiu: % (%)', r.id, SQLERRM, SQLSTATE;
    END;
  END LOOP;
  RETURN v_n;
END;
$$;

-- ------------------------------------------------------------------ 3. tela do pedido
CREATE OR REPLACE FUNCTION private.pedido_setores_pode(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.orders o
     WHERE o.id = p_order_id
       AND (public.pode_aprovar_comercial()
            OR o.user_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.salespeople s
                        WHERE s.id = o.salesperson_id AND s.auth_user_id = auth.uid() AND s.is_active)))
$$;

CREATE OR REPLACE FUNCTION public.pedido_setores_ler(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  o public.orders%ROWTYPE;
  p jsonb;
  v_enviado timestamptz;
BEGIN
  -- Pedido de outro vendedor responde igual a pedido inexistente.
  IF NOT private.pedido_setores_pode(p_order_id) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  p := private.pedido_formalizado_montar(p_order_id);
  SELECT b.ocorrido_em INTO v_enviado FROM public.outbox b
   WHERE b.tipo = 'pedido.formalizado' AND b.chave_unica = 'pedido:' || p_order_id::text || ':formalizado';
  RETURN jsonb_build_object(
    'formalizado', o.status IN ('confirmed', 'preparing', 'shipped', 'delivered'),
    'cancelado', o.status = 'cancelled',
    'enviado_em', v_enviado,
    'faltas', p->'faltas',
    'tipo', p->'dados'->>'tipo',
    'razao_social', p->'dados'->'cliente'->>'razao_social',
    'cnpj', p->'dados'->'cliente'->>'cnpj',
    'inscricao_estadual', o.cliente_inscricao_estadual,
    'condicao_pagamento', o.condicao_pagamento,
    'entregas', COALESCE(p->'dados'->'entregas', '[]'::jsonb),
    'itens', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', i.id, 'nome', i.product_name, 'quantidade', i.quantity,
                                                          'fornecimento', i.fornecimento, 'tem_produto', i.gifts_produto_id IS NOT NULL)
                                        ORDER BY i.created_at, i.id)
                         FROM public.order_items i WHERE i.order_id = o.id AND NOT i.eh_frete), '[]'::jsonb));
END;
$$;

CREATE OR REPLACE FUNCTION public.pedido_setores_gravar(p_order_id uuid, p_dados jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  o        public.orders%ROWTYPE;
  v_cnpj   text := NULLIF(btrim(COALESCE(p_dados->>'cnpj', '')), '');
  v_tipo   text := NULLIF(btrim(COALESCE(p_dados->>'tipo', '')), '');
BEGIN
  IF NOT private.pedido_setores_pode(p_order_id) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF o.status = 'cancelled' THEN
    RAISE EXCEPTION '[PEDIDO_CANCELADO] Pedido cancelado nao recebe dados.' USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM public.outbox b WHERE b.tipo = 'pedido.formalizado'
               AND b.chave_unica = 'pedido:' || p_order_id::text || ':formalizado') THEN
    RAISE EXCEPTION '[PEDIDO_JA_ENVIADO] O pedido ja foi enviado aos setores. Para mudar, use a alteracao de pedido.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_tipo IS NOT NULL AND v_tipo NOT IN ('padrao', 'evento', 'urgente', 'amostra', 'reposicao') THEN
    RAISE EXCEPTION '[TIPO_INVALIDO] Escolha um tipo de pedido da lista.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_cnpj IS NOT NULL AND private.cnpj_limpo(v_cnpj) IS NULL THEN
    RAISE EXCEPTION '[CNPJ_INVALIDO] Confira o CNPJ de faturamento.' USING ERRCODE = 'check_violation';
  END IF;
  IF jsonb_typeof(p_dados->'entregas') = 'array' AND jsonb_array_length(p_dados->'entregas') > 20 THEN
    RAISE EXCEPTION '[ENTREGAS_DEMAIS] Um pedido aceita ate 20 enderecos.' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.orders SET
    tipo_pedido = COALESCE(v_tipo, tipo_pedido),
    cliente_razao_social = CASE WHEN p_dados ? 'razao_social' THEN left(NULLIF(btrim(p_dados->>'razao_social'), ''), 200) ELSE cliente_razao_social END,
    cliente_cnpj = CASE WHEN p_dados ? 'cnpj' THEN private.cnpj_limpo(v_cnpj) ELSE cliente_cnpj END,
    cliente_inscricao_estadual = CASE WHEN p_dados ? 'inscricao_estadual' THEN left(NULLIF(btrim(p_dados->>'inscricao_estadual'), ''), 30) ELSE cliente_inscricao_estadual END,
    condicao_pagamento = CASE WHEN p_dados ? 'condicao_pagamento' THEN left(NULLIF(btrim(p_dados->>'condicao_pagamento'), ''), 300) ELSE condicao_pagamento END,
    entregas = CASE WHEN jsonb_typeof(p_dados->'entregas') = 'array'
                    THEN NULLIF(private.entregas_limpas(p_dados->'entregas'), '[]'::jsonb) ELSE entregas END
  WHERE id = p_order_id;

  UPDATE public.order_items i SET fornecimento = x->>'fornecimento'
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_dados->'itens') = 'array' THEN p_dados->'itens' ELSE '[]' END) x
   WHERE i.order_id = p_order_id AND i.id::text = x->>'id'
     AND x->>'fornecimento' IN ('liso', 'fabricado')
     AND i.fornecimento IS DISTINCT FROM x->>'fornecimento';

  PERFORM private.pedido_formalizado_publicar(p_order_id);
  RETURN public.pedido_setores_ler(p_order_id);
END;
$$;
COMMENT ON FUNCTION public.pedido_setores_ler(uuid) IS
  'Dados do pedido para Compras, Financeiro, Arte e Logistica, com a lista do que falta. Vendedor do pedido e gestao.';
COMMENT ON FUNCTION public.pedido_setores_gravar(uuid, jsonb) IS
  'Vendedor do pedido ou gestao completa os dados; completo e formalizado, o pedido sai para os setores.';

REVOKE ALL ON FUNCTION private.cnpj_limpo(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.entregas_limpas(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_orders_copia_dados_setores() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_order_items_setores() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_order_items_linha_do_gifts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_formalizado_montar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_formalizado_publicar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_formalizado_tentar_pendentes(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_setores_pode(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_publica_pedido_formalizado() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pedido_setores_ler(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_setores_gravar(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedido_setores_ler(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_setores_gravar(uuid, jsonb) TO authenticated;

DO $cron$
BEGIN
  IF to_regclass('cron.job') IS NOT NULL THEN
    PERFORM cron.schedule('pedido-formalizado-pendentes-30min', '*/30 * * * *',
                          'SELECT private.pedido_formalizado_tentar_pendentes();');
    PERFORM cron.alter_job(j.jobid, active := true) FROM cron.job j
      WHERE j.jobname = 'pedido-formalizado-pendentes-30min' AND NOT j.active;
  END IF;
END
$cron$;

COMMIT;
