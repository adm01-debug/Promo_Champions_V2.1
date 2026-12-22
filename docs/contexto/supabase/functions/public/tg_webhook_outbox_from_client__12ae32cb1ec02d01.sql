CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_client()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.enqueue_webhook_event(
    'client.created', 'clients', NEW.id,
    jsonb_build_object(
      'client_id', NEW.id,
      'name', NEW.name,
      'company', NEW.company,
      'email', NEW.email,
      'phone', NEW.phone,
      'cnpj', NEW.cnpj,
      'lead_source', NEW.lead_source
    )
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'webhook_outbox falhou para o cliente %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
