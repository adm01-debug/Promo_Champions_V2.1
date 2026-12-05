CREATE OR REPLACE FUNCTION private.sync_client_total_value()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_fechada_antes boolean;
  v_fechada_agora boolean;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_fechada_antes := (TG_OP = 'DELETE' OR NEW.client_id IS DISTINCT FROM OLD.client_id)
      AND (OLD.status IN ('won', 'closed') OR OLD.deal_status = 'completed');
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    v_fechada_agora := NEW.status IN ('won', 'closed') OR NEW.deal_status = 'completed';
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF v_fechada_antes THEN
      UPDATE public.clients
         SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
             updated_at = now()
       WHERE id = OLD.client_id;
    END IF;
    RETURN NULL;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.client_id IS DISTINCT FROM OLD.client_id THEN
    -- Venda mudou de cliente: devolve ao antigo, credita no novo.
    IF v_fechada_antes THEN
      UPDATE public.clients
         SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
             updated_at = now()
       WHERE id = OLD.client_id;
    END IF;
    IF v_fechada_agora THEN
      UPDATE public.clients
         SET total_value = COALESCE(total_value, 0) + NEW.amount,
             updated_at = now()
       WHERE id = NEW.client_id;
    END IF;
    RETURN NULL;
  END IF;

  IF v_fechada_antes AND NOT v_fechada_agora THEN
    UPDATE public.clients
       SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
           updated_at = now()
     WHERE id = OLD.client_id;
  ELSIF v_fechada_agora AND NOT v_fechada_antes THEN
    UPDATE public.clients
       SET total_value = COALESCE(total_value, 0) + NEW.amount,
           updated_at = now()
     WHERE id = NEW.client_id;
  ELSIF v_fechada_agora AND v_fechada_antes AND NEW.amount <> OLD.amount THEN
    UPDATE public.clients
       SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount + NEW.amount),
           updated_at = now()
     WHERE id = NEW.client_id;
  END IF;

  RETURN NULL;
END;
$function$
