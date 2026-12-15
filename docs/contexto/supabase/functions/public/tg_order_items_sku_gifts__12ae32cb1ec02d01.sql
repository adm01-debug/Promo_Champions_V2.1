CREATE OR REPLACE FUNCTION public.tg_order_items_sku_gifts()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NULLIF(btrim(NEW.sku), '') IS NULL THEN
    NEW.sku := public.fn_sku_gifts_do_item_pedido(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price);
  END IF;
  RETURN NEW;
END;
$function$
