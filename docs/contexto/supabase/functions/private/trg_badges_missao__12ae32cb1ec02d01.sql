CREATE OR REPLACE FUNCTION private.trg_badges_missao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.daily_challenge_progress p
   WHERE p.salesperson_id = NEW.salesperson_id
     AND p.completed_at >= private.badges_desde();
  PERFORM private.conceder_badges(NEW.salesperson_id, 'daily_missions', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge de missoes falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
