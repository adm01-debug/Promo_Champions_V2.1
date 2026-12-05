-- Bitrix24 está fora do ecossistema de aplicativos.
--
-- A função trigger_internal_edge_job() já não aceita 'bitrix24-sync' (a versão
-- em produção não o lista), mas o job 'bitrix24-sync-hourly' continuava agendado
-- no pg_cron — dispara a cada hora, recebe 'internal_edge_job_not_allowed' e
-- vira ruído em cron.job_run_details / alertas de falha.
--
-- Aqui o agendamento é removido. Nenhum dado é apagado: as tabelas de
-- integração e as edge functions bitrix24-* continuam no projeto para que a
-- remoção definitiva seja decidida explicitamente. Ao recriar o sync no futuro,
-- basta re-agendar este mesmo job.
DO $fn$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'bitrix24-sync-hourly') THEN
    PERFORM cron.unschedule('bitrix24-sync-hourly');
  END IF;
END
$fn$;

-- A allowlist desta mesma função continuava aceitando 'bitrix24-sync': só
-- desagendar deixaria o job invisível, não impossível — qualquer re-agendamento
-- voltaria a funcionar e o teste `bitrix_fora_do_ecossistema_assertions.sql`
-- seguia vermelho em produção (medido: position(...) = 1 na função vigente).
-- O corpo abaixo é idêntico ao vigente; só a entrada de bitrix24-sync sai.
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
BEGIN
  IF p_function_name IS NULL OR NOT (
    p_function_name = ANY (ARRAY[
      -- operacionais pré-existentes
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
      -- máquina de vendas (Onda 1)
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
      -- gamificação (Onda B)
      'rotate-daily-challenges'
      -- Bitrix24 removido: fora do ecossistema de aplicativos.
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

  RETURN v_request_id;
END;
$function$
;
