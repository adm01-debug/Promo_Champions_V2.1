CREATE OR REPLACE FUNCTION private.tg_quotes_motivo_de_perda_da_lista()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_rejeitando boolean := NEW.status = 'rejected'
    AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'rejected');
  v_mudou boolean := TG_OP = 'INSERT'
    OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason;
BEGIN
  -- Passou da validade sem resposta: e perda, e o motivo e este (vale tambem para a
  -- rotina diaria e para o Gifts, que nao tem usuario logado).
  IF NEW.status = 'expired'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'expired')
     AND NULLIF(btrim(NEW.rejection_reason), '') IS NULL THEN
    NEW.rejection_reason := 'Sem resposta';
  END IF;
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF (v_rejeitando OR (v_mudou AND NULLIF(btrim(NEW.rejection_reason), '') IS NOT NULL))
     AND NOT private.eh_motivo_de_perda(NEW.rejection_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista para rejeitar o orcamento.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
