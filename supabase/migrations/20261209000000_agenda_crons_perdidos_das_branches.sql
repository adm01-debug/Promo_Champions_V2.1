-- Agenda os crons que as branches de agente pediam e que nunca chegaram a producao.
--
-- Origem: tres branches de 02-04/12 (feat-crons-functions-sem-agendamento,
-- feat-cron-qbr-renewal-relatorios, feat-crons-customer-success) criavam jobs
-- de pg_cron. As edge functions por tras deles existem e estao deployadas, e a
-- allowlist de public.trigger_internal_edge_job ja as cobre; o que faltou foi o
-- cron.schedule. Medido em producao: 67 jobs ativos, nenhum destes seis.
--
-- Nao reescreve trigger_internal_edge_job: a versao em producao e superconjunto
-- da que as branches traziam. So agenda o que falta, com IF NOT EXISTS para nao
-- sobrescrever job que alguem ja tenha criado com outro horario.
--
-- Horarios escolhidos para nao colidir com os 67 jobs existentes e mantendo a
-- ordem de dependencia: a base (baselines) antes dos consumidores (qbr, send-time).

DO $body$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'recompute-stage-baselines-daily') THEN
    PERFORM cron.schedule('recompute-stage-baselines-daily', '0 4 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('recompute-stage-baselines');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-time-optimizer-weekly') THEN
    PERFORM cron.schedule('send-time-optimizer-weekly', '30 5 * * 1',
      $cmd$SELECT public.trigger_internal_edge_job('send-time-optimizer');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'helpdesk-sync-daily') THEN
    PERFORM cron.schedule('helpdesk-sync-daily', '35 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('helpdesk-sync');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'renewal-automation-daily') THEN
    PERFORM cron.schedule('renewal-automation-daily', '50 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('renewal-automation');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'qbr-scheduler-weekly') THEN
    PERFORM cron.schedule('qbr-scheduler-weekly', '5 7 * * 1',
      $cmd$SELECT public.trigger_internal_edge_job('qbr-scheduler');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'qbr-generator-monthly') THEN
    PERFORM cron.schedule('qbr-generator-monthly', '0 9 1 * *',
      $cmd$SELECT public.trigger_internal_edge_job('qbr-generator');$cmd$);
  END IF;
END;
$body$;

-- Trava: todo job criado aqui precisa passar pelo dispatcher interno. Chamada
-- direta a edge function sem o X-Cron-Secret volta 401 e o cron fica silencioso.
DO $body$
DECLARE
  v_bad text;
BEGIN
  SELECT string_agg(jobname, ', ') INTO v_bad
  FROM cron.job
  WHERE jobname IN (
    'recompute-stage-baselines-daily', 'send-time-optimizer-weekly',
    'helpdesk-sync-daily', 'renewal-automation-daily',
    'qbr-scheduler-weekly', 'qbr-generator-monthly'
  )
  AND command NOT LIKE '%trigger_internal_edge_job%';

  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION 'cron sem dispatcher interno: %', v_bad;
  END IF;
END;
$body$;
