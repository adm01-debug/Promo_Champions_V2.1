CREATE OR REPLACE FUNCTION public.incrementar_versao_cadencia_por_passo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_cadence_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_cadence_id := OLD.cadence_id;
  ELSE
    v_cadence_id := NEW.cadence_id;
  END IF;

  UPDATE public.cadences
     SET version = version + 1,
         updated_at = now()
   WHERE id = v_cadence_id;
  RETURN NULL;
END;
$function$
