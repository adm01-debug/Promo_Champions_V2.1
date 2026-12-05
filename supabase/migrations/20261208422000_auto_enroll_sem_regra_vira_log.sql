-- F2519: o trigger de auto-enroll parava em silêncio quando nenhuma regra casava.
--
-- Estado real (produção, 2026-12-06): public.cadence_enrollment_rules tem 0 linhas
-- e public.cadences também está vazia. Com isso trg_auto_enroll_on_sale nunca
-- inscreve ninguém e nada fica registrado — o bug só aparecia como "nada acontece".
--
-- O caminho da edge function auto-enroll-cadence já loga persistente
-- (ctx.log "auto_enroll_sem_inscricao"). Aqui o mesmo diagnóstico passa a valer
-- para o caminho do trigger, gravando em audit_logs com action estável para
-- consulta e alerta.
CREATE OR REPLACE FUNCTION private.auto_enroll_in_cadence()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $fn$
DECLARE
  matching_rule RECORD;
  v_regras_ativas integer;
BEGIN
  SELECT r.id, r.cadence_id INTO matching_rule
  FROM public.cadence_enrollment_rules r
  WHERE r.is_active = true
    AND (r.trigger_stage IS NULL OR r.trigger_stage = NEW.status)
    AND (r.trigger_category IS NULL OR r.trigger_category = NEW.category)
    AND (r.trigger_source IS NULL OR r.trigger_source = NEW.source)
    AND (r.min_amount IS NULL OR NEW.amount >= r.min_amount)
    AND (r.max_amount IS NULL OR NEW.amount <= r.max_amount)
    AND NOT EXISTS (
      SELECT 1 FROM public.prospect_cadences pc
      WHERE pc.sale_id = NEW.id AND pc.cadence_id = r.cadence_id
        AND pc.status IN ('active','paused')
    )
  ORDER BY r.priority ASC LIMIT 1;

  IF matching_rule.id IS NOT NULL THEN
    INSERT INTO public.prospect_cadences (sale_id, cadence_id, salesperson_id, status, next_action_date)
    VALUES (NEW.id, matching_rule.cadence_id, NEW.salesperson_id, 'active', CURRENT_DATE);
    RETURN NEW;
  END IF;

  -- Sem regra compatível: registra por quê, distinguindo "nenhuma regra ativa
  -- cadastrada" (configuração ausente) de "existe regra, mas nenhuma casou"
  -- (regra a ajustar).
  SELECT count(*) INTO v_regras_ativas
  FROM public.cadence_enrollment_rules
  WHERE is_active = true;

  INSERT INTO public.audit_logs (action, entity_type, entity_id, table_name, record_id, metadata)
  VALUES (
    'cadence_auto_enroll_sem_regra',
    'sale',
    NEW.id::text,
    'sales',
    NEW.id::text,
    jsonb_build_object(
      'regras_ativas_cadastradas', v_regras_ativas,
      'status', NEW.status,
      'category', NEW.category,
      'source', NEW.source,
      'amount', NEW.amount,
      'salesperson_id', NEW.salesperson_id
    )
  );

  RETURN NEW;
END;
$fn$;

REVOKE ALL ON FUNCTION private.auto_enroll_in_cadence() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.auto_enroll_in_cadence() FROM anon, authenticated;
