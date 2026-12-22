CREATE OR REPLACE FUNCTION public.tg_supply_outbox_produto_sku()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sku text;
BEGIN
  IF NEW.order_item_id IS NOT NULL
     AND NULLIF(btrim(COALESCE(NEW.payload ->> 'produto_sku', '')), '') IS NULL THEN
    SELECT NULLIF(btrim(i.sku), '') INTO v_sku FROM public.order_items i WHERE i.id = NEW.order_item_id;
    IF v_sku IS NOT NULL THEN
      NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || jsonb_build_object('produto_sku', v_sku);
    END IF;
  END IF;
  RETURN NEW;
END;
$function$
