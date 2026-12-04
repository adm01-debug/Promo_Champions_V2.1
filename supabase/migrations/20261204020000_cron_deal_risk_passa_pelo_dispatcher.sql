-- 1) Cron deal-risk-digest estava em producao com net.http_post cru: sem header
--    X-Cron-Secret, a Edge Function responde 401 unauthorized em todo disparo
--    (medido: net._http_response id 542171, 2026-12-04 01:31:00, status 401).
--    A migration 20260910153000 ja usava trigger_internal_edge_job(); o job foi
--    recriado fora das migrations. Este arquivo remarca o job pelo dispatcher,
--    que envia apikey + Authorization + X-Cron-Secret.
-- Idempotente: unschedule + schedule.

DO $$
BEGIN
  PERFORM cron.unschedule('deal-risk-digest-daily')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'deal-risk-digest-daily');
END;
$$;

-- 11:00 UTC = 08:00 BRT (o Brasil nao adota horario de verao).
SELECT cron.schedule(
  'deal-risk-digest-daily',
  '0 11 * * *',
  'SELECT public.trigger_internal_edge_job(''deal-risk-digest'');'
);

-- 2) Trava: o comando do job precisa passar pelo dispatcher. Se alguem recriar
--    com net.http_post direto, o job deixa de autenticar e volta o 401.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname = 'deal-risk-digest-daily'
      AND command LIKE '%trigger_internal_edge_job%'
  ) THEN
    RAISE EXCEPTION 'deal-risk-digest-daily precisa usar trigger_internal_edge_job';
  END IF;
END;
$$;