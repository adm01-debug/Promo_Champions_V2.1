CREATE OR REPLACE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Venda sem território não conquista nada; o núcleo também retorna cedo
    -- com NULL, mas sair aqui evita a chamada.
    IF NEW.territory_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Núcleo único: recomputa totais, decide o dono e grava territory_history.
    PERFORM private.sincronizar_territorio(NEW.territory_id);

    RETURN NEW;
END;
$function$
