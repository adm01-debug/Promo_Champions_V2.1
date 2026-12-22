CREATE OR REPLACE FUNCTION private.sync_weekly_xp_from_history()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Só soma na inscrição que já existe. Vendedor fora de liga não gera linha e
  -- não levanta erro: o XP dele não pode ser desfeito por causa do ranking.
  UPDATE public.league_members
     SET weekly_xp = weekly_xp + NEW.xp_amount,
         updated_at = now()
   WHERE salesperson_id = NEW.salesperson_id;

  RETURN NEW;
END;
$function$
