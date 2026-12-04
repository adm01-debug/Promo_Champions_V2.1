-- Agenda as automacoes de renovacao e de relatorios customizados, que existem
-- como Edge Function ACTIVE mas nunca foram chamadas por pg_cron, e libera as
-- duas no trigger_internal_edge_job (allowlist dura por nome de funcao).
-- Idempotente: cada job so e criado se ainda nao existir.
--
-- qbr-scheduler e qbr-generator ja sao agendados por
-- 20261202140000_agenda_crons_orfaos.sql.

CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
BEGIN
  IF p_function_name IS NULL OR NOT (
    p_function_name = ANY (ARRAY[
      'notify-v4-quote-status',
      'check-v4-callback-alerts',
      'cron-failure-alerter',
      'process-call-recording-ingest',
      'edge-retry-threshold-alert',
      'deal-risk-digest',
      'email-bulk-retry',
      'wal-health-alert',
      'winloss-webhook-health-monitor',
      'webvitals-regression-alert',
      'sequence-runner',
      'process-cadence-tasks',
      'process-scheduled-sends',
      'check-quote-expiration',
      'check-lead-sla',
      'sdr-consecutive-alerts',
      'activity-goal-alerts',
      'challenge-expiration-alerts',
      'send-alert-notifications',
      'auto-reassign-inactive',
      'access-denied-alerts',
      'scheduled-reports-runner',
      'rotate-daily-challenges',
      'bitrix24-sync',
      'semantic-reindex-batch',
      'supply-dispatch',
      'credit-dispatch',
      'winloss-webhook-drain',
      'renewal-automation',
      'report-builder-execute'
    ]::text[])
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed';
  END IF;

  RETURN public.post_internal_edge_job(p_function_name, 1, 3);
END;
$function$;

DO $body$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'renewal-automation-daily') THEN
    PERFORM cron.schedule('renewal-automation-daily', '20 7 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('renewal-automation');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'report-builder-execute-15min') THEN
    PERFORM cron.schedule('report-builder-execute-15min', '5,20,35,50 * * * *',
      $cmd$SELECT public.trigger_internal_edge_job('report-builder-execute');$cmd$);
  END IF;
END
$body$;