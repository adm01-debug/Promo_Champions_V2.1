-- SSOT da allowlist de trigger_internal_edge_job.
--
-- POR QUE
-- Duas migrations seguidas regrediram a allowlist porque cada uma recriava a
-- funcao com uma lista literal "copiada de" outra migration
-- (20261208530000:468). Enquanto a lista for literal dentro da funcao, toda
-- migration que recriar trigger_internal_edge_job pode voltar a derrubar jobs
-- em producao sem que ninguem perceba.
--
-- O QUE MUDA
-- A lista passa a viver numa tabela, public.internal_edge_job_allowlist, e a
-- funcao consulta a tabela em vez de carregar os nomes no corpo. Incluir um
-- job novo passa a ser INSERT, nunca editar a definicao da funcao. O corpo da
-- funcao (segredos, base url, http_post, headers) fica identico ao vigente;
-- muda apenas a clausula de autorizacao.
-- POS-MERGE: rode scripts/check-rls-policies-diff.mjs --export e commite
-- docs/estado/policies-snapshot.json com as duas policies desta tabela. O
-- snapshot versionado reflete o banco ATUAL, entao ele so pode receber essas
-- linhas depois que a migration estiver aplicada em producao.
CREATE TABLE IF NOT EXISTS public.internal_edge_job_allowlist (
  function_name text PRIMARY KEY,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.internal_edge_job_allowlist IS
  'SSOT dos nomes aceitos por public.trigger_internal_edge_job(text). Incluir '
  'um job novo aqui, nao na definicao da funcao: a funcao le esta tabela.';

ALTER TABLE public.internal_edge_job_allowlist ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.internal_edge_job_allowlist FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.internal_edge_job_allowlist TO service_role;

DROP POLICY IF EXISTS internal_edge_job_allowlist_read ON public.internal_edge_job_allowlist;
CREATE POLICY internal_edge_job_allowlist_read ON public.internal_edge_job_allowlist
  FOR SELECT TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS internal_edge_job_allowlist_admin_all ON public.internal_edge_job_allowlist;
CREATE POLICY internal_edge_job_allowlist_admin_all ON public.internal_edge_job_allowlist
  FOR ALL TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

-- Semeia a tabela a partir da definicao vigente: esta migration migra a fonte
-- da verdade, nao mexe na curadoria feita ate aqui.
INSERT INTO public.internal_edge_job_allowlist (function_name, note)
SELECT nome, 'migrado da allowlist da 20261209014000'
FROM unnest(ARRAY[
  -- lista vigente em 20261208530000 (27 nomes) + os 17 reconciliados pela
  -- 20261209014000, que e o que o cron realmente chama em producao.
  'notify-v4-quote-status',
  'check-v4-callback-alerts',
  -- 'bitrix24-sync' NAO entra: a 20261209013000 o removeu do ecossistema
  -- (job desagendado). Semear aqui reintroduzia o nome que a suite
  -- bitrix_fora_do_ecossistema_assertions.sql proibe.
  'semantic-reindex-batch',
  'expansion-detector',
  'helpdesk-sync',
  'qbr-scheduler',
  'renewal-automation',
  'access-denied-alerts',
  'activity-goal-alerts',
  'auto-reassign-inactive',
  'challenge-expiration-alerts',
  'check-lead-sla',
  'check-quote-expiration',
  'cron-failure-alerter',
  'deal-risk-digest',
  'edge-retry-threshold-alert',
  'email-bulk-retry',
  'process-cadence-tasks',
  'process-call-recording-ingest',
  'process-scheduled-sends',
  'rotate-daily-challenges',
  'scheduled-reports-runner',
  'sdr-consecutive-alerts',
  'send-alert-notifications',
  'sequence-runner',
  'wal-health-alert',
  'webvitals-regression-alert',
  'winloss-webhook-health-monitor',
  'compute-forecast-accuracy',
  'generate-executive-briefing',
  'snapshot-forecast',
  'calibrate-win-probability',
  'recompute-stage-baselines',
  'email-engagement-scorer',
  'engagement-score-recompute',
  'send-time-optimizer',
  'qbr-generator',
  'winloss-webhook-dispatcher',
  'detect-stuck-deals',
  'calculate-committee-coverage',
  'create-stagnant-tasks',
  'credit-dispatch',
  'supply-dispatch',
  'webhook-outbox-drain',
  'winloss-webhook-drain'
]) AS nome
ON CONFLICT (function_name) DO NOTHING;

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
  IF p_function_name IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.internal_edge_job_allowlist AS a
    WHERE a.function_name = p_function_name
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed'
      USING HINT = format('Inclua %L em public.internal_edge_job_allowlist.', p_function_name);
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
$function$;
