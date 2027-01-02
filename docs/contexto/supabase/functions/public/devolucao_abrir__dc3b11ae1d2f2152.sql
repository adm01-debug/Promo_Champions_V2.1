CREATE OR REPLACE FUNCTION public.devolucao_abrir(p_order_id uuid, p_tipo text, p_itens jsonb, p_motivo text, p_chave_envio text, p_motivo_codigo text, p_coletar boolean DEFAULT false)
 RETURNS TABLE(caso_id uuid, numero text, tipo text, situacao text, desfecho text, aberto_em timestamp with time zone, encerrado_em timestamp with time zone, motivo text, vendedor text, ja_existia boolean, itens jsonb, frentes jsonb, historico jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid    uuid := auth.uid();
  v_vend   uuid := public.get_current_salesperson_id();
  v_pedido public.orders%ROWTYPE;
  v_linha  record;
  v_id     uuid;
  v_existe public.devolucao_caso%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_pedido FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_pedido.id IS NULL
     OR NOT (public.is_admin_or_manager(v_uid)
             OR (v_vend IS NOT NULL AND v_pedido.salesperson_id = v_vend)) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF char_length(btrim(COALESCE(p_chave_envio, ''))) < 8 THEN
    RAISE EXCEPTION '[CHAVE_OBRIGATORIA] Reenvio sem chave de identificacao.' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO v_existe FROM public.devolucao_caso WHERE chave_envio = btrim(p_chave_envio);
  IF FOUND THEN
    -- a chave de reenvio vale so para o pedido em que foi usada
    IF v_existe.order_id <> p_order_id THEN
      RAISE EXCEPTION '[CHAVE_EM_USO] Este envio ja foi usado em outro pedido.' USING ERRCODE = 'check_violation';
    END IF;
    RETURN QUERY SELECT v_existe.id, v_pedido.order_number, v_existe.tipo, v_existe.situacao, v_existe.desfecho,
      v_existe.aberto_em, v_existe.encerrado_em, v_existe.motivo, s.name, true,
      COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id', i.order_item_id, 'produto', oi.product_name,
                   'quantidade', i.quantidade) ORDER BY oi.product_name)
                 FROM public.devolucao_item i JOIN public.order_items oi ON oi.id = i.order_item_id WHERE i.caso_id = v_existe.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', f.frente, 'situacao', f.situacao, 'observacao', f.observacao, 'versao', f.versao) ORDER BY f.frente)
                 FROM public.devolucao_frente f WHERE f.caso_id = v_existe.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', h.frente, 'de', h.de_situacao, 'para', h.para_situacao, 'quando', h.quando, 'observacao', h.observacao) ORDER BY h.quando, (h.frente IS NULL))
                 FROM public.devolucao_historico h WHERE h.caso_id = v_existe.id), '[]'::jsonb)
      FROM public.salespeople s WHERE s.id = v_existe.salesperson_id;
    RETURN;
  END IF;
  IF p_tipo IS NULL OR p_tipo NOT IN ('devolucao', 'troca') THEN
    RAISE EXCEPTION '[TIPO_INVALIDO] Escolha devolucao ou troca.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION '[ITENS_OBRIGATORIOS] Informe ao menos um item.' USING ERRCODE = 'check_violation';
  END IF;
  IF char_length(btrim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Explique o motivo da devolucao ou troca.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_motivo_codigo IS NULL OR p_motivo_codigo NOT IN ('defeito_fabricacao', 'erro_gravacao', 'item_errado',
       'quantidade_errada', 'avaria_transporte', 'atraso', 'desistencia', 'outro') THEN
    RAISE EXCEPTION '[MOTIVO_CODIGO_OBRIGATORIO] Escolha o tipo do motivo.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_pedido.status = 'cancelled' THEN
    RAISE EXCEPTION '[PEDIDO_CANCELADO] Pedido cancelado nao aceita devolucao ou troca.' USING ERRCODE = 'check_violation';
  END IF;

  -- valida itens numa passada: repetido, de outro pedido, quantidade fora do limite
  FOR v_linha IN
    SELECT e->>'item_id' AS item_id, (e->>'quantidade')::numeric AS quantidade,
           count(*) OVER (PARTITION BY e->>'item_id') AS vezes,
           i.id, i.quantity, i.eh_frete
      FROM jsonb_array_elements(p_itens) e
      LEFT JOIN public.order_items i ON i.id::text = e->>'item_id' AND i.order_id = p_order_id
  LOOP
    IF v_linha.id IS NULL OR v_linha.vezes > 1 OR v_linha.eh_frete
       OR v_linha.quantidade IS NULL OR v_linha.quantidade <= 0
       OR v_linha.quantidade <> trunc(v_linha.quantidade)
       OR v_linha.quantidade > v_linha.quantity THEN
      RAISE EXCEPTION '[ITEM_INVALIDO] Item repetido, de outro pedido, ou quantidade fora do limite do pedido.'
        USING ERRCODE = 'check_violation';
    END IF;
    -- o que ja esta em caso aberto, ou ja voltou, nao se devolve de novo
    IF v_linha.quantidade + COALESCE((
         SELECT sum(i.quantidade) FROM public.devolucao_item i JOIN public.devolucao_caso c ON c.id = i.caso_id
          WHERE c.order_id = p_order_id AND i.order_item_id = v_linha.id
            AND (c.situacao IN ('aberta', 'em_andamento') OR (c.tipo = 'devolucao' AND c.situacao = 'concluida'))
       ), 0) > v_linha.quantity THEN
      -- o segundo caso do mesmo tipo tem a sua propria recusa, logo abaixo
      IF NOT EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.order_id = p_order_id
                       AND c.tipo = p_tipo AND c.situacao IN ('aberta', 'em_andamento')) THEN
        RAISE EXCEPTION '[QUANTIDADE_JA_EM_CASO] A quantidade somada aos casos anteriores passa a do pedido.'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  END LOOP;

  IF EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.order_id = p_order_id
               AND c.tipo = p_tipo AND c.situacao IN ('aberta', 'em_andamento')) THEN
    RAISE EXCEPTION '[CASO_ABERTO] Este pedido ja tem um caso deste tipo em andamento.' USING ERRCODE = 'unique_violation';
  END IF;

  INSERT INTO public.devolucao_caso (order_id, client_id, salesperson_id, tipo, motivo, motivo_codigo, coletar, aberto_por, chave_envio, eh_teste)
  VALUES (p_order_id, v_pedido.client_id, v_pedido.salesperson_id, p_tipo, btrim(p_motivo), p_motivo_codigo,
          COALESCE(p_coletar, false), v_uid, btrim(p_chave_envio), v_pedido.eh_teste)
  RETURNING id INTO v_id;

  INSERT INTO public.devolucao_item (caso_id, order_item_id, quantidade)
  SELECT v_id, (e->>'item_id')::uuid, (e->>'quantidade')::int
    FROM jsonb_array_elements(p_itens) e;

  INSERT INTO public.devolucao_frente (caso_id, frente)
  VALUES (v_id, 'logistica'), (v_id, 'nota'), (v_id, 'reposicao');

  INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, quem, observacao)
  VALUES (v_id, NULL, NULL, 'aberta', v_uid, btrim(p_motivo));

  -- encaminhamento aos outros sistemas: fica na caixa de saida, na mesma transacao do caso
  IF NOT COALESCE(v_pedido.eh_teste, false) THEN
    PERFORM public.eventos_publicar(
      'devolucao.solicitada', 'promo_champions',
      jsonb_strip_nulls(jsonb_build_object(
        'pedido_numero', COALESCE(NULLIF(btrim(v_pedido.order_number), ''), p_order_id::text),
        'solicitada_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
        -- so a devolucao do pedido inteiro conta como total; troca nao estorna nada
        'total', p_tipo = 'devolucao' AND NOT EXISTS (
            SELECT 1 FROM public.order_items i
             WHERE i.order_id = p_order_id AND NOT i.eh_frete
               AND i.quantity > COALESCE((SELECT d.quantidade FROM public.devolucao_item d
                                           WHERE d.caso_id = v_id AND d.order_item_id = i.id), 0)),
        'motivo_codigo', p_motivo_codigo,
        'desfecho_pedido', CASE WHEN p_tipo = 'troca' THEN 'reposicao' END,
        'coletar', COALESCE(p_coletar, false),
        'itens', (SELECT jsonb_agg(jsonb_build_object('champions_item_id', d.order_item_id::text, 'quantidade', d.quantidade))
                    FROM public.devolucao_item d WHERE d.caso_id = v_id))),
      jsonb_strip_nulls(jsonb_build_object('champions_devolucao_id', v_id::text,
        'champions_pedido_id', p_order_id::text, 'singu_empresa_id', v_pedido.singu_empresa_id::text)),
      'devolucao:' || v_id || ':solicitada', 1);
  END IF;

  RETURN QUERY SELECT c.id, v_pedido.order_number, c.tipo, c.situacao, c.desfecho, c.aberto_em,
      c.encerrado_em, c.motivo, s.name, false,
      COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id', i.order_item_id, 'produto', oi.product_name, 'quantidade', i.quantidade) ORDER BY oi.product_name)
                 FROM public.devolucao_item i JOIN public.order_items oi ON oi.id = i.order_item_id WHERE i.caso_id = c.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', f.frente, 'situacao', f.situacao, 'observacao', f.observacao, 'versao', f.versao) ORDER BY f.frente)
                 FROM public.devolucao_frente f WHERE f.caso_id = c.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', h.frente, 'de', h.de_situacao, 'para', h.para_situacao, 'quando', h.quando, 'observacao', h.observacao) ORDER BY h.quando, (h.frente IS NULL))
                 FROM public.devolucao_historico h WHERE h.caso_id = c.id), '[]'::jsonb)
    FROM public.devolucao_caso c JOIN public.salespeople s ON s.id = c.salesperson_id
   WHERE c.id = v_id;
END;
$function$
