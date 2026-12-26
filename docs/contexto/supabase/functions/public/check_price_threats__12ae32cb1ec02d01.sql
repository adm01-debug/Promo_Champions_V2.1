CREATE OR REPLACE FUNCTION public.check_price_threats()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.price > 0 THEN
        INSERT INTO public.price_alerts (product_id, alert_type, new_price, is_read)
        VALUES (NEW.product_id, 'competitor_threat', NEW.price, false);
    END IF;

    RETURN NEW;
END;
$function$
