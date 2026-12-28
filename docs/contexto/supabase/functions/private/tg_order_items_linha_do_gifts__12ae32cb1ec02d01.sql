CREATE OR REPLACE FUNCTION private.tg_order_items_linha_do_gifts()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cand jsonb;
BEGIN
  IF NEW.gifts_item_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  v_cand := public.fn_itens_do_orcamento_para_item(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NULL);
  IF COALESCE(jsonb_array_length(v_cand), 0) < 2
     OR jsonb_array_length(v_cand) <> (
       SELECT count(*) FROM public.quote_items i JOIN public.orders o ON o.quote_id = i.quote_id
        WHERE o.id = NEW.order_id AND i.product_name = NEW.product_name
          AND i.quantity = NEW.quantity AND abs(i.unit_price - NEW.unit_price) < 0.005) THEN
    RETURN NEW;
  END IF;
  SELECT (c->>'gifts_item_id')::uuid INTO NEW.gifts_item_id
    FROM jsonb_array_elements(v_cand) c
   WHERE c->>'gifts_item_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
     AND NOT EXISTS (SELECT 1 FROM public.order_items i
                      WHERE i.order_id = NEW.order_id AND i.gifts_item_id = (c->>'gifts_item_id')::uuid)
   ORDER BY (NULLIF(btrim(NEW.color_name), '') IS NOT DISTINCT FROM NULLIF(btrim(c->>'color_name'), '')) DESC,
            c->>'gifts_item_id'
   LIMIT 1;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'linha do Gifts nao encontrada para o item %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
