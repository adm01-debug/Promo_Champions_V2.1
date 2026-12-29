CREATE OR REPLACE FUNCTION private.tg_outbox_entregas_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF EXISTS (SELECT 1 FROM public.outbox o WHERE o.evento_id = NEW.evento_id AND (private.aviso_fica_guardado(o.ids) OR private.aviso_e_de_antes(NEW.destino, o.ocorrido_em))) THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$function$
