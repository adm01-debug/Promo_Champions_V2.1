CREATE OR REPLACE FUNCTION private.tg_mudanca_segura_o_vencimento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL
     OR NEW.status IS DISTINCT FROM 'expired' OR OLD.status IS NOT DISTINCT FROM 'expired'
     OR NOT EXISTS (SELECT 1 FROM public.orcamento_mudanca m WHERE m.quote_id = OLD.id AND m.resolvida_em IS NULL) THEN
    RETURN NEW;
  END IF;
  -- So a situacao mudaria (rotina diaria): nada a gravar, e nenhum outro gatilho dispara.
  IF to_jsonb(NEW) - 'status' - 'version' - 'updated_at' = to_jsonb(OLD) - 'status' - 'version' - 'updated_at' THEN
    RETURN NULL;
  END IF;
  NEW.status := OLD.status;
  RETURN NEW;
END;
$function$
