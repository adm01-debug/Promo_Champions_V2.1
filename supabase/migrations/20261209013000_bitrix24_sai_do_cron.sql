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
-- A allowlist desta mesma funcao tambem aceitava 'bitrix24-sync'. Desde a
-- 20261209015000 os nomes aceitos vivem em public.internal_edge_job_allowlist,
-- nao mais no corpo da funcao: basta remover a linha da tabela. Reinstalar a
-- funcao aqui com lista literal (como esta migration fazia) sobrescrevia a
-- versao que le a tabela e derrubava todos os jobs que so existem nela.
DO $fn$
BEGIN
  IF to_regclass('public.internal_edge_job_allowlist') IS NOT NULL THEN
    DELETE FROM public.internal_edge_job_allowlist WHERE function_name = 'bitrix24-sync';
  END IF;
END
$fn$;

