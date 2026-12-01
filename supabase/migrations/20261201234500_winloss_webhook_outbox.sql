-- Liga o produtor que faltava: hoje NENHUM webhook de win/loss e entregue.
--
-- CAUSA (medida em 01/12/2026)
-- `winloss-webhook-dispatcher` foi escrita para cron: usa
-- isAuthorizedCronRequest (index.ts:7) e aceita o X-Cron-Secret que o
-- dispatcher interno envia. Mas ela NAO tem job nenhum — a sonda
-- supabase/tests/cron_jobs_diagnostics.sql leu 49 jobs ativos em cron.job e
-- nenhum chama essa funcao. Varredura no repo: o unico chamador e
-- supabase/functions/winloss-webhook-replay/index.ts:349, que e o caminho de
-- REPLAY MANUAL de dead-letter.
--
-- Consequencia: as assinaturas em winloss_webhook_subscriptions nunca recebem
-- nada em operacao normal, e `winloss-webhook-health-monitor-15min` (job 42,
-- agendado) monitora uma entrega que nunca acontece.
--
-- POR QUE PRECISA DE OUTBOX, E NAO SO DE UM CRON
-- O dispatcher recebe o PAYLOAD DE UM EVENTO (DispatcherPayloadSchema exige
-- `event`), nao varre fila. Agendar a funcao direto mandaria um corpo sem
-- evento e seria recusado na validacao. Entao o evento precisa nascer no
-- fechamento da venda e ficar guardado ate ser entregue — o mesmo desenho ja
-- usado em supply_outbox (20261126090000) e credit_outbox (20261128130000).
--
-- DESENHO
--   1. trigger em public.sales enfileira no fechamento (ganho ou perdido);
--   2. claim_winloss_outbox reserva um lote (FOR UPDATE SKIP LOCKED);
--   3. a edge function winloss-webhook-drain chama o dispatcher por linha;
--   4. finish_winloss_outbox marca delivered, ou devolve a fila com backoff
--      exponencial, ou manda para dead apos 5 tentativas.
--
-- So enfileira quando existe assinatura ATIVA para aquele evento: sem
-- assinante, a linha seria lixo entregue a ninguem.

CREATE TABLE IF NOT EXISTS public.winloss_webhook_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  event text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT winloss_webhook_outbox_status_check
    CHECK (status = ANY (ARRAY['pending', 'processing', 'delivered', 'dead']::text[])),
  -- Idempotencia: uma venda entrega cada evento uma unica vez, mesmo que o
  -- status seja mexido varias vezes.
  CONSTRAINT winloss_webhook_outbox_sale_event_key UNIQUE (sale_id, event)
);

CREATE INDEX IF NOT EXISTS idx_winloss_outbox_due
  ON public.winloss_webhook_outbox (next_attempt_at)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_winloss_outbox_sale
  ON public.winloss_webhook_outbox (sale_id);

ALTER TABLE public.winloss_webhook_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.winloss_webhook_outbox FROM anon, authenticated;
GRANT SELECT ON public.winloss_webhook_outbox TO authenticated;

DROP POLICY IF EXISTS winloss_webhook_outbox_admin_read ON public.winloss_webhook_outbox;
CREATE POLICY winloss_webhook_outbox_admin_read ON public.winloss_webhook_outbox
  FOR SELECT TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

CREATE OR REPLACE FUNCTION public.tg_winloss_outbox_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_winloss_outbox_updated_at ON public.winloss_webhook_outbox;
CREATE TRIGGER trg_winloss_outbox_updated_at
  BEFORE UPDATE ON public.winloss_webhook_outbox
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_winloss_outbox_touch_updated_at();

-- ============================================================================
-- Produtor: enfileira no fechamento da venda
-- ============================================================================
CREATE OR REPLACE FUNCTION public.tg_winloss_enqueue_from_sale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event text;
  v_cliente text;
  v_vendedor text;
BEGIN
  -- deal_status e GENERATED a partir de status: 'completed' cobre
  -- completed/won/closed e 'lost' cobre lost/cancelled.
  v_event := CASE NEW.deal_status
               WHEN 'completed' THEN 'winloss.deal.won'
               WHEN 'lost'      THEN 'winloss.deal.lost'
               ELSE NULL
             END;
  IF v_event IS NULL THEN
    RETURN NEW;
  END IF;

  -- Sem assinante ativo para o evento, a linha nao teria destino.
  IF NOT EXISTS (
    SELECT 1
      FROM public.winloss_webhook_subscriptions s
     WHERE s.active
       AND v_event = ANY (s.events)
  ) THEN
    RETURN NEW;
  END IF;

  SELECT c.name INTO v_cliente
    FROM public.clients c
   WHERE c.id = NEW.client_id;

  SELECT sp.name INTO v_vendedor
    FROM public.salespeople sp
   WHERE sp.id = NEW.salesperson_id;

  INSERT INTO public.winloss_webhook_outbox (sale_id, event, payload)
  VALUES (
    NEW.id,
    v_event,
    jsonb_build_object(
      'event', v_event,
      'deal_id', NEW.id,
      'deal_status', NEW.deal_status,
      'raw_status', NEW.status,
      'amount', NEW.amount,
      'client_id', NEW.client_id,
      'client_name', COALESCE(v_cliente, NEW.client_name),
      'salesperson_id', NEW.salesperson_id,
      'salesperson_name', v_vendedor,
      'product_name', NEW.product_name,
      'loss_reason', NEW.loss_reason,
      'competitor_name', NEW.competitor_name,
      'closed_at', NEW.closed_at,
      'source', 'promo_champions'
    )
  )
  ON CONFLICT (sale_id, event) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Webhook nao vale derrubar o registro da venda (mesma decisao do gatilho de
  -- XP em 20261201200000). A falha fica no log do Postgres.
  RAISE WARNING 'winloss outbox falhou para a venda %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_winloss_enqueue_from_sale ON public.sales;
CREATE TRIGGER trg_winloss_enqueue_from_sale
  AFTER INSERT OR UPDATE OF status ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_winloss_enqueue_from_sale();

-- ============================================================================
-- Reserva de lote (recupera linha presa em 'processing' apos 5 min)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_winloss_outbox(p_limit integer DEFAULT 25)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rows jsonb;
BEGIN
  WITH due AS (
    SELECT o.id
      FROM public.winloss_webhook_outbox o
     WHERE (o.status = 'pending' AND o.next_attempt_at <= now())
        OR (o.status = 'processing' AND o.updated_at < now() - interval '5 minutes')
     ORDER BY o.next_attempt_at
     LIMIT GREATEST(COALESCE(p_limit, 25), 1)
       FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.winloss_webhook_outbox o
       SET status = 'processing',
           attempts = o.attempts + 1,
           updated_at = now()
      FROM due
     WHERE o.id = due.id
    RETURNING o.id, o.event, o.payload, o.attempts
  )
  SELECT COALESCE(
           jsonb_agg(
             jsonb_build_object(
               'id', c.id,
               'event', c.event,
               'payload', c.payload,
               'attempts', c.attempts
             )
           ),
           '[]'::jsonb
         )
    INTO v_rows
    FROM claimed c;

  RETURN v_rows;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_winloss_outbox(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_winloss_outbox(integer) TO service_role;

-- ============================================================================
-- Desfecho do lote
-- ============================================================================
CREATE OR REPLACE FUNCTION public.finish_winloss_outbox(
  p_ids uuid[],
  p_ok boolean,
  p_error text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  IF p_ids IS NULL OR array_length(p_ids, 1) IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.winloss_webhook_outbox o
     SET status = CASE
                    WHEN p_ok THEN 'delivered'
                    WHEN o.attempts >= 5 THEN 'dead'
                    ELSE 'pending'
                  END,
         delivered_at = CASE WHEN p_ok THEN now() ELSE o.delivered_at END,
         last_error = CASE WHEN p_ok THEN NULL ELSE left(COALESCE(p_error, 'unknown'), 1000) END,
         next_attempt_at = CASE
                             WHEN p_ok OR o.attempts >= 5 THEN o.next_attempt_at
                             ELSE now()
                               + (least(power(2, greatest(o.attempts, 1))::int, 64) * interval '1 minute')
                           END
   WHERE o.id = ANY (p_ids);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.finish_winloss_outbox(uuid[], boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_winloss_outbox(uuid[], boolean, text) TO service_role;

COMMENT ON TABLE public.winloss_webhook_outbox IS
  'Fila de eventos de fechamento de venda a entregar por winloss-webhook-dispatcher. '
  'Produtor: trigger trg_winloss_enqueue_from_sale. Consumidor: edge function '
  'winloss-webhook-drain, agendada em winloss-webhook-drain-1min.';

-- ============================================================================
-- Allowlist do dispatcher interno + timeout + cron
-- ============================================================================
-- Lista vigente copiada de 20261128130000:394-423, com winloss-webhook-drain
-- acrescentada. Recriar a funcao sem a lista inteira regrediria o dispatcher.
CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
BEGIN
  IF p_function_name IS NULL OR NOT (
    p_function_name = ANY (ARRAY[
      'notify-v4-quote-status',
      'check-v4-callback-alerts',
      'cron-failure-alerter',
      'process-call-recording-ingest',
      'edge-retry-threshold-alert',
      'deal-risk-digest',
      'email-bulk-retry',
      'wal-health-alert',
      'winloss-webhook-health-monitor',
      'webvitals-regression-alert',
      'sequence-runner',
      'process-cadence-tasks',
      'process-scheduled-sends',
      'check-quote-expiration',
      'check-lead-sla',
      'sdr-consecutive-alerts',
      'activity-goal-alerts',
      'challenge-expiration-alerts',
      'send-alert-notifications',
      'auto-reassign-inactive',
      'access-denied-alerts',
      'scheduled-reports-runner',
      'rotate-daily-challenges',
      'bitrix24-sync',
      'semantic-reindex-batch',
      'supply-dispatch',
      'credit-dispatch',
      'winloss-webhook-drain'
    ]::text[])
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed';
  END IF;

  RETURN public.post_internal_edge_job(p_function_name, 1, 3);
END;
$function$;

REVOKE ALL ON FUNCTION public.trigger_internal_edge_job(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trigger_internal_edge_job(text)
  TO service_role;

-- Timeout dedicado: o drain chama o dispatcher por linha, e o dispatcher faz
-- fan-out com retry 3x por assinante. Lista vigente de 20261128130000:444-454
-- com o drain acrescentado.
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
    WHEN 'winloss-webhook-drain' THEN 60000
    ELSE 5000
  END;
$function$;

REVOKE ALL ON FUNCTION public.internal_edge_job_timeout_ms(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.internal_edge_job_timeout_ms(text)
  TO service_role;

-- Offset 6: os jobs */5 deste repo saem nos minutos 0 a 4 e os */15 nos
-- minutos 0 a 5 (20261125110000 espalhou justamente para evitar
-- 'job startup timeout', derrubando o pico de 13 para 3 jobs por minuto).
-- '6-59/5' mantem a cadencia de 5 minutos nos minutos 6, 11, 16, ..., 56, que
-- nenhum desses jobs usa — entao nao soma ao pico.
DO $$
BEGIN
  PERFORM cron.unschedule('winloss-webhook-drain-5min')
  WHERE EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'winloss-webhook-drain-5min'
  );
  PERFORM cron.schedule(
    'winloss-webhook-drain-5min',
    '6-59/5 * * * *',
    'SELECT public.trigger_internal_edge_job(''winloss-webhook-drain'');'
  );
END;
$$;
