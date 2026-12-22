CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_approval()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_payload jsonb;
BEGIN
  v_payload := jsonb_build_object(
    'approval_id', NEW.id,
    'workflow_id', NEW.workflow_id,
    'deal_id', NEW.deal_id,
    'deal_name', NEW.deal_name,
    'requester_id', NEW.requester_id,
    'requested_value', NEW.requested_value,
    'original_value', NEW.original_value,
    'discount_percentage', NEW.discount_percentage,
    'status', NEW.status,
    'current_level', NEW.current_level,
    'resolved_at', NEW.resolved_at
  );

  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_webhook_event('approval.requested', 'approval_requests', NEW.id, v_payload);
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'pending' THEN
    -- Decidida: aprovada, rejeitada, expirada ou cancelada. 'pending' nao e
    -- decisao, e o estado inicial.
    PERFORM public.enqueue_webhook_event(
      'approval.decided', 'approval_requests', NEW.id,
      v_payload || jsonb_build_object('previous_status', OLD.status)
    );
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'webhook_outbox falhou para a aprovacao %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
