CREATE OR REPLACE FUNCTION public.manage_stock_on_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('completed', 'won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.status NOT IN ('completed', 'won', 'closed')) THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;

        NEW.stock_reduced := TRUE;
    END IF;
    RETURN NEW;
END;
$function$
