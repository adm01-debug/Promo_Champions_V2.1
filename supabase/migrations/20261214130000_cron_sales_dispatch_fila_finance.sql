-- ============================================================================
-- Fecha o trabalho parcial da fila de vendas Champions -> Promo Finance.
--
-- CAUSA: regressao por reescrita de migration (perda de trabalho de agente).
--
--   A branch claude/feat-sales-outbox-finance-261207-1200 entregou o trabalho
--   completo em 224 linhas: fila, trigger, INSERT na allowlist, timeout de
--   60 s e cron.schedule. Ao refinar a migration para 20261211120000, o bloco
--   de disparo (linhas 176-224 da versao original) foi cortado e o arquivo
--   ficou com 156 linhas. O que sobrou em producao foi a fila sem quem drena.
--
--   Medido em producao usyxfpqlsspldubptrdl (08/12/2026):
--   A migration 20261211120000_sales_outbox_para_finance.sql criou
--   public.sales_outbox e o trigger que enfileira toda venda aprovada, mas
--   nunca agendou quem drena a fila. Medido:
--     sales_outbox ......... 241 linhas
--     status = 'pending' ... 241 (100%)
--     mais antiga .......... 2026-12-07 19:42:48
--   A edge sales-dispatch existe e entrega `receber-venda` ao Promo Finance,
--   porem: absent do cron.job, ausente da internal_edge_job_allowlist (0
--   linhas) e sem timeout configurado (fallback de 5000 ms, curto para
--   BATCH_SIZE = 25 entregas com HMAC e fetch).
--   Efeito de negocio: nenhuma venda aprovada no Champions abriu titulo em
--   contas_receber no Finance.
--
-- CORRECAO
--   1. autoriza sales-dispatch no gate trigger_internal_edge_job;
--   2. eleva o timeout do job para 60 s, igual aos demais dispatchers;
--   3. agenda o cron de 1 minuto.
-- ============================================================================

INSERT INTO public.internal_edge_job_allowlist (function_name, note)
VALUES (
  'sales-dispatch',
  'Drena sales_outbox: entrega venda aprovada ao receber-venda do Promo Finance.'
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
    ELSE 5000
  END;
$function$;

REVOKE ALL ON FUNCTION public.internal_edge_job_timeout_ms(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.internal_edge_job_timeout_ms(text)
  TO service_role;

DO $$
BEGIN
  PERFORM cron.unschedule('sales-dispatch-1min')
  WHERE EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'sales-dispatch-1min'
  );
  PERFORM cron.schedule(
    'sales-dispatch-1min',
    '* * * * *',
    'SELECT public.trigger_internal_edge_job(''sales-dispatch'');'
  );
END;
$$;
