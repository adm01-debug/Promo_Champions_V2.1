CREATE OR REPLACE FUNCTION public.enqueue_v4_callback()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_agora  timestamptz := clock_timestamp();
  v_evento jsonb;
BEGIN
  IF NEW.external_quote_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  v_evento := private.v4_callback_evento(NEW, v_agora);
  IF v_evento IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.v4_callback_dead_letters (
    external_quote_id, quote_id, event_type, payload, next_retry_at, created_at
  )
  VALUES (
    NEW.external_quote_id,
    NEW.id,
    v_evento->>'event_type',
    v_evento,
    v_agora,
    -- o dispatcher ordena por created_at: duas mudancas na mesma transacao
    -- (ex.: approved -> converted) precisam sair na ordem em que aconteceram.
    v_agora
  );

  RETURN NEW;
END;
$function$
