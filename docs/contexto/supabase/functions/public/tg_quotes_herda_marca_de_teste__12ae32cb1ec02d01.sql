CREATE OR REPLACE FUNCTION public.tg_quotes_herda_marca_de_teste()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.eh_teste = false AND NEW.client_id IS NOT NULL THEN
    SELECT c.eh_teste INTO NEW.eh_teste
    FROM public.clients c WHERE c.id = NEW.client_id;
  END IF;
  RETURN NEW;
END;
$function$
