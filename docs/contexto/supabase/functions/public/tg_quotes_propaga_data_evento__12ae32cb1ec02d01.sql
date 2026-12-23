CREATE OR REPLACE FUNCTION public.tg_quotes_propaga_data_evento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.data_evento IS DISTINCT FROM OLD.data_evento
     AND NEW.data_evento IS NOT NULL THEN
    UPDATE public.orders o
       SET data_evento = NEW.data_evento
     WHERE o.quote_id = NEW.id
       AND (o.data_evento IS NULL OR o.data_evento = OLD.data_evento);
  END IF;
  RETURN NEW;
END;
$function$
