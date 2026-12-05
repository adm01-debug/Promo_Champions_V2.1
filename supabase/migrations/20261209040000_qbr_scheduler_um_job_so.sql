-- Dois crons chamavam a MESMA edge qbr-scheduler:
--   qbr-scheduler-daily   '15 6 * * *'  (20261208300000)
--   qbr-scheduler-weekly  '5 7 * * 1'   (20261208460000)
--
-- A function e uma varredura idempotente: busca qbr_schedule com next_qbr_at
-- na janela de 30 dias e so cria agenda_event para os que ainda nao tem evento.
-- Rodar duas vezes no mesmo dia nao cria nada extra; o semanal apenas repetia a
-- varredura das segundas. O diario passa a ser o unico.
--
-- Idempotente.
DO $b$
DECLARE
  v_removidos int := 0;
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'qbr-scheduler-weekly') THEN
    PERFORM cron.unschedule('qbr-scheduler-weekly');
    v_removidos := v_removidos + 1;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'qbr-scheduler-daily') THEN
    PERFORM cron.schedule('qbr-scheduler-daily', '15 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('qbr-scheduler');$cmd$);
    RAISE NOTICE 'qbr-scheduler-daily reagendado';
  END IF;

  RAISE NOTICE 'qbr-scheduler-weekly removido: %', v_removidos > 0;
END
$b$;