CREATE OR REPLACE FUNCTION public.tg_winloss_enqueue_from_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event text;
  v_cliente text;
  v_vendedor text;
BEGIN
  -- deal_status e GENERATED a partir de status: 'completed' cobre
  -- completed/won/closed e 'lost' cobre lost/cancelled.
  v_event := CASE NEW.deal_status
               WHEN 'completed' THEN 'winloss.deal.won'
               WHEN 'lost'      THEN 'winloss.deal.lost'
               ELSE NULL
             END;
  IF v_event IS NULL THEN
    RETURN NEW;
  END IF;

  -- Sem assinante ativo para o evento, a linha nao teria destino.
  IF NOT EXISTS (
    SELECT 1
      FROM public.winloss_webhook_subscriptions s
     WHERE s.active
       AND v_event = ANY (s.events)
  ) THEN
    RETURN NEW;
  END IF;

  SELECT c.name INTO v_cliente
    FROM public.clients c
   WHERE c.id = NEW.client_id;

  SELECT sp.name INTO v_vendedor
    FROM public.salespeople sp
   WHERE sp.id = NEW.salesperson_id;

  INSERT INTO public.winloss_webhook_outbox (sale_id, event, payload)
  VALUES (
    NEW.id,
    v_event,
    jsonb_build_object(
      'event', v_event,
      'deal_id', NEW.id,
      'deal_status', NEW.deal_status,
      'raw_status', NEW.status,
      'amount', NEW.amount,
      'client_id', NEW.client_id,
      'client_name', COALESCE(v_cliente, NEW.client_name),
      'salesperson_id', NEW.salesperson_id,
      'salesperson_name', v_vendedor,
      'product_name', NEW.product_name,
      'loss_reason', NEW.loss_reason,
      'competitor_name', NEW.competitor_name,
      'closed_at', NEW.closed_at,
      'source', 'promo_champions'
    )
  )
  ON CONFLICT (sale_id, event) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Webhook nao vale derrubar o registro da venda (mesma decisao do gatilho de
  -- XP em 20261201200000). A falha fica no log do Postgres.
  RAISE WARNING 'winloss outbox falhou para a venda %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
