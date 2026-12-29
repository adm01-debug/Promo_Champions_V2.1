CREATE OR REPLACE FUNCTION private.tg_mudanca_resolvida_no_envio()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_reenviou boolean := NEW.status = 'sent'
    AND (OLD.status IS DISTINCT FROM 'sent' OR NEW.sent_at IS DISTINCT FROM OLD.sent_at);
  v_pausada  public.prospect_cadences%ROWTYPE;
  v_cadencia uuid;
BEGIN
  -- Rascunho e so a proposta sendo refeita: o pedido continua em aberto.
  IF NOT v_reenviou AND NEW.status IN ('sent', 'draft') THEN
    RETURN NULL;
  END IF;

  UPDATE public.tasks t
     SET status = 'completed', completed_at = now(), updated_at = now()
    FROM public.orcamento_mudanca m
   WHERE m.quote_id = NEW.id AND m.resolvida_em IS NULL
     AND t.id = m.task_id AND t.status IN ('pending', 'in_progress') AND t.deleted_at IS NULL;
  UPDATE public.orcamento_mudanca SET resolvida_em = now() WHERE quote_id = NEW.id AND resolvida_em IS NULL;

  IF NOT v_reenviou THEN
    RETURN NULL;
  END IF;

  -- So a cadencia parada por este motivo recomeca; pausada por outra razao fica como esta.
  SELECT * INTO v_pausada FROM public.prospect_cadences
   WHERE quote_id = NEW.id AND status = 'paused' AND paused_reason = 'response_detected:pediu_mudanca'
   ORDER BY paused_at DESC NULLS LAST LIMIT 1;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  UPDATE public.cadence_tasks
     SET status = 'skipped', notes = concat_ws(' ', notes, '[proposta refeita a pedido do cliente]'), updated_at = now()
   WHERE status = 'pending'
     AND prospect_cadence_id IN (SELECT id FROM public.prospect_cadences
                                  WHERE quote_id = NEW.id AND status = 'paused' AND paused_reason = 'response_detected:pediu_mudanca');
  UPDATE public.prospect_cadences
     SET status = 'cancelled', updated_at = now()
   WHERE quote_id = NEW.id AND status = 'paused' AND paused_reason = 'response_detected:pediu_mudanca';

  -- A cadencia escolhida para o novo envio; sem escolha, a mesma de antes. Desativada, a rotina de
  -- sempre poe a padrao.
  SELECT c.id INTO v_cadencia FROM public.cadences c
   WHERE c.is_active AND c.id IN (NEW.cadencia_id, v_pausada.cadence_id)
   ORDER BY (c.id = NEW.cadencia_id) DESC NULLS LAST LIMIT 1;
  IF v_cadencia IS NULL THEN
    SELECT c.id INTO v_cadencia FROM public.cadences c
     WHERE c.is_active AND c.cadence_type = 'quote_followup' ORDER BY c.created_at LIMIT 1;
  END IF;
  IF v_cadencia IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.prospect_cadences WHERE quote_id = NEW.id AND status IN ('active', 'paused')) THEN
    PERFORM public.enroll_quote_in_cadence(NEW.id, v_cadencia);
  END IF;
  RETURN NULL;
END;
$function$
