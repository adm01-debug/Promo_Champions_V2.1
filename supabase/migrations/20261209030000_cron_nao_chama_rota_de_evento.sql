-- Crontab chamava funcoes que exigem corpo de evento. Medido em net._http_response
-- (janela de 3h ate 05/12 15:17 UTC): 19 respostas 400 "event required" e 19
-- respostas 404 "Requested function was not found".
--
-- winloss-webhook-dispatcher nao e job de varredura: e a rota de fan-out
-- acionada por um evento (DispatcherPayloadSchema exige `event` de 1..200
-- chars). O cron manda so `scheduled_at`, entao TODA execucao terminava em 400
-- e nada era entregue. Quem processa a fila e `winloss-webhook-drain`, que ja
-- roda a cada 5 minutos e devolve 200. O job sai do crontab e o nome sai da
-- allowlist, para nao voltar por engano.
--
-- Idempotente: pode rodar mais de uma vez sem efeito colateral.

DO $b$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'winloss-webhook-dispatcher-5min') THEN
    PERFORM cron.unschedule('winloss-webhook-dispatcher-5min');
    RAISE NOTICE 'job winloss-webhook-dispatcher-5min removido do crontab';
  ELSE
    RAISE NOTICE 'job winloss-webhook-dispatcher-5min ja nao existe';
  END IF;
END
$b$;

DO $a$
BEGIN
  IF to_regclass('public.internal_edge_job_allowlist') IS NOT NULL THEN
    DELETE FROM public.internal_edge_job_allowlist
     WHERE function_name = 'winloss-webhook-dispatcher';
    RAISE NOTICE 'winloss-webhook-dispatcher removido da allowlist de cron';
  END IF;
END
$a$;