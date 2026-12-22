CREATE OR REPLACE FUNCTION public.sync_product_stock_from_log()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.product_id IS NOT NULL THEN
    UPDATE public.products
       SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) + NEW.change_amount)
     WHERE id = NEW.product_id;
  END IF;
  RETURN NEW;
END;
$function$
