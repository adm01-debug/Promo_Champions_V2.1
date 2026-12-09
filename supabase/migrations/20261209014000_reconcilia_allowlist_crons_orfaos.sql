-- Reconcilia a allowlist de trigger_internal_edge_job com os nomes que
-- 20261208300000_agenda_crons_orfaos liberou e 20261208530000 derrubou.
--
-- CAUSA
-- 20261208300000 acrescentou 17 nomes a allowlist lendo a definicao vigente
-- (pg_get_functiondef + ancora em 'semantic-reindex-batch'). A
-- 20261208530000_webhook_outbox_generico recriou a MESMA funcao com uma lista
-- literal copiada de 20261201234500 (comentario dela, linha 468: "Lista
-- vigente copiada de 20261201234500"), anterior a essas adicoes. Resultado: os
-- nomes sumiram da allowlist e todo job que os chama passou a abortar.
--
-- EVIDENCIA (producao usyxfpqlsspldubptrdl, medido em 05/12/2026)
--   cron.job_run_details nas ultimas 24h, todos terminando em
--   ERROR: internal_edge_job_not_allowed:
--     supply-dispatch-1min                 47/1440 falhas
--     credit-dispatch-1min                 47/1440 falhas
--     winloss-webhook-dispatcher-5min      10/102
--     winloss-webhook-drain-5min            8/264
--     webhook-outbox-drain-5min             8/8   (100%, desde o deploy)
--     generate-executive-briefing-daily     1/1
--     detect-stuck-deals-hourly             1/8
--   Ausentes da allowlist: compute-forecast-accuracy,
--   generate-executive-briefing, snapshot-forecast, calibrate-win-probability,
--   recompute-stage-baselines, email-engagement-scorer,
--   engagement-score-recompute, send-time-optimizer, qbr-generator,
--   winloss-webhook-dispatcher, detect-stuck-deals,
--   calculate-committee-coverage, create-stagnant-tasks.
--   12 jobs com active=true presos nesse estado.
--
-- Mesmo padrao idempotente da 20261208300000: parte da definicao vigente,
-- ancora em 'semantic-reindex-batch' e so insere o que falta. Se alguma
-- migration futura tirar a ancora, aborta em vez de recriar a funcao errada.
--
-- OBSOLETA — 20261209015000_allowlist_de_cron_vira_tabela (aplicada em
-- 09/12/2026) moveu a lista para linhas de public.internal_edge_job_allowlist.
-- A versao vigente de trigger_internal_edge_job nao tem mais lista literal nem
-- a ancora 'semantic-reindex-batch' (medido em producao: a funcao consulta
-- `EXISTS (SELECT 1 FROM public.internal_edge_job_allowlist ...)`), logo este
-- bloco abortava com 'trigger_internal_edge_job_sem_ancora_para_allowlist'.
-- Por isso esta versao nunca foi registrada em schema_migrations, enquanto a
-- 20261209015000 esta. Os 17 nomes ja vivem na tabela: conferido em
-- 09/12/2026, a tabela tem 47 linhas e os 17 estao presentes — os jobs
-- (supply-dispatch-1min, credit-dispatch-1min, webhook-outbox-drain-5min,
-- winloss-webhook-drain-5min) rodam sem falha em cron.job_run_details
-- (398.769 execucoes, 0 failed).
--
-- Mantido como reconciliacao da tabela quando ela existe, para que a versao
-- possa ser registrada sem quebrar; o caminho por definicao de funcao fica
-- para o caso de a tabela nao ter sido criada.
DO $allow$
DECLARE
  v_def text;
  v_nome text;
  v_anchor text := $a$'semantic-reindex-batch'$a$;
  v_novos text[] := ARRAY[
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
    -- chamados por cron.job e ausentes da lista literal em producao
    'credit-dispatch',
    'supply-dispatch',
    'webhook-outbox-drain',
    'winloss-webhook-drain'
  ];
  v_add text := '';
BEGIN
  IF to_regclass('public.internal_edge_job_allowlist') IS NOT NULL THEN
    FOREACH v_nome IN ARRAY v_novos LOOP
      INSERT INTO public.internal_edge_job_allowlist (function_name, note)
      VALUES (v_nome, 'reconciliado por 20261209014000')
      ON CONFLICT (function_name) DO NOTHING;
    END LOOP;
    RETURN;
  END IF;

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
    v_def := regexp_replace(v_def, ',\s*,', ',', 'g');
    EXECUTE v_def;
  END IF;
END
$allow$;