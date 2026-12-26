CREATE OR REPLACE FUNCTION private.follow_up_marca_ativacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  -- O valor enviado pelo cliente é ignorado: a data é sempre a do servidor.
  IF NEW.cadence_alerts_enabled IS TRUE THEN
    NEW.cadence_alerts_since := CASE
      WHEN TG_OP = 'UPDATE' AND OLD.cadence_alerts_enabled IS TRUE
        THEN coalesce(OLD.cadence_alerts_since, now())
      ELSE now()
    END;
  ELSE
    NEW.cadence_alerts_since := NULL;
  END IF;

  IF NEW.auto_reactivate_class_a IS TRUE THEN
    NEW.auto_reactivate_since := CASE
      WHEN TG_OP = 'UPDATE' AND OLD.auto_reactivate_class_a IS TRUE
        THEN coalesce(OLD.auto_reactivate_since, now())
      ELSE now()
    END;
  ELSE
    NEW.auto_reactivate_since := NULL;
  END IF;

  RETURN NEW;
END;
$function$
