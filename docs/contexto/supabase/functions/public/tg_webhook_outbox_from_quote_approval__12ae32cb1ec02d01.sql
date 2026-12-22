CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_quote_approval()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ev public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF NEW.status <> 'approved'
     OR OLD.status IS NOT DISTINCT FROM NEW.status
     OR NEW.approval_evidence_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = NEW.approval_evidence_id;

  PERFORM public.enqueue_webhook_event(
    'orcamento.aprovado', 'quotes', NEW.id,
    jsonb_build_object(
      'quote_id', NEW.id,
      'quote_number', NEW.quote_number,
      'external_quote_id', NEW.external_quote_id,
      'client_id', NEW.client_id,
      'client_name', NEW.client_name,
      'total_value', NEW.total_value,
      'salesperson_id', NEW.created_by,
      'approved_at', NEW.approved_at,
      'approved_by', NEW.approved_by,
      'approval_channel', NEW.approval_channel,
      'evidence', jsonb_build_object(
        'id', v_ev.id,
        'source', v_ev.source,
        'sender_email', v_ev.sender_email,
        'sender_domain', v_ev.sender_domain,
        'message_id', v_ev.message_id,
        'received_at', v_ev.received_at,
        'free_email_override', v_ev.override_by IS NOT NULL
      )
    )
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Webhook não derruba a aprovação (mesma decisão do outbox de vendas).
  RAISE WARNING 'webhook_outbox falhou para o orçamento %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
