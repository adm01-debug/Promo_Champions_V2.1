CREATE OR REPLACE FUNCTION private.premiar_venda_criada_como_ganha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM private.creditar_giro(NEW.salesperson_id, 'venda', NEW.id::text, 1);
  RETURN NEW;
END;
$function$
