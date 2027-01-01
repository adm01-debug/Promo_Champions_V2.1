-- Data do evento (ou marca "sem evento") volta ao pedido.
--
-- A 20270386000000 (nomes e tamanhos do kit) recriou as 3 funcoes a partir de um corpo sem a
-- 20270385000000 e apagou a regra E732/DD-20: a tela "Dados para os setores" envia data_evento e
-- sem_evento, o banco descartava os dois sem erro, e pedido sem data e sem marca saia para os setores.
--
-- Cada funcao abaixo e o corpo da 20270386000000 (igual ao de producao, com pessoas e
-- grade_tamanhos) mais os trechos da 20270385000000. Unica diferenca em relacao a ela: pedido do tipo
-- evento continua exigindo a data, como ja faz a producao. Assinatura, SECURITY DEFINER, search_path,
-- permissoes e comentarios nao mudam. As colunas orders.data_evento e orders.sem_evento ja existem.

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
  -- O pedido so chega ao setor quando o Financeiro ja definiu o que e exigido e como sai a nota.
  v_pendente_de_confirmacao boolean;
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
  -- Credito aprovado e o Financeiro pode ter dito "sem sinal": o que conta e ele ter decidido.
  v_pendente_de_confirmacao := o.credit_status = 'aprovado' AND o.credit_decided_at IS NULL;
  IF v_pendente_de_confirmacao THEN
    v_falta := v_falta || 'condicoes_do_financeiro'::text;
  END IF;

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
           'grade_tamanhos', i.grade_tamanhos,
           'pessoas', COALESCE(i.pessoas, '[]'::jsonb),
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
  -- Regra do dono (DD-20): pedido novo so formaliza com a data do evento ou com a marca "sem evento":
  -- e ela que abre a conta do prazo e chega a logistica. No tipo evento a marca nao dispensa a data:
  -- o contrato do pedido.formalizado@2 a exige e o validador nao cruza campos.
  IF o.data_evento IS NULL AND (v_tipo = 'evento' OR NOT o.sem_evento) THEN v_falta := v_falta || 'data_evento'::text; END IF;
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
                          OR o.sinal_valor IS NOT NULL OR o.sinal_percentual IS NOT NULL
                          OR o.modo_fiscal IS NOT NULL
                        THEN jsonb_strip_nulls(jsonb_build_object(
                          'condicao', NULLIF(btrim(o.condicao_pagamento), ''),
                          'sinal_percentual', o.sinal_percentual,
                          'sinal_valor', o.sinal_valor,
                          'modo_fiscal', o.modo_fiscal)) END,
      'prazo', jsonb_build_object(
        'entrega_prometida_ate', o.prazo_prometido,
        'data_evento', o.data_evento,
        'prioridade', CASE WHEN o.prioridade_producao IN ('normal', 'prioridade', 'urgente')
                           THEN o.prioridade_producao ELSE 'normal' END),
      'entregas', v_entregas,
      'itens', v_itens)));
END;
$function$;

CREATE OR REPLACE FUNCTION public.pedido_setores_gravar(p_order_id uuid, p_dados jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  o        public.orders%ROWTYPE;
  v_cnpj   text := NULLIF(btrim(COALESCE(p_dados->>'cnpj', '')), '');
  v_tipo   text := NULLIF(btrim(COALESCE(p_dados->>'tipo', '')), '');
  v_data_evento date;
  v_sem_evento  boolean;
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
  -- Nomes e tamanhos do kit personalizado: so vai o que o vendedor digitou, ate 2000 pessoas.
  IF jsonb_typeof(p_dados->'pessoas') <> 'array' AND p_dados ? 'pessoas' AND p_dados->'pessoas' <> 'null'::jsonb THEN
    RAISE EXCEPTION '[PESSOAS_INVALIDAS] A lista de nomes precisa ser uma lista.' USING ERRCODE = 'check_violation';
  END IF;
  IF jsonb_typeof(p_dados->'pessoas') = 'array' AND jsonb_array_length(p_dados->'pessoas') > 2000 THEN
    RAISE EXCEPTION '[PESSOAS_DEMAIS] Um pedido aceita ate 2000 nomes.' USING ERRCODE = 'check_violation';
  END IF;
  IF jsonb_typeof(p_dados->'entregas') = 'array' AND jsonb_array_length(p_dados->'entregas') > 20 THEN
    RAISE EXCEPTION '[ENTREGAS_DEMAIS] Um pedido aceita ate 20 enderecos.' USING ERRCODE = 'check_violation';
  END IF;
  IF NULLIF(btrim(COALESCE(p_dados->>'data_evento', '')), '') IS NOT NULL THEN
    BEGIN
      v_data_evento := (p_dados->>'data_evento')::date;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION '[DATA_DO_EVENTO_INVALIDA] Confira a data do evento.' USING ERRCODE = 'check_violation';
    END;
    IF v_data_evento < current_date THEN
      RAISE EXCEPTION '[DATA_DO_EVENTO_PASSADA] A data do evento do cliente ja passou.' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  IF p_dados ? 'sem_evento' THEN
    IF jsonb_typeof(p_dados->'sem_evento') <> 'boolean' THEN
      RAISE EXCEPTION '[SEM_EVENTO_INVALIDO] Diga sim ou nao a marca de pedido sem evento.' USING ERRCODE = 'check_violation';
    END IF;
    v_sem_evento := (p_dados->>'sem_evento')::boolean;
  END IF;

  UPDATE public.orders SET
    tipo_pedido = COALESCE(v_tipo, tipo_pedido),
    cliente_razao_social = CASE WHEN p_dados ? 'razao_social' THEN left(NULLIF(btrim(p_dados->>'razao_social'), ''), 200) ELSE cliente_razao_social END,
    cliente_cnpj = CASE WHEN p_dados ? 'cnpj' THEN private.cnpj_limpo(v_cnpj) ELSE cliente_cnpj END,
    cliente_inscricao_estadual = CASE WHEN p_dados ? 'inscricao_estadual' THEN left(NULLIF(btrim(p_dados->>'inscricao_estadual'), ''), 30) ELSE cliente_inscricao_estadual END,
    condicao_pagamento = CASE WHEN p_dados ? 'condicao_pagamento' THEN left(NULLIF(btrim(p_dados->>'condicao_pagamento'), ''), 300) ELSE condicao_pagamento END,
    -- A data do evento vence a marca: com data, o pedido tem evento.
    data_evento = COALESCE(v_data_evento, data_evento),
    sem_evento = CASE WHEN v_data_evento IS NOT NULL OR data_evento IS NOT NULL THEN false
                      ELSE COALESCE(v_sem_evento, sem_evento) END,
    entregas = CASE WHEN jsonb_typeof(p_dados->'entregas') = 'array'
                    THEN NULLIF(private.entregas_limpas(p_dados->'entregas'), '[]'::jsonb) ELSE entregas END
  WHERE id = p_order_id;

  UPDATE public.order_items i SET fornecimento = x->>'fornecimento'
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_dados->'itens') = 'array' THEN p_dados->'itens' ELSE '[]' END) x
   WHERE i.order_id = p_order_id AND i.id::text = x->>'id'
     AND x->>'fornecimento' IN ('liso', 'fabricado')
     AND i.fornecimento IS DISTINCT FROM x->>'fornecimento';

  -- Kit personalizado: nomes, modelo e tamanho de cada pessoa, por item.
  UPDATE public.order_items i SET
    pessoas = COALESCE((SELECT jsonb_agg(jsonb_build_object(
                          'nome', left(btrim(q.p->>'nome'), 120),
                          'modelo', NULLIF(left(btrim(COALESCE(q.p->>'modelo', '')), 120), ''),
                          'tamanho', NULLIF(left(btrim(COALESCE(q.p->>'tamanho', '')), 20), ''))
                          ORDER BY q.n)
                        FROM jsonb_array_elements(CASE WHEN jsonb_typeof(x->'pessoas') = 'array'
                                                       THEN x->'pessoas' ELSE '[]' END) WITH ORDINALITY q(p, n)
                       WHERE NULLIF(btrim(COALESCE(q.p->>'nome', '')), '') IS NOT NULL),
                      CASE WHEN x->>'pessoas' = 'null' THEN NULL ELSE i.pessoas END),
    grade_tamanhos = COALESCE(NULLIF(btrim(COALESCE(x->>'grade_tamanhos', '')), ''),
                              CASE WHEN x->>'grade_tamanhos' = 'null' THEN NULL ELSE i.grade_tamanhos END)
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_dados->'itens') = 'array' THEN p_dados->'itens' ELSE '[]' END) x
   WHERE i.order_id = p_order_id AND i.id::text = x->>'id'
     AND (x ? 'pessoas' OR x ? 'grade_tamanhos');

  PERFORM private.pedido_formalizado_publicar(p_order_id);
  RETURN public.pedido_setores_ler(p_order_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.pedido_setores_ler(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    'data_evento', o.data_evento,
    'sem_evento', o.sem_evento,
    'pagamento', COALESCE(p->'dados'->'pagamento', '{}'::jsonb),
    'razao_social', p->'dados'->'cliente'->>'razao_social',
    'cnpj', p->'dados'->'cliente'->>'cnpj',
    'inscricao_estadual', o.cliente_inscricao_estadual,
    'condicao_pagamento', o.condicao_pagamento,
    'entregas', COALESCE(p->'dados'->'entregas', '[]'::jsonb),
    'itens', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', i.id, 'nome', i.product_name, 'quantidade', i.quantity,
                                                          'fornecimento', i.fornecimento, 'tem_produto', i.gifts_produto_id IS NOT NULL,
                                                          'pessoas', COALESCE(i.pessoas, '[]'::jsonb), 'grade_tamanhos', i.grade_tamanhos)
                                        ORDER BY i.created_at, i.id)
                         FROM public.order_items i WHERE i.order_id = o.id AND NOT i.eh_frete), '[]'::jsonb));
END;
$function$;
