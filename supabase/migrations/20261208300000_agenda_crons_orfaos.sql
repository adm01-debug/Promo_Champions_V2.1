-- Agenda 16 automacoes que existem como Edge Function ACTIVE mas nunca foram
-- chamadas por pg_cron, mais 2 jobs de manutencao SQL (limpeza de cache e SLO).
-- Idempotente: cada job so e criado se ainda nao existir.
--
-- Tambem libera os nomes na allowlist dura de trigger_internal_edge_job: sem
-- isso todo job falharia com `internal_edge_job_not_allowed` antes de sair do
-- banco (o `bitrix24-sync` ja estava liberado por 20261013170000).
--
-- Os nomes `qbr-scheduler` e `renewal-automation` nao estavam liberados; o
-- `20261202180000_agenda_crons_renovacao_relatorios.sql` cobre os dois jobs.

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

  -- lead-scoring NAO entra: `WebhookContracts.leadScoring` exige `dealIds` no
  -- corpo e a function pontua apenas os ids recebidos. Disparo por cron enviaria
  -- corpo vazio e a edge responderia 422 sem pontuar nada. Fica para quando
  -- existir a variante "varre a base".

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

  -- winloss-webhook-dispatcher NAO entra: `DispatcherPayloadSchema` exige `event`
  -- no corpo (1..200 chars). O cron manda so `scheduled_at`, entao a edge
  -- respondia 400 "event required" em toda execucao (52 vezes medidas). Quem
  -- varre a fila e drena o outbox e `winloss-webhook-drain`.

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

-- Libera na allowlist dura de trigger_internal_edge_job os nomes que esta
-- migration agenda e que ainda nao estavam la. Sem isto, todo job acima falha
-- com `internal_edge_job_not_allowed` antes mesmo de sair do banco.
--
-- A funcao e recriada a partir da definicao VIGENTE (pg_get_functiondef), para
-- nao regredir nada que outras migrations tenham feito nela nem perder nomes ja
-- liberados. O re-tentativa NAO vive nesta funcao: desde
-- 20261124130000_reconcilia_retry_edge_jobs.sql o disparo apenas posta e registra
-- a pendencia, e quem re-tenta e `retry_pending_internal_edge_jobs`, chamada pelo
-- cron `retry-pending-internal-edge-jobs-2min`. Idempotente: nome ja liberado
-- nao duplica.
DO $allow$
DECLARE
  v_def text;
  v_nome text;
  v_anchor text := $a$'semantic-reindex-batch'$a$;
  v_novos text[] := ARRAY[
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
    'winloss-webhook-dispatcher',
    'qbr-scheduler',
    'renewal-automation',
    'helpdesk-sync',
    'detect-stuck-deals',
    'calculate-committee-coverage',
    'create-stagnant-tasks'
  ];
  v_add text := '';
BEGIN
  v_def := pg_get_functiondef('public.trigger_internal_edge_job(text)'::regprocedure);

  IF position(v_anchor in v_def) = 0 THEN
    RAISE EXCEPTION 'trigger_internal_edge_job_sem_ancora_para_allowlist';
  END IF;

  FOREACH v_nome IN ARRAY v_novos LOOP
    IF position(quote_literal(v_nome) in v_def) = 0 THEN
      v_add := v_add || E'\n      ' || quote_literal(v_nome) || ',';
    END IF;
  END LOOP;

  IF v_add <> '' THEN
    v_def := replace(v_def, v_anchor, v_anchor || ',' || v_add);
    -- o ultimo item da lista recem-montada termina em ",": colar a virgula do
    -- item seguinte geraria ",," (erro de sintaxe 42601). A regex abaixo remove
    -- qualquer virgula duplicada, inclusive separada por quebra de linha.
    v_def := regexp_replace(v_def, ',\s*,', ',', 'g');
    EXECUTE v_def;
  END IF;
END
$allow$;

