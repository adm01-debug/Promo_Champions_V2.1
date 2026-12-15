-- Regra do dono (14 e 15/12/2026): nenhuma informacao e apagada do sistema.
--
-- Tres rotinas agendadas apagam auditoria e registro de integracao por idade, e uma
-- quarta, tecnica, leva tres tabelas de negocio junto. Medido em 15/12/2026:
-- quote_sync_inbound_log (orcamentos recebidos) ja perde linha toda noite, com 30 dias;
-- audit_logs (99.933 linhas) comeca a perder em 30/12/2026 03:30 UTC, com 90 dias.
--
-- 1) Saem da agenda (nenhuma funcao e removida):
--   purge-quote-sync-inbound-log-30d   15 3 * * *  DELETE FROM public.quote_sync_inbound_log WHERE received_at < now() - interval '30 days';
--   enforce-telemetry-retention-daily  30 3 * * *  SELECT public.enforce_telemetry_retention();
--   data-retention-purge-daily         45 3 * * *  SELECT public.fn_apply_data_retention();
--
-- 2) purge_old_telemetry(integer) deixa de apagar bitrix24_sync_logs,
--    quote_sync_inbound_log e email_tracking_events. O resto e igual ao de producao.
--
-- A telemetria tecnica continua limpa por purge_old_telemetry_daily,
-- purge-telemetry-retention-daily, cleanup-stale-logs-daily e cleanup-webhook-dedupe.
-- Nenhuma linha de dado e tocada, nem em data_retention_policies.
--
-- Efeito colateral aceito: deixam de ser limpas as tabelas que so saiam por essas rotinas
-- (activity_audit_logs, inbound_reply_events, webhook_deliveries, website_visitor_logs,
-- webhook_inbound_log, session_activity, login_alerts, security_events,
-- cron_failure_alerts e salesperson_performance_telemetry).
--
-- Rollback: SELECT cron.schedule('<nome>', '<horario>', '<comando>') com os valores acima e
-- recriar a funcao com o corpo da 20261219330000_maintenance_log_grava_falha.sql.

DO $agenda$
DECLARE
  _nome text;
BEGIN
  -- Replay em banco sem pg_cron: nao ha agenda para limpar.
  IF to_regclass('cron.job') IS NULL THEN
    RAISE NOTICE 'pg_cron ausente, nada a desagendar';
    RETURN;
  END IF;

  FOREACH _nome IN ARRAY ARRAY[
    'purge-quote-sync-inbound-log-30d',
    'enforce-telemetry-retention-daily',
    'data-retention-purge-daily'
  ]
  LOOP
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = _nome) THEN
      PERFORM cron.unschedule(_nome);
      RAISE NOTICE 'cron: desagendado %', _nome;
    ELSE
      RAISE NOTICE 'cron: % ja ausente', _nome;
    END IF;
  END LOOP;
END
$agenda$;

-- Sem bitrix24_sync_logs, quote_sync_inbound_log e email_tracking_events: nao sao telemetria.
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

REVOKE ALL ON FUNCTION public.purge_old_telemetry(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_old_telemetry(integer) TO service_role;
