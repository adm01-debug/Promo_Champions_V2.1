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
$function$
