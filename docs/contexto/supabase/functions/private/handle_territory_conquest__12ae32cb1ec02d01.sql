CREATE OR REPLACE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    PERFORM private.sincronizar_territorio(COALESCE(NEW.territory_id, OLD.territory_id));
    RETURN COALESCE(NEW, OLD);
END;
$function$
