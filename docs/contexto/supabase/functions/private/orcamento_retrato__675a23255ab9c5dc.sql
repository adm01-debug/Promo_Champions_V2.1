CREATE OR REPLACE FUNCTION private.orcamento_retrato(q quotes)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH linhas AS (
    SELECT jsonb_agg(l.x ORDER BY l.x) AS x
      FROM (SELECT jsonb_build_array(i.product_name, i.quantity, i.unit_price, i.gifts_item_id, i.color_name, i.sku, COALESCE(i.discount_amount, 0)) AS x FROM public.quote_items i WHERE i.quote_id = q.id) l
  ), itens AS (
    SELECT jsonb_agg(l.x ORDER BY l.x) AS x
      FROM (SELECT jsonb_build_array(i.x->>'product_name', trim_scale(CASE WHEN i.x->>'quantity' ~ '^[0-9]+(\.[0-9]+)?$' THEN (i.x->>'quantity')::numeric END),
                     trim_scale(CASE WHEN i.x->>'unit_price' ~ '^[0-9]+(\.[0-9]+)?$' THEN (i.x->>'unit_price')::numeric ELSE 0 END), i.x->>'gifts_item_id', i.x->>'color_name', i.x->>'product_sku') AS x
              FROM jsonb_array_elements(CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]' END) i(x) WHERE jsonb_typeof(i.x) = 'object') l
  )
  SELECT md5(jsonb_build_array(q.total_value, q.subtotal, trim_scale(COALESCE(q.discount_percent, 0)), COALESCE(q.discount_amount, 0), q.currency, q.exchange_rate, linhas.x,
                               CASE WHEN q.external_quote_id IS NOT NULL OR linhas.x IS NULL THEN itens.x END)::text) FROM linhas, itens
$function$
