CREATE OR REPLACE FUNCTION private.tg_sales_motivo_de_perda_da_lista()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NULLIF(btrim(NEW.loss_reason), '') IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.loss_reason IS NOT DISTINCT FROM OLD.loss_reason THEN
    RETURN NEW;
  END IF;
  -- Copia do motivo do proprio orcamento rejeitado (tr_sync_quote_to_sale): o
  -- orcamento ja passou pela lista, ou e anterior a ela.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;
  IF NOT private.eh_motivo_de_perda(NEW.loss_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista de perda.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
