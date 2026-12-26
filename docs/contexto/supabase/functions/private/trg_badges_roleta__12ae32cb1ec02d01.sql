CREATE OR REPLACE FUNCTION private.trg_badges_roleta()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.prize_wheel_spins g
   WHERE g.salesperson_id = NEW.salesperson_id
     AND g.spun_at >= private.badges_desde();
  PERFORM private.conceder_badges(NEW.salesperson_id, 'wheel_prizes', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge da roleta falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
