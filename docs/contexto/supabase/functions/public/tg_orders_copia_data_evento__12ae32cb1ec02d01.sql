CREATE OR REPLACE FUNCTION public.tg_orders_copia_data_evento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.data_evento IS NULL AND NEW.quote_id IS NOT NULL THEN
    SELECT q.data_evento INTO NEW.data_evento
    FROM public.quotes q
    WHERE q.id = NEW.quote_id;
  END IF;
  RETURN NEW;
END;
$function$
