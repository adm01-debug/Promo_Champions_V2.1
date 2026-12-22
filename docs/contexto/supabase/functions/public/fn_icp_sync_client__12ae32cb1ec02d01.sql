CREATE OR REPLACE FUNCTION public.fn_icp_sync_client()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.deleted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.icp_data (client_id, ramo_atividade)
    VALUES (NEW.id, NEW.ramo_atividade)
    ON CONFLICT (client_id) DO NOTHING;
    RETURN NEW;
  END IF;

  -- UPDATE de ramo_atividade/deleted_at: garante a linha (cliente restaurado ou
  -- criado antes deste trigger) sem sobrescrever edicao manual do ramo.
  INSERT INTO public.icp_data (client_id, ramo_atividade)
  VALUES (NEW.id, NEW.ramo_atividade)
  ON CONFLICT (client_id) DO NOTHING;

  IF NEW.ramo_atividade IS DISTINCT FROM OLD.ramo_atividade THEN
    UPDATE public.icp_data
       SET ramo_atividade = NEW.ramo_atividade
     WHERE client_id = NEW.id
       AND (ramo_atividade IS NULL
            OR ramo_atividade IS NOT DISTINCT FROM OLD.ramo_atividade);
  END IF;

  RETURN NEW;
END;
$function$
