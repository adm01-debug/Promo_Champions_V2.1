CREATE OR REPLACE FUNCTION public.tg_sales_outbox_from_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN NEW;
  END IF;
  IF COALESCE(NEW.credit_status, 'nao_aplicavel') NOT IN ('nao_aplicavel', 'aprovado') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND OLD.status IS NOT DISTINCT FROM NEW.status
     AND OLD.credit_status IS NOT DISTINCT FROM NEW.credit_status THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.sales_outbox (order_id, payload)
  VALUES (NEW.id, public.fn_sales_outbox_payload(NEW.id))
  ON CONFLICT (order_id, event) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Fila nao vale derrubar a venda (mesma decisao da migration original).
  RAISE WARNING 'sales_outbox falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
