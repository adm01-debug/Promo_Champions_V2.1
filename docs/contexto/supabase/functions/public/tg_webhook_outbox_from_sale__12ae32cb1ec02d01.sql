CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_payload  jsonb;
  v_cliente  text;
  v_vendedor text;
BEGIN
  SELECT c.name INTO v_cliente FROM public.clients c WHERE c.id = NEW.client_id;
  SELECT sp.name INTO v_vendedor FROM public.salespeople sp WHERE sp.id = NEW.salesperson_id;

  v_payload := jsonb_build_object(
    'deal_id', NEW.id,
    'status', NEW.status,
    'deal_status', NEW.deal_status,
    'stage', NEW.stage,
    'amount', NEW.amount,
    'client_id', NEW.client_id,
    'client_name', COALESCE(v_cliente, NEW.client_name),
    'salesperson_id', NEW.salesperson_id,
    'salesperson_name', v_vendedor,
    'product_name', NEW.product_name,
    'loss_reason', NEW.loss_reason,
    'closed_at', NEW.closed_at
  );

  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_webhook_event('deal.created', 'sales', NEW.id, v_payload);
  ELSE
    -- deal.updated so quando muda algo que o assinante consegue ver; nao
    -- vale disparar webhook por carimbo de updated_at ou campo interno.
    IF NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.stage IS DISTINCT FROM OLD.stage
       OR NEW.salesperson_id IS DISTINCT FROM OLD.salesperson_id
       OR NEW.client_id IS DISTINCT FROM OLD.client_id
       OR NEW.product_name IS DISTINCT FROM OLD.product_name THEN
      PERFORM public.enqueue_webhook_event('deal.updated', 'sales', NEW.id, v_payload);
    END IF;

    IF NEW.stage IS DISTINCT FROM OLD.stage THEN
      PERFORM public.enqueue_webhook_event(
        'deal.stage_changed', 'sales', NEW.id,
        v_payload || jsonb_build_object('previous_stage', OLD.stage)
      );
    END IF;
  END IF;

  -- Ganho/perdido: deal_status e derivado de status ('completed' cobre
  -- completed/won/closed, 'lost' cobre lost/cancelled), mesmo critério do
  -- trilho de win/loss em 20261201234500.
  IF NEW.deal_status = 'completed'
     AND (TG_OP = 'INSERT' OR OLD.deal_status IS DISTINCT FROM NEW.deal_status) THEN
    PERFORM public.enqueue_webhook_event('deal.won', 'sales', NEW.id, v_payload);
  ELSIF NEW.deal_status = 'lost'
     AND (TG_OP = 'INSERT' OR OLD.deal_status IS DISTINCT FROM NEW.deal_status) THEN
    PERFORM public.enqueue_webhook_event('deal.lost', 'sales', NEW.id, v_payload);
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Webhook nao vale derrubar o registro da venda (mesma decisao do gatilho de
  -- XP em 20261201200000 e do outbox de win/loss).
  RAISE WARNING 'webhook_outbox falhou para a venda %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
