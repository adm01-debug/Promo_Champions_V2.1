CREATE OR REPLACE FUNCTION public.carimbar_decisor_excecao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.decisao IS NOT NULL THEN
      IF NEW.decidido_por IS NULL THEN
        NEW.decidido_por := auth.uid();
      END IF;
      IF NEW.decidido_em IS NULL THEN
        NEW.decidido_em := now();
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: so carimba quando a decisao em si mudou.
  IF NEW.decisao IS DISTINCT FROM OLD.decisao AND NEW.decisao IS NOT NULL THEN
    IF NEW.decidido_por IS NOT DISTINCT FROM OLD.decidido_por THEN
      NEW.decidido_por := COALESCE(auth.uid(), NEW.decidido_por);
    END IF;
    IF NEW.decidido_em IS NOT DISTINCT FROM OLD.decidido_em THEN
      NEW.decidido_em := now();
    END IF;
  END IF;

  RETURN NEW;
END;
$function$
