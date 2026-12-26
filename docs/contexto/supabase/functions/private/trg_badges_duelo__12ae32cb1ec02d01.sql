CREATE OR REPLACE FUNCTION private.trg_badges_duelo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.weekly_matchups m
   WHERE m.winner_id = NEW.winner_id
     AND m.status = 'completed'
     AND m.week_start >= (private.badges_desde() AT TIME ZONE 'America/Sao_Paulo')::date;
  PERFORM private.conceder_badges(NEW.winner_id, 'h2h_wins', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badges de duelo falharam para %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
