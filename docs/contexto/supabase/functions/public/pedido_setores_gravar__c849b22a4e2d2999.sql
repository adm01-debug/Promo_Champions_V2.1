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
$function$
