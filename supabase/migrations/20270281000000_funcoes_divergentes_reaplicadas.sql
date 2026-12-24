-- REAPLICACAO: funcoes cujo corpo em producao ficou atras da main.
--
-- CAUSA (medida em producao, 2026-12-24):
--   Comparacao de md5(prosrc normalizado) do banco contra o schema.sql da main
--   achou 5 funcoes divergentes. As versoes estao no ledger como aplicadas,
--   mas o corpo executado no banco e o anterior:
--
--   * log_audit_event — grava em `audit_log` (tabela morta: 345 linhas, ultima
--     escrita 2026-10-01). A main grava em `public.audit_logs` (viva: 130.238
--     linhas, ultima escrita hoje), com actor_id, actor_email, request_id,
--     table_name, record_id. Toda auditoria chamada por esta funcao ia para a
--     tabela errada, invisivel nos paineis.
--   * purge_old_telemetry — o banco purga 6 tabelas com piso de 1 dia; a main
--     purga 10 (inclui duplicate_block_logs, webhook_inbound_dedupe,
--     query_telemetry, error_logs) e recusa piso menor que 7 dias. As 10
--     tabelas existem no banco; 4 nunca eram limpas.
--   * decide_approval_request — o banco exige is_admin_or_manager(); a main
--     exige pode_aprovar_comercial() (= admin/gestor OU coordenador
--     comercial). Com a versao do banco o coordenador comercial NAO consegue
--     decidir alcada de desconto.
--
--   (award_bonus_if_eligible fica na 20270279000000; process_weekly_league_reset
--    tem a checagem correta no banco e o schema.sql desatualizado — tratado na
--    PR de sincronizacao do schema.sql.)
--
-- Corpos COPIADOS byte a byte das migrations da main (20261001193100,
-- 20261230160000, 20261230170000). Idempotente: CREATE OR REPLACE FUNCTION.


-- ==== log_audit_event  (origem: 20261001193100_audit_log_canonical.sql) ====
CREATE OR REPLACE FUNCTION public.log_audit_event(
  _action TEXT,
  _entity_type TEXT,
  _entity_id TEXT DEFAULT NULL,
  _changes JSONB DEFAULT '{}'::jsonb,
  _metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _id UUID;
  _email TEXT;
  _req TEXT;
BEGIN
  SELECT email INTO _email FROM auth.users WHERE id = auth.uid();

  BEGIN
    _req := current_setting('request.headers', true)::jsonb ->> 'x-request-id';
  EXCEPTION WHEN OTHERS THEN
    _req := NULL;
  END;

  INSERT INTO public.audit_logs (
    actor_id, actor_email, action,
    entity_type, entity_id,
    table_name, record_id,
    changes, request_id, metadata
  ) VALUES (
    auth.uid(), _email, _action,
    _entity_type, _entity_id,
    _entity_type, _entity_id,
    public.audit_scrub(_changes), _req, _metadata
  )
  RETURNING id INTO _id;

  RETURN _id;
END;
$$;

-- ==== purge_old_telemetry  (origem: 20261230160000_auditoria_guardada_para_sempre.sql) ====
CREATE OR REPLACE FUNCTION public.purge_old_telemetry(_retention_days integer DEFAULT 90)
 RETURNS TABLE(table_name text, rows_deleted bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  targets jsonb := '[
    {"t":"web_vitals_samples",       "c":"created_at"},
    {"t":"access_denied_logs",       "c":"created_at"},
    {"t":"page_analytics",           "c":"created_at"},
    {"t":"geo_access_logs",          "c":"created_at"},
    {"t":"rate_limit_logs",          "c":"created_at"},
    {"t":"integration_logs",         "c":"timestamp"},
    {"t":"login_attempts",           "c":"created_at"},
    {"t":"mfa_verification_attempts","c":"created_at"},
    {"t":"duplicate_block_logs",     "c":"created_at"},
    {"t":"webhook_inbound_dedupe",   "c":"created_at"},
    {"t":"query_telemetry",          "c":"created_at"},
    {"t":"error_logs",               "c":"created_at"}
  ]'::jsonb;
  rec jsonb;
  n bigint;
  total bigint := 0;
  per_table jsonb := '{}'::jsonb;
  cutoff timestamptz := now() - make_interval(days => _retention_days);
BEGIN
  IF _retention_days < 7 THEN
    RAISE EXCEPTION 'refusing to purge with retention < 7 days (got %)', _retention_days;
  END IF;

  BEGIN
    FOR rec IN SELECT * FROM jsonb_array_elements(targets) LOOP
      EXECUTE format(
        'WITH d AS (DELETE FROM public.%I WHERE %I < $1 RETURNING 1) SELECT count(*) FROM d',
        rec->>'t', rec->>'c'
      ) INTO n USING cutoff;
      table_name := rec->>'t';
      rows_deleted := n;
      total := total + n;
      per_table := per_table || jsonb_build_object(rec->>'t', n);
      RETURN NEXT;
    END LOOP;

    INSERT INTO public.maintenance_log(job_name, status, completed_at, rows_affected, metadata)
    VALUES ('purge_old_telemetry', 'completed', now(), total,
            jsonb_build_object('retention_days', _retention_days,
                               'cutoff', cutoff,
                               'per_table', per_table));
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.maintenance_log(job_name, status, completed_at, error_message, metadata)
    VALUES ('purge_old_telemetry', 'failed', now(), SQLERRM,
            jsonb_build_object('retention_days', _retention_days,
                               'cutoff', cutoff,
                               'per_table_before_failure', per_table));
  END;
END;
$function$;

-- ==== decide_approval_request  (origem: 20261230170000_alcada_desconto_parametrizada.sql) ====
CREATE OR REPLACE FUNCTION public.decide_approval_request(
  p_request_id uuid,
  p_decision text,
  p_comments text DEFAULT NULL
)
RETURNS public.approval_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request public.approval_requests;
  v_workflow public.approval_workflows;
  v_approved_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'invalid_decision: %', p_decision;
  END IF;

  SELECT * INTO v_request
  FROM public.approval_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_request.id IS NULL THEN
    RAISE EXCEPTION 'request_not_found';
  END IF;

  IF v_request.status = 'pending'
     AND v_request.expires_at IS NOT NULL
     AND v_request.expires_at < now() THEN
    UPDATE public.approval_requests
    SET status = 'expired', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
    RETURN v_request;
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'request_not_pending: %', v_request.status;
  END IF;

  SELECT * INTO v_workflow
  FROM public.approval_workflows
  WHERE id = v_request.workflow_id;

  IF v_workflow.id IS NULL THEN
    RAISE EXCEPTION 'workflow_not_found';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.approval_decisions
    WHERE request_id = p_request_id AND approver_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'already_decided';
  END IF;

  INSERT INTO public.approval_decisions (request_id, approver_id, decision, comments, level)
  VALUES (p_request_id, auth.uid(), p_decision, p_comments, v_request.current_level);

  IF p_decision = 'rejected' THEN
    UPDATE public.approval_requests
    SET status = 'rejected', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
    RETURN v_request;
  END IF;

  SELECT count(*) INTO v_approved_count
  FROM public.approval_decisions
  WHERE request_id = p_request_id
    AND decision = 'approved'
    AND level = v_request.current_level;

  IF v_approved_count >= v_workflow.required_approvers THEN
    UPDATE public.approval_requests
    SET status = 'approved', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
  END IF;

  RETURN v_request;
END;
$$;
