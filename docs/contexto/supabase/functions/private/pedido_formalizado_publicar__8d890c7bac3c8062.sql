CREATE OR REPLACE FUNCTION private.pedido_formalizado_publicar(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  IF private.pedido_de_teste_retido(p_order_id) THEN
    RETURN jsonb_build_object('publicado', false, 'motivo', 'pedido_de_teste');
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
$function$
