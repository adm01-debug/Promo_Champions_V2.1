CREATE OR REPLACE FUNCTION private.trg_badges_reacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.feed_reactions r
   WHERE r.salesperson_id = NEW.salesperson_id
     AND r.created_at >= private.badges_desde();
  PERFORM private.conceder_badges(NEW.salesperson_id, 'feed_reactions', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge de reacoes falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
