CREATE OR REPLACE FUNCTION private.tg_evento_destinos_ligado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NEW.ativo AND (TG_OP = 'INSERT' OR NOT OLD.ativo) THEN
    INSERT INTO private.destino_ligado (destino, ligado_em) VALUES (NEW.nome, now()) ON CONFLICT (destino) DO UPDATE SET ligado_em = EXCLUDED.ligado_em;
  END IF;
  RETURN NULL;
END;
$function$
