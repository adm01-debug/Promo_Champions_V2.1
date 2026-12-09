-- 11 Edge Functions estao ACTIVE mas nunca foram chamadas por pg_cron: a
-- automacao existe no codigo e nao roda em producao. A causa era dupla:
--   1. o nome nao estava na allowlist dura de trigger_internal_edge_job;
--   2. cada function exigia JWT + papel admin/manager, e o pg_cron chama com
--      apikey + X-Cron-Secret (sem JWT) -> respondia 401.
-- Aqui liberamos os nomes e agendamos. As functions foram ajustadas para aceitar
-- a chamada de cron via isAuthorizedCronRequest, mantendo JWT + papel para seres
-- humanos. `lead-scoring` fica de fora: exige `dealIds` no corpo por contrato.
-- Idempotente: usa CREATE OR REPLACE e so cria job que ainda nao existe.
--
-- A allowlist e a mesma da 20261124120000_retry_trigger_internal_edge_job.sql
-- (versao com re-tentativa) mais os nomes novos.

CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
DECLARE
  v_base_url text;
  v_anon_key text;
  v_cron_secret text;
  v_request_id bigint;
  v_attempt integer;
  v_poll integer;
  v_max_attempts integer := 3;
  v_status_code integer;
  v_timed_out boolean;
  v_error_msg text;
  v_never_connected boolean;
  v_request_id_text text;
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
      'report-builder-execute',
      'expansion-detector',
      'compute-forecast-accuracy',
      'generate-executive-briefing',
      'snapshot-forecast',
      'calibrate-win-probability',
      'recompute-stage-baselines',
      'email-engagement-scorer',
      'engagement-score-recompute',
      'send-time-optimizer',
      'qbr-generator',
      'winloss-webhook-dispatcher'
    ]::text[])
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed';
  END IF;

  SELECT
    max(s.value) FILTER (WHERE s.key = 'functions_base_url'),
    max(s.value) FILTER (WHERE s.key = 'anon_key'),
    max(s.value) FILTER (WHERE s.key = 'coaching_cron_secret')
  INTO v_base_url, v_anon_key, v_cron_secret
  FROM public._internal_secrets AS s;

  IF v_base_url IS NULL OR v_anon_key IS NULL OR v_cron_secret IS NULL THEN
    RAISE EXCEPTION 'internal_edge_job_secrets_missing';
  END IF;
  IF v_base_url !~ '^https://[^[:space:]]+$' THEN
    RAISE EXCEPTION 'internal_edge_job_base_url_must_be_https';
  END IF;

  FOR v_attempt IN 1..v_max_attempts LOOP
    SELECT net.http_post(
      url := rtrim(v_base_url, '/') || '/' || p_function_name,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', v_anon_key,
        'Authorization', 'Bearer ' || v_anon_key,
        'X-Cron-Secret', v_cron_secret
      ),
      body := jsonb_build_object('scheduled_at', now())
    )
    INTO v_request_id;

    v_request_id_text := v_request_id::text;
    v_status_code := NULL;
    v_timed_out := NULL;
    v_error_msg := NULL;
    v_never_connected := false;

    FOR v_poll IN 1..4 LOOP
      SELECT r.status_code, r.timed_out, r.error_msg
        INTO v_status_code, v_timed_out, v_error_msg
        FROM net._http_response AS r
       WHERE r.id = v_request_id
       LIMIT 1;
      EXIT WHEN v_timed_out IS NOT NULL OR v_status_code IS NOT NULL;
      PERFORM pg_sleep(2);
    END LOOP;

    IF v_status_code IS NOT NULL AND NOT COALESCE(v_timed_out, false)
       AND v_status_code >= 200 AND v_status_code < 300 THEN
      RETURN v_request_id;
    END IF;

    IF v_timed_out IS NULL AND v_status_code IS NULL THEN
      INSERT INTO public.edge_retry_events
        (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
      VALUES
        (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
         'non_retryable', NULL, 'response_pending',
         'pg_net response not yet recorded; not re-enqueued to avoid duplicate execution',
         v_request_id_text);
      RETURN v_request_id;
    END IF;

    IF COALESCE(v_timed_out, false) THEN
      v_never_connected :=
        v_error_msg IS NOT NULL
        AND v_error_msg ~* 'TCP/SSL handshake time:\s*0\.0+\s*ms'
        AND v_error_msg ~* 'HTTP Request/Response time:\s*0\.0+\s*ms';

      IF NOT v_never_connected THEN
        INSERT INTO public.edge_retry_events
          (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
        VALUES
          (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
           'non_retryable', NULL, 'timeout_after_send',
           'pg_net timed out after the request was sent; not re-enqueued to avoid duplicate execution',
           v_request_id_text);
        RETURN v_request_id;
      END IF;
    END IF;

    IF v_status_code IS NOT NULL AND v_status_code >= 400 AND v_status_code < 500 THEN
      INSERT INTO public.edge_retry_events
        (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
      VALUES
        (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
         'non_retryable', v_status_code, 'http_4xx',
         'edge function rejected the request (status ' || v_status_code || ')',
         v_request_id_text);
      RETURN v_request_id;
    END IF;

    INSERT INTO public.edge_retry_events
      (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
    VALUES
      (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
       CASE WHEN v_attempt < v_max_attempts THEN 'retry' ELSE 'exhausted' END,
       v_status_code,
       CASE WHEN v_never_connected THEN 'timeout_dns' ELSE 'http_5xx' END,
       COALESCE(v_error_msg,
                'pg_net request failed (status=' || COALESCE(v_status_code::text, 'none') || ')'),
       v_request_id_text);
  END LOOP;

  RETURN v_request_id;
END;
$function$;

DO $body$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'expansion-detector-daily') THEN
    PERFORM cron.schedule('expansion-detector-daily', '30 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('expansion-detector');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'compute-forecast-accuracy-daily') THEN
    PERFORM cron.schedule('compute-forecast-accuracy-daily', '40 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('compute-forecast-accuracy');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'generate-executive-briefing-daily') THEN
    PERFORM cron.schedule('generate-executive-briefing-daily', '0 8 * * 1-5',
      $cmd$SELECT public.trigger_internal_edge_job('generate-executive-briefing');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'snapshot-forecast-hourly') THEN
    PERFORM cron.schedule('snapshot-forecast-hourly', '15 * * * *',
      $cmd$SELECT public.trigger_internal_edge_job('snapshot-forecast');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'calibrate-win-probability-weekly') THEN
    PERFORM cron.schedule('calibrate-win-probability-weekly', '0 5 * * 1',
      $cmd$SELECT public.trigger_internal_edge_job('calibrate-win-probability');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'recompute-stage-baselines-daily') THEN
    PERFORM cron.schedule('recompute-stage-baselines-daily', '0 4 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('recompute-stage-baselines');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'email-engagement-scorer-daily') THEN
    PERFORM cron.schedule('email-engagement-scorer-daily', '50 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('email-engagement-scorer');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'engagement-score-recompute-daily') THEN
    PERFORM cron.schedule('engagement-score-recompute-daily', '10 7 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('engagement-score-recompute');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-time-optimizer-weekly') THEN
    PERFORM cron.schedule('send-time-optimizer-weekly', '30 5 * * 1',
      $cmd$SELECT public.trigger_internal_edge_job('send-time-optimizer');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'qbr-generator-monthly') THEN
    PERFORM cron.schedule('qbr-generator-monthly', '0 9 1 * *',
      $cmd$SELECT public.trigger_internal_edge_job('qbr-generator');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'winloss-webhook-dispatcher-5min') THEN
    PERFORM cron.schedule('winloss-webhook-dispatcher-5min', '2,7,12,17,22,27,32,37,42,47,52,57 * * * *',
      $cmd$SELECT public.trigger_internal_edge_job('winloss-webhook-dispatcher');$cmd$);
  END IF;
END
$body$;