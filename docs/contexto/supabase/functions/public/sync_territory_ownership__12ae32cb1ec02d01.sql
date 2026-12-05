CREATE OR REPLACE FUNCTION public.sync_territory_ownership()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Um território pertence ao vínculo da venda (territory_id), nunca ao nome
  -- do produto.
  PERFORM private.sincronizar_territorio(COALESCE(NEW.territory_id, OLD.territory_id));
  RETURN COALESCE(NEW, OLD);
END;
$function$
