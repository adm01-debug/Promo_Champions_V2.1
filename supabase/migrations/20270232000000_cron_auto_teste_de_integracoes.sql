-- ============================================================================
-- Liga o PRODUTOR do auto-teste de integrações.
--
-- CAUSA
--   A tela /admin/conexoes tem, desde 04/2026, as duas pontas de um fluxo que
--   nunca existiu no meio:
--     - AutoTestIntervalCard.tsx:29,57 e FailureWindowCard.tsx:27,47 gravam
--       public.integration_autotest_settings (interval_minutes, enabled,
--       failure_window_minutes) — e NADA no banco, no cron ou em
--       supabase/functions/ lia esses campos: a configuração era gravada e
--       ignorada;
--     - AutoTestJobStatusCard.tsx:19 lê a última linha de
--       public.integration_autotest_jobs — tabela criada na mesma migration
--       (20260425134635_3ac0d5c6-a014-4bf2-bc93-adde2f5969d8.sql:50) em que
--       NINGUÉM jamais escreveu: zero INSERT em corpo de função no schema, zero
--       ocorrência em supabase/functions/, zero cron. O card mostrava
--       "Nenhuma execução registrada." desde o primeiro dia.
--   O único teste que existia era o manual, uma conexão por clique
--   (supabase/functions/test-integration-connection, chamado por
--   src/hooks/admin/useIntegrationConnections.ts:122).
--
-- O QUE MUDA
--   1. autoriza `run-integration-autotests` no gate trigger_internal_edge_job;
--   2. dá 60 s de timeout ao job (cada sonda tem timeout de 8 a 10 s e o lote
--      percorre todas as conexões habilitadas; o fallback de 5000 ms cortaria a
--      chamada no meio);
--   3. agenda o tick de 5 em 5 minutos — o PISO da faixa que a tela aceita
--      (CHECK de 5 a 1440 min, supabase/schema.sql:5697). Quem decide se o tick
--      vira execução é a própria function, comparando o relógio com
--      interval_minutes (supabase/functions/run-integration-autotests/agendamento.ts).
--      É esse passo que faz o número digitado pelo dono finalmente valer.
--
-- SEM DDL: as tabelas, a RLS e as policies já existem desde 04/2026; o job
-- escreve com service_role. Nada de CREATE/ALTER TABLE aqui.
-- ============================================================================

INSERT INTO public.internal_edge_job_allowlist (function_name, note)
VALUES (
  'run-integration-autotests',
  'Auto-teste de integracoes: roda as sondas das conexoes habilitadas, grava integration_health_checks (triggered_by=auto) e fecha o resumo em integration_autotest_jobs.'
)
ON CONFLICT (function_name) DO NOTHING;

CREATE OR REPLACE FUNCTION public.internal_edge_job_timeout_ms(p_function_name text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  SELECT CASE p_function_name
    WHEN 'semantic-reindex-batch' THEN 120000
    WHEN 'process-call-recording-ingest' THEN 60000
    WHEN 'cron-failure-alerter' THEN 60000
    WHEN 'wal-health-alert' THEN 60000
    WHEN 'send-alert-notifications' THEN 60000
    WHEN 'access-denied-alerts' THEN 60000
    WHEN 'supply-dispatch' THEN 60000
    WHEN 'credit-dispatch' THEN 60000
    WHEN 'sales-dispatch' THEN 60000
    WHEN 'winloss-webhook-drain' THEN 60000
    WHEN 'webhook-outbox-drain' THEN 60000
    WHEN 'run-integration-autotests' THEN 60000
    ELSE 5000
  END;
$function$;

REVOKE ALL ON FUNCTION public.internal_edge_job_timeout_ms(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.internal_edge_job_timeout_ms(text)
  TO service_role;

DO $$
BEGIN
  PERFORM cron.unschedule('run-integration-autotests-5min')
  WHERE EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'run-integration-autotests-5min'
  );
  PERFORM cron.schedule(
    'run-integration-autotests-5min',
    '*/5 * * * *',
    'SELECT public.trigger_internal_edge_job(''run-integration-autotests'');'
  );
END;
$$;

-- Verificação pós-aplicação (colar a saída na PR, com server_time):
--   SELECT now() AS server_time;
--   SELECT jobname, schedule, active FROM cron.job
--    WHERE jobname = 'run-integration-autotests-5min';
--   -- esperado: 1 linha, '*/5 * * * *', active = true
--   SELECT public.internal_edge_job_timeout_ms('run-integration-autotests');
--   -- esperado: 60000
--   -- após ~10 min, com integration_autotest_settings.enabled = true:
--   SELECT started_at, finished_at, status, total, succeeded, failed
--     FROM public.integration_autotest_jobs ORDER BY started_at DESC LIMIT 3;
--   SELECT triggered_by, count(*) FROM public.integration_health_checks
--    WHERE checked_at > now() - interval '1 hour' GROUP BY 1;
--   -- esperado: linha com triggered_by = 'auto'
--
-- DOWN (não executado pelo push):
--   SELECT cron.unschedule('run-integration-autotests-5min');
--   DELETE FROM public.internal_edge_job_allowlist
--    WHERE function_name = 'run-integration-autotests';
