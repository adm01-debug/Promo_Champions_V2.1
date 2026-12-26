CREATE OR REPLACE FUNCTION private.fixar_data_atividade()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.created_at := OLD.created_at;
    ELSE
      NEW.created_at := now();
    END IF;
  END IF;
  RETURN NEW;
END;
$function$
