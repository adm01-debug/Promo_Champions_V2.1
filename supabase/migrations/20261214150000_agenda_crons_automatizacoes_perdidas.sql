-- ============================================================================
-- Finaliza o trabalho parcial da PR #1080 (resgate de agentes que nunca
-- chegou a main): automacoes que existem como Edge Function ACTIVE mas nunca
-- foram chamadas por pg_cron.
--
-- CAUSA (evidencia)
--   A branch copilot/fix-recupera-trabalho-perdido-261207-2300 continha duas
--   migrations de agendamento --
--   20261212000000_agenda_crons_renovacao_relatorios.sql e
--   20261212010000_agenda_crons_functions_automatizadas.sql -- que nunca foram
--   mergeadas. Resultado medido em producao usyxfpqlsspldubptrdl (08/12/2026):
--   dos 13 jobs que elas criam, 6 nao existem.
--
--   Dos 6, cinco tem edge pronta para rodar:
--     qbr-generator.............. allowlist ok, aceita cron ok
--     recompute-stage-baselines... allowlist ok, aceita cron ok
--     send-time-optimizer......... allowlist ok, aceita cron ok
--     snapshot-forecast........... allowlist ok, aceitava cron NAO (401)
--     winloss-webhook-dispatcher... aceita cron ok, allowlist NAO
--
--   O sexto, report-builder-execute-15min, foi descartado: a edge exige
--   report_id no corpo e um job de cron nao tem esse parametro; o caminho real
--   de relatorio agendado ja roda por scheduled-reports-runner-hourly
--   (existe em cron.job e esta na allowlist). Agenda-lo criaria um job que
--   falha a cada 15 minutos.
--
--   snapshot-forecast teve o gate ajustado nesta mesma PR para aceitar o
--   X-Cron-Secret, mantendo JWT para chamadas humanas.
-- ============================================================================

-- 1. Autoriza o dispatcher que ainda estava fora do gate.
INSERT INTO public.internal_edge_job_allowlist (function_name, note)
VALUES (
  'winloss-webhook-dispatcher',
  'Despacha webhooks de saida de win/loss para o destino configurado.'
)
ON CONFLICT (function_name) DO NOTHING;

-- 2. Agenda as cinco automacoes. Idempotente: recria o job se ja existir.
DO $$
DECLARE
  v_jobs text[][] := ARRAY[
    ['qbr-generator-monthly',            '0 9 1 * *',                          'qbr-generator'],
    ['recompute-stage-baselines-daily',  '0 4 * * *',                          'recompute-stage-baselines'],
    ['send-time-optimizer-weekly',       '30 5 * * 1',                         'send-time-optimizer'],
    ['snapshot-forecast-hourly',         '15 * * * *',                         'snapshot-forecast'],
    ['winloss-webhook-dispatcher-5min',  '2,7,12,17,22,27,32,37,42,47,52,57 * * * *', 'winloss-webhook-dispatcher']
  ];
  i int;
BEGIN
  FOR i IN 1 .. array_length(v_jobs, 1) LOOP
    PERFORM cron.unschedule(v_jobs[i][1])
    WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = v_jobs[i][1]);
    PERFORM cron.schedule(
      v_jobs[i][1],
      v_jobs[i][2],
      format('SELECT public.trigger_internal_edge_job(%L);', v_jobs[i][3])
    );
  END LOOP;
END;
$$;
