CREATE OR REPLACE FUNCTION private.trg_badges_liga()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF private.badges_desde() IS NOT NULL
     AND (SELECT tier FROM public.leagues WHERE id = NEW.league_id) >= 4
     AND (SELECT tier FROM public.leagues WHERE id = OLD.league_id) < 4 THEN
    PERFORM private.conceder_badges(NEW.salesperson_id, 'diamond_league', 1);
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge de liga falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
