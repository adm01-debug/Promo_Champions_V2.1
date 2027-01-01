CREATE OR REPLACE FUNCTION private.premiar_vencedor_da_batalha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF private.creditar_giro(NEW.winner_id, 'batalha', NEW.id::text, 2) AND NEW.xp_reward > 0 THEN
    INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
    VALUES (NEW.winner_id, NEW.xp_reward, 'battle', NEW.id::text, 'Vitória na Batalha: ' || NEW.title);
  END IF;
  RETURN NEW;
END;
$function$
