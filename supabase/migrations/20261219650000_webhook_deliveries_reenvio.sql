-- types-drift: pre-migration
-- Etapa 184 (achado A-108), segunda parte: a entrega de webhook de saida era
-- tentativa unica. Falhou, vira linha em webhook_deliveries e ninguem reenvia
-- (o unico escritor era o proprio dispatch-webhook; o unico leitor, a tela).
--
-- Colunas de controle na propria linha da entrega, no mesmo desenho de
-- v4_callback_dead_letters/notify-v4-quote-status: attempts (ja existia, mas
-- nunca passava de 1), next_retry_at, retry_exhausted e a resposta que o
-- receptor mandar em Retry-After (etapa 097).
--
-- Reenvio sem limite e amplificacao: MAX_ATTEMPTS fica em 5, como no outro
-- subsistema, e o desfecho vira `retry_exhausted` em vez de tentar para sempre.

ALTER TABLE public.webhook_deliveries
  ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS retry_exhausted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_retry_at TIMESTAMPTZ;

COMMENT ON COLUMN public.webhook_deliveries.next_retry_at IS
  'Proxima tentativa da fila de reenvio (dispatch-webhook-retry). NULL = nao agendada.';
COMMENT ON COLUMN public.webhook_deliveries.retry_exhausted IS
  'true = esgotou MAX_ATTEMPTS e nao sera mais reenviada.';

-- A fila le exatamente estas linhas; sem o indice parcial o cron varre a tabela.
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_reenvio_pendente
  ON public.webhook_deliveries (next_retry_at)
  WHERE success = false AND retry_exhausted = false AND next_retry_at IS NOT NULL;

-- Cron da fila. Idempotente: unschedule antes de schedule (mesmo padrao das
-- migrations de cron anteriores). O corpo do job so chama a edge function.
DO $$
BEGIN
  PERFORM cron.unschedule('webhook-deliveries-reenvio')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'webhook-deliveries-reenvio');
EXCEPTION WHEN undefined_table THEN
  NULL;
END
$$;

SELECT cron.schedule(
  'webhook-deliveries-reenvio',
  '*/5 * * * *',
  $cron$
  SELECT net.http_post(
    url := (SELECT value FROM public._internal_secrets WHERE key = 'functions_base_url') || '/dispatch-webhook-retry',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (SELECT value FROM public._internal_secrets WHERE key = 'anon_key'),
      'Authorization', 'Bearer ' || (SELECT value FROM public._internal_secrets WHERE key = 'anon_key'),
      'X-Cron-Secret', (SELECT value FROM public._internal_secrets WHERE key = 'coaching_cron_secret')
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $cron$
);
