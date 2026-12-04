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
