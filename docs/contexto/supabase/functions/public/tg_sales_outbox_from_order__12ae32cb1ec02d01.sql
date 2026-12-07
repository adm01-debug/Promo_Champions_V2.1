CREATE OR REPLACE FUNCTION public.tg_sales_outbox_from_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_cliente_nome text;
  v_cliente_doc  text;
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

  SELECT c.name, c.cnpj INTO v_cliente_nome, v_cliente_doc
    FROM public.clients c WHERE c.id = NEW.client_id;

  INSERT INTO public.sales_outbox (order_id, payload)
  VALUES (
    NEW.id,
    jsonb_build_object(
      'event', 'venda.aprovada',
      'order_id', NEW.id,
      'order_number', NEW.order_number,
      'quote_id', NEW.quote_id,
      'numero_documento', NEW.order_number,
      'cliente_id', NEW.client_id,
      'cliente_nome', COALESCE(v_cliente_nome, 'Cliente ' || COALESCE(NEW.order_number, '')),
      'cliente_documento', v_cliente_doc,
      'total', NEW.total,
      'subtotal', NEW.subtotal,
      'frete', NEW.shipping,
      'aprovada_em', now()
    )
  )
  ON CONFLICT (order_id, event) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Fila nao vale derrubar a venda (mesma decisao do webhook_outbox).
  RAISE WARNING 'sales_outbox falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
