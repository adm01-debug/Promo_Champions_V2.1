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
