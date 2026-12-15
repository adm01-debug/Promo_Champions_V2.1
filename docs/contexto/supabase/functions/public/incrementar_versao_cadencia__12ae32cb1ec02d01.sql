CREATE OR REPLACE FUNCTION public.incrementar_versao_cadencia()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF (to_jsonb(NEW) - 'version' - 'updated_at')
     IS DISTINCT FROM (to_jsonb(OLD) - 'version' - 'updated_at') THEN
    NEW.version := OLD.version + 1;
  END IF;
  RETURN NEW;
END;
$function$
