CREATE OR REPLACE FUNCTION public.enqueue_webhook_event(p_event text, p_source_table text, p_source_id uuid, p_payload jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_event IS NULL OR p_source_id IS NULL THEN
    RETURN false;
  END IF;

  -- Dado de teste nao sai para outro sistema.
  IF (p_source_table = 'sales' AND private.venda_e_de_teste(p_source_id))
     OR (p_source_table = 'quotes' AND EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = p_source_id AND q.eh_teste))
     OR (p_source_table = 'clients' AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = p_source_id AND c.eh_teste)) THEN
    RETURN false;
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.webhooks w
     WHERE w.is_active
       AND p_event = ANY (w.events)
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.webhook_outbox (event, source_table, source_id, payload)
  VALUES (
    p_event,
    p_source_table,
    p_source_id,
    jsonb_build_object('event', p_event, 'occurred_at', now()) || COALESCE(p_payload, '{}'::jsonb)
  )
  ON CONFLICT DO NOTHING;

  RETURN true;
END;
$function$
