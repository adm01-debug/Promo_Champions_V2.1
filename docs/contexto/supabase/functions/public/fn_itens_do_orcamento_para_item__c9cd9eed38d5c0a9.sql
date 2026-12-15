CREATE OR REPLACE FUNCTION public.fn_itens_do_orcamento_para_item(p_order_id uuid, p_product_name text, p_quantity integer, p_unit_price numeric, p_gifts_item_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH itens AS (
    SELECT it.item
      FROM public.orders o
      JOIN public.quotes q ON q.id = o.quote_id
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]'::jsonb END
      ) AS it(item)
     WHERE o.id = p_order_id
  ),
  por_gifts AS (
    SELECT item FROM itens
     WHERE p_gifts_item_id IS NOT NULL
       AND (item ->> 'gifts_item_id') ~ '^[0-9a-fA-F-]{36}$'
       AND (item ->> 'gifts_item_id')::uuid = p_gifts_item_id
  ),
  por_igual AS (
    SELECT item FROM itens
     WHERE p_product_name IS NOT NULL
       AND item ->> 'product_name' = p_product_name
       AND (item ->> 'quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$'
       AND ROUND((item ->> 'quantity')::numeric)::int = p_quantity
       AND (
         p_unit_price IS NULL
         OR (item ->> 'unit_price') IS NULL
         OR abs((item ->> 'unit_price')::numeric - p_unit_price) < 0.005
       )
  )
  SELECT jsonb_agg(DISTINCT item)
    FROM (
      SELECT item FROM por_gifts
      UNION ALL
      SELECT item FROM por_igual WHERE NOT EXISTS (SELECT 1 FROM por_gifts)
    ) c;
$function$
