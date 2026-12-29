CREATE OR REPLACE FUNCTION private.tg_order_items_valor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cand jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() THEN
      NEW.cortesia := OLD.cortesia;
    END IF;
  ELSE
    IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() THEN
      NEW.cortesia := false;
    END IF;
    IF NEW.unit_price <= 0 AND NOT NEW.cortesia THEN
      v_cand := public.fn_itens_do_orcamento_para_item(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.gifts_item_id);
      NEW.cortesia := COALESCE(jsonb_array_length(v_cand) = 1 AND v_cand->0->'cortesia' = 'true'::jsonb AND private.item_a_confirmar(v_cand->0) IS NULL, false);
      -- Orcamento feito aqui: a mesma regra de private.orcamento_itens_a_confirmar, que olha so o nome.
      NEW.cortesia := NEW.cortesia OR EXISTS (SELECT 1 FROM public.orders o JOIN public.quotes q ON q.id = o.quote_id AND q.external_quote_id IS NULL,
             jsonb_array_elements(CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]' END) i(x)
        WHERE o.id = NEW.order_id AND i.x->>'product_name' = NEW.product_name AND i.x->'cortesia' = 'true'::jsonb AND private.item_a_confirmar(i.x || '{"unit_price": 0}') IS NULL);
    END IF;
  END IF;
  IF COALESCE(NEW.unit_price, 0) <= 0 AND NOT NEW.eh_frete AND NOT NEW.cortesia THEN
    RAISE EXCEPTION '[ITEM_SEM_VALOR] O item % esta sem valor. Confirme o preco, ou peca a gestao para marcar como cortesia.', NEW.product_name USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
