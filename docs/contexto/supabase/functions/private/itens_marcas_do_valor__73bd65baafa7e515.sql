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
$function$
