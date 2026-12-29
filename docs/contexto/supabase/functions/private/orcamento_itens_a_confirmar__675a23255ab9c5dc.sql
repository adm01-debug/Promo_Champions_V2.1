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
$function$
