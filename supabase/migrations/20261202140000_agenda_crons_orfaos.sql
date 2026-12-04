-- Agenda 17 automacoes que existem como Edge Function ACTIVE mas nunca foram
-- chamadas por pg_cron, mais 2 jobs de manutencao SQL (limpeza de cache e SLO).
-- Idempotente: cada job e removido por nome antes de ser reagendado.

DO $body$
DECLARE
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'expansion-detector-daily') THEN
    PERFORM cron.schedule('expansion-detector-daily', '0 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('expansion-detector');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'qbr-scheduler-daily') THEN
    PERFORM cron.schedule('qbr-scheduler-daily', '15 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('qbr-scheduler');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'qbr-generator-daily') THEN
    PERFORM cron.schedule('qbr-generator-daily', '30 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('qbr-generator');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'compute-forecast-accuracy-daily') THEN
    PERFORM cron.schedule('compute-forecast-accuracy-daily', '45 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('compute-forecast-accuracy');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'generate-executive-briefing-daily') THEN
    PERFORM cron.schedule('generate-executive-briefing-daily', '0 7 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('generate-executive-briefing');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'snapshot-forecast-monthly') THEN
    PERFORM cron.schedule('snapshot-forecast-monthly', '0 3 1 * *',
      $cmd$SELECT public.trigger_internal_edge_job('snapshot-forecast');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'calibrate-win-probability-weekly') THEN
    PERFORM cron.schedule('calibrate-win-probability-weekly', '0 4 * * 1',
      $cmd$SELECT public.trigger_internal_edge_job('calibrate-win-probability');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'recompute-stage-baselines-weekly') THEN
    PERFORM cron.schedule('recompute-stage-baselines-weekly', '20 4 * * 1',
      $cmd$SELECT public.trigger_internal_edge_job('recompute-stage-baselines');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'detect-stuck-deals-hourly') THEN
    PERFORM cron.schedule('detect-stuck-deals-hourly', '10 * * * *',
      $cmd$SELECT public.trigger_internal_edge_job('detect-stuck-deals');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'lead-scoring-daily') THEN
    PERFORM cron.schedule('lead-scoring-daily', '20 2 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('lead-scoring');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'engagement-score-recompute-daily') THEN
    PERFORM cron.schedule('engagement-score-recompute-daily', '40 2 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('engagement-score-recompute');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'email-engagement-scorer-daily') THEN
    PERFORM cron.schedule('email-engagement-scorer-daily', '50 2 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('email-engagement-scorer');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-time-optimizer-daily') THEN
    PERFORM cron.schedule('send-time-optimizer-daily', '0 3 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('send-time-optimizer');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'winloss-webhook-dispatcher-5min') THEN
    PERFORM cron.schedule('winloss-webhook-dispatcher-5min', '*/5 * * * *',
      $cmd$SELECT public.trigger_internal_edge_job('winloss-webhook-dispatcher');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'calculate-committee-coverage-daily') THEN
    PERFORM cron.schedule('calculate-committee-coverage-daily', '30 5 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('calculate-committee-coverage');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'create-stagnant-tasks-daily') THEN
    PERFORM cron.schedule('create-stagnant-tasks-daily', '0 8 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('create-stagnant-tasks');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-expired-narrative-cache-hourly') THEN
    PERFORM cron.schedule('cleanup-expired-narrative-cache-hourly', '15 * * * *',
      $cmd$SELECT public.cleanup_expired_narrative_cache();$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'slo-burn-rate-check-15min') THEN
    PERFORM cron.schedule('slo-burn-rate-check-15min', '*/15 * * * *',
      $cmd$SELECT public.fn_check_slo_burn_rate();$cmd$);
  END IF;
END;
$body$;

