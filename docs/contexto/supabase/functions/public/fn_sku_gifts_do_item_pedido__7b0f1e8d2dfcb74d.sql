CREATE OR REPLACE FUNCTION public.fn_sku_gifts_do_item_pedido(p_order_id uuid, p_product_name text, p_quantity integer, p_unit_price numeric)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN count(DISTINCT qi.sku) = 1
                   AND count(*) FILTER (WHERE qi.sku IS NULL) = 0
              THEN min(qi.sku) END
    FROM public.orders o
    JOIN public.quote_items qi ON qi.quote_id = o.quote_id
   WHERE o.id = p_order_id
     AND qi.product_name = p_product_name
     AND qi.quantity = p_quantity
     AND qi.unit_price = p_unit_price;
$function$
