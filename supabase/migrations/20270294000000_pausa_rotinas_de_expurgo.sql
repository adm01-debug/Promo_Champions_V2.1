-- Pausa as rotinas de expurgo: a regra é guardar tudo, sempre auditável.
-- Nada é apagado, agendamento nenhum é removido e nenhuma tabela muda. Pode rodar mais de uma vez.
--
-- Para religar (só com ordem do dono):
--   SELECT cron.alter_job(jobid, active := true) FROM cron.job
--    WHERE jobname IN ('cleanup-stale-logs-daily', 'purge_old_telemetry_daily', 'purge-telemetry-retention-daily', 'csp-reports-purge-diario', 'purge-rollback-snapshots-daily', 'gc-call-recording-ingest-jobs');

DO $pausa$
DECLARE
  r record;
BEGIN
  IF to_regclass('cron.job') IS NULL THEN
    RETURN;
  END IF;
  FOR r IN
    SELECT jobid FROM cron.job
     WHERE active AND jobname IN (
       'cleanup-stale-logs-daily',
       'purge_old_telemetry_daily',
       'purge-telemetry-retention-daily',
       'csp-reports-purge-diario',
       'purge-rollback-snapshots-daily',
       'gc-call-recording-ingest-jobs'
     )
  LOOP
    PERFORM cron.alter_job(r.jobid, active := false);
  END LOOP;
END
$pausa$;
