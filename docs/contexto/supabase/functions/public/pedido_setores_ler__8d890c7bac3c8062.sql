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
$function$
