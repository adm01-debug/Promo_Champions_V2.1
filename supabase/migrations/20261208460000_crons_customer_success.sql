-- Crons de Customer Success (F3219, F3220, F3221, F3222, F3223, F3224).
--
-- As seis edge functions existiam e funcionavam, mas nunca eram chamadas por
-- nenhum agendador: o docs prometia disparo diario. Deteccao de expansao,
-- renovacao, QBR e pesquisas CSAT/CES so rodavam se alguem abrisse a tela e
-- clicasse.
--
-- 1) autoriza as seis no dispatcher interno (que envia apikey + X-Cron-Secret);
-- 2) agenda no horario de menor concorrencia com as demais.
--
-- qbr-generator e csat-ces-trigger NAO entram: exigem JWT de usuario e
-- trabalham por conta/pessoa, nao varrendo a base. Disparo delas continua
-- sendo pela tela, que e o desenho correto.

CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, net
AS $fn$
DECLARE
  v_base_url text;
  v_anon_key text;
  v_cron_secret text;
  v_request_id bigint;
BEGIN
  IF p_function_name IS NULL OR NOT (
    p_function_name = ANY (ARRAY[
      -- operacionais pre-existentes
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
      -- maquina de vendas (Onda 1)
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
      -- gamificacao (Onda B)
      'rotate-daily-challenges',
      -- integracao Bitrix24
      'bitrix24-sync',
      -- busca semantica
      'semantic-reindex-batch',
      -- customer success
      'expansion-detector',
      'helpdesk-sync',
      'qbr-scheduler',
      'renewal-automation'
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
$fn$;

REVOKE ALL ON FUNCTION public.trigger_internal_edge_job(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trigger_internal_edge_job(text)
  TO service_role;

DO $$
DECLARE
  j record;
BEGIN
  FOR j IN
    SELECT * FROM (VALUES
      -- name                   schedule      function
      ('expansion-detector-daily', '20 6 * * *', 'expansion-detector'),
      ('helpdesk-sync-daily',      '35 6 * * *', 'helpdesk-sync'),
      ('renewal-automation-daily', '50 6 * * *', 'renewal-automation')
      -- qbr-scheduler-weekly saiu: a function e uma varredura idempotente com
      -- janela de 30 dias (so cria agenda_event para QBR sem evento). O job
      -- diario de 20261208300000 ja cobre tudo; o semanal so repetia a mesma
      -- varredura as segundas.
    ) AS t(jobname, sched, fn)
  LOOP
    PERFORM cron.unschedule(j.jobname)
    WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = j.jobname);
    PERFORM cron.schedule(
      j.jobname,
      j.sched,
      format('SELECT public.trigger_internal_edge_job(%L);', j.fn)
    );
  END LOOP;
END;
$$;

-- Trava: todo job criado aqui precisa chamar o dispatcher (que manda o
-- X-Cron-Secret). Sem isso o disparo volta 401 e o cron fica silencioso.
DO $$
DECLARE
  v_bad text;
BEGIN
  SELECT string_agg(jobname, ', ') INTO v_bad
  FROM cron.job
  WHERE jobname IN (
    'expansion-detector-daily', 'helpdesk-sync-daily', 'renewal-automation-daily'
  )
  AND command NOT LIKE '%trigger_internal_edge_job%';

  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION 'cron sem dispatcher interno: %', v_bad;
  END IF;
END;
$$;