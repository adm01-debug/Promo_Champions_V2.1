-- Liga o produtor que faltava nos webhooks genericos de saida.
--
-- CAUSA (medida em 02/12/2026)
-- `src/hooks/useWebhooks.ts:41-51` oferece nove eventos na tela de Webhooks
-- (deal.created, deal.updated, deal.won, deal.lost, deal.stage_changed,
-- client.created, task.completed, approval.requested, approval.decided). O
-- usuario cadastra a URL, marca os eventos e espera receber.
--
-- Nenhum desses eventos tem produtor. `git grep -n dispatch-webhook -- src
-- supabase/functions supabase/migrations` devolve um unico invoke de verdade:
-- `src/hooks/useWebhooks.ts:173`, que e o botao "testar" da propria tela e
-- manda event_type 'test.ping'. Em supabase/migrations: zero. Ou seja, o unico
-- webhook que o sistema entrega e o de teste manual — os nove eventos de
-- negocio nunca saem.
--
-- O segundo furo: `supabase/functions/dispatch-webhook/index.ts` faz UMA
-- tentativa por webhook (o laco de dispatch nao tem retry nem backoff). Uma
-- indisponibilidade de 30 segundos no destino perde o evento para sempre.
--
-- types-drift: pre-migration
-- A tabela webhook_outbox nasce no auto-apply pos-merge; o types.ts desta
-- PR ja descreve o schema resultante. Ate o merge, o job Supabase Types
-- Drift compara contra producao sem a tabela e acusa drift esperado.
-- POR QUE OUTBOX, E NAO CHAMAR A FUNCTION DO TRIGGER
-- `dispatch-webhook` exige JWT de usuario com role admin/gestor (index.ts:69 e
-- :90). Uma trigger de banco nao tem JWT de usuario — entao ela nao pode
-- chamar a function. E chamar HTTP de dentro da transacao da venda faria a
-- lentidao do destino externo virar lentidao do CRM.
--
-- Entao o evento nasce na transacao (barato: um INSERT) e e entregue depois,
-- fora dela. Mesmo desenho ja provado em supply_outbox (20261126090000),
-- credit_outbox (20261128130000) e winloss_webhook_outbox (20261201234500).
--
-- DESENHO
--   1. triggers nas cinco tabelas de origem enfileiram em webhook_outbox;
--   2. claim_webhook_outbox reserva um lote (FOR UPDATE SKIP LOCKED);
--   3. a edge function webhook-outbox-drain chama dispatch-webhook por linha;
--   4. finish_webhook_outbox marca delivered, devolve a fila com backoff
--      exponencial (2, 4, 8, 16, 32 minutos), ou manda para dead apos 5
--      tentativas.
--
-- So enfileira quando existe webhook ATIVO assinando aquele evento: sem
-- assinante a linha seria lixo entregue a ninguem (criterio identico ao da
-- winloss_webhook_outbox).
--
-- Verificacao depois de aplicar:
--   select tgname, tgrelid::regclass from pg_trigger
--    where tgname like 'trg_webhook_outbox%' and not tgisinternal;
--   select jobname, schedule from cron.job where jobname = 'webhook-outbox-drain-5min';
--   select now() as server_time;

CREATE TABLE IF NOT EXISTS public.webhook_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event text NOT NULL,
  payload jsonb NOT NULL,
  -- Origem do evento, para auditoria e para a chave de idempotencia.
  source_table text NOT NULL,
  source_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT webhook_outbox_status_check
    CHECK (status = ANY (ARRAY['pending', 'processing', 'delivered', 'dead']::text[]))
);

-- Idempotencia dos eventos de ciclo de vida (acontecem uma vez por registro):
-- deal.created, deal.won, deal.lost, client.created, task.completed,
-- approval.requested. deal.updated e deal.stage_changed repetem de proposito,
-- entao ficam fora do indice unico.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_webhook_outbox_evento_unico
  ON public.webhook_outbox (source_table, source_id, event)
  WHERE event <> 'deal.updated' AND event <> 'deal.stage_changed';

CREATE INDEX IF NOT EXISTS idx_webhook_outbox_due
  ON public.webhook_outbox (next_attempt_at)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_webhook_outbox_origem
  ON public.webhook_outbox (source_table, source_id);

ALTER TABLE public.webhook_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.webhook_outbox FROM anon, authenticated;
GRANT SELECT ON public.webhook_outbox TO authenticated;

DROP POLICY IF EXISTS webhook_outbox_admin_read ON public.webhook_outbox;
CREATE POLICY webhook_outbox_admin_read ON public.webhook_outbox
  FOR SELECT TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_touch_updated_at()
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

DROP TRIGGER IF EXISTS trg_webhook_outbox_updated_at ON public.webhook_outbox;
CREATE TRIGGER trg_webhook_outbox_updated_at
  BEFORE UPDATE ON public.webhook_outbox
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_webhook_outbox_touch_updated_at();

-- ============================================================================
-- Enfileiramento: um unico ponto de entrada para as cinco triggers
-- ============================================================================
-- `is_active` e nao `enabled`: e a coluna que dispatch-webhook filtra
-- (index.ts:150), entao e ela que decide se o webhook recebe.
CREATE OR REPLACE FUNCTION public.enqueue_webhook_event(
  p_event        text,
  p_source_table text,
  p_source_id    uuid,
  p_payload      jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_event IS NULL OR p_source_id IS NULL THEN
    RETURN false;
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.webhooks w
     WHERE w.is_active
       AND p_event = ANY (w.events)
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.webhook_outbox (event, source_table, source_id, payload)
  VALUES (
    p_event,
    p_source_table,
    p_source_id,
    jsonb_build_object('event', p_event, 'occurred_at', now()) || COALESCE(p_payload, '{}'::jsonb)
  )
  ON CONFLICT DO NOTHING;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_webhook_event(text, text, uuid, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_webhook_event(text, text, uuid, jsonb)
  TO service_role;

COMMENT ON FUNCTION public.enqueue_webhook_event(text, text, uuid, jsonb) IS
  'Enfileira um evento em webhook_outbox se houver webhook ativo assinando o evento. Usada pelas triggers de sales, clients, tasks e approval_requests.';

-- ============================================================================
-- Produtor 1: vendas (deal.created, deal.updated, deal.won, deal.lost,
--                     deal.stage_changed)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_sale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payload  jsonb;
  v_cliente  text;
  v_vendedor text;
BEGIN
  SELECT c.name INTO v_cliente FROM public.clients c WHERE c.id = NEW.client_id;
  SELECT sp.name INTO v_vendedor FROM public.salespeople sp WHERE sp.id = NEW.salesperson_id;

  v_payload := jsonb_build_object(
    'deal_id', NEW.id,
    'status', NEW.status,
    'deal_status', NEW.deal_status,
    'stage', NEW.stage,
    'amount', NEW.amount,
    'client_id', NEW.client_id,
    'client_name', COALESCE(v_cliente, NEW.client_name),
    'salesperson_id', NEW.salesperson_id,
    'salesperson_name', v_vendedor,
    'product_name', NEW.product_name,
    'loss_reason', NEW.loss_reason,
    'closed_at', NEW.closed_at
  );

  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_webhook_event('deal.created', 'sales', NEW.id, v_payload);
  ELSE
    -- deal.updated so quando muda algo que o assinante consegue ver; nao
    -- vale disparar webhook por carimbo de updated_at ou campo interno.
    IF NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.stage IS DISTINCT FROM OLD.stage
       OR NEW.salesperson_id IS DISTINCT FROM OLD.salesperson_id
       OR NEW.client_id IS DISTINCT FROM OLD.client_id
       OR NEW.product_name IS DISTINCT FROM OLD.product_name THEN
      PERFORM public.enqueue_webhook_event('deal.updated', 'sales', NEW.id, v_payload);
    END IF;

    IF NEW.stage IS DISTINCT FROM OLD.stage THEN
      PERFORM public.enqueue_webhook_event(
        'deal.stage_changed', 'sales', NEW.id,
        v_payload || jsonb_build_object('previous_stage', OLD.stage)
      );
    END IF;
  END IF;

  -- Ganho/perdido: deal_status e derivado de status ('completed' cobre
  -- completed/won/closed, 'lost' cobre lost/cancelled), mesmo critério do
  -- trilho de win/loss em 20261201234500.
  IF NEW.deal_status = 'completed'
     AND (TG_OP = 'INSERT' OR OLD.deal_status IS DISTINCT FROM NEW.deal_status) THEN
    PERFORM public.enqueue_webhook_event('deal.won', 'sales', NEW.id, v_payload);
  ELSIF NEW.deal_status = 'lost'
     AND (TG_OP = 'INSERT' OR OLD.deal_status IS DISTINCT FROM NEW.deal_status) THEN
    PERFORM public.enqueue_webhook_event('deal.lost', 'sales', NEW.id, v_payload);
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Webhook nao vale derrubar o registro da venda (mesma decisao do gatilho de
  -- XP em 20261201200000 e do outbox de win/loss).
  RAISE WARNING 'webhook_outbox falhou para a venda %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_webhook_outbox_from_sale ON public.sales;
CREATE TRIGGER trg_webhook_outbox_from_sale
  AFTER INSERT OR UPDATE ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_webhook_outbox_from_sale();

-- ============================================================================
-- Produtor 2: clientes (client.created)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_client()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.enqueue_webhook_event(
    'client.created', 'clients', NEW.id,
    jsonb_build_object(
      'client_id', NEW.id,
      'name', NEW.name,
      'company', NEW.company,
      'email', NEW.email,
      'phone', NEW.phone,
      'cnpj', NEW.cnpj,
      'lead_source', NEW.lead_source
    )
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'webhook_outbox falhou para o cliente %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_webhook_outbox_from_client ON public.clients;
CREATE TRIGGER trg_webhook_outbox_from_client
  AFTER INSERT ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_webhook_outbox_from_client();

-- ============================================================================
-- Produtor 3: tarefas (task.completed)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_task()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.enqueue_webhook_event(
      'task.completed', 'tasks', NEW.id,
      jsonb_build_object(
        'task_id', NEW.id,
        'title', NEW.title,
        'task_type', NEW.task_type,
        'priority', NEW.priority,
        'client_id', NEW.client_id,
        'sale_id', NEW.sale_id,
        'salesperson_id', NEW.salesperson_id,
        'completed_at', COALESCE(NEW.completed_at, now())
      )
    );
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'webhook_outbox falhou para a tarefa %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_webhook_outbox_from_task ON public.tasks;
CREATE TRIGGER trg_webhook_outbox_from_task
  AFTER UPDATE OF status ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_webhook_outbox_from_task();

-- ============================================================================
-- Produtor 4: aprovacoes (approval.requested, approval.decided)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payload jsonb;
BEGIN
  v_payload := jsonb_build_object(
    'approval_id', NEW.id,
    'workflow_id', NEW.workflow_id,
    'deal_id', NEW.deal_id,
    'deal_name', NEW.deal_name,
    'requester_id', NEW.requester_id,
    'requested_value', NEW.requested_value,
    'original_value', NEW.original_value,
    'discount_percentage', NEW.discount_percentage,
    'status', NEW.status,
    'current_level', NEW.current_level,
    'resolved_at', NEW.resolved_at
  );

  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_webhook_event('approval.requested', 'approval_requests', NEW.id, v_payload);
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'pending' THEN
    -- Decidida: aprovada, rejeitada, expirada ou cancelada. 'pending' nao e
    -- decisao, e o estado inicial.
    PERFORM public.enqueue_webhook_event(
      'approval.decided', 'approval_requests', NEW.id,
      v_payload || jsonb_build_object('previous_status', OLD.status)
    );
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'webhook_outbox falhou para a aprovacao %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_webhook_outbox_from_approval ON public.approval_requests;
CREATE TRIGGER trg_webhook_outbox_from_approval
  AFTER INSERT OR UPDATE OF status ON public.approval_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_webhook_outbox_from_approval();

-- ============================================================================
-- Reserva de lote (recupera linha presa em 'processing' apos 5 min)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_webhook_outbox(p_limit integer DEFAULT 25)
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
      FROM public.webhook_outbox o
     WHERE (o.status = 'pending' AND o.next_attempt_at <= now())
        OR (o.status = 'processing' AND o.updated_at < now() - interval '5 minutes')
     ORDER BY o.next_attempt_at
     LIMIT GREATEST(COALESCE(p_limit, 25), 1)
       FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.webhook_outbox o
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

REVOKE ALL ON FUNCTION public.claim_webhook_outbox(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_webhook_outbox(integer) TO service_role;

-- ============================================================================
-- Desfecho do lote
-- ============================================================================
CREATE OR REPLACE FUNCTION public.finish_webhook_outbox(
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

  UPDATE public.webhook_outbox o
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

REVOKE ALL ON FUNCTION public.finish_webhook_outbox(uuid[], boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_webhook_outbox(uuid[], boolean, text) TO service_role;

COMMENT ON TABLE public.webhook_outbox IS
  'Fila dos nove eventos de negocio dos webhooks genericos de saida, a entregar por dispatch-webhook. '
  'Produtores: triggers trg_webhook_outbox_from_sale/_client/_task/_approval. Consumidor: edge function '
  'webhook-outbox-drain, agendada em webhook-outbox-drain-5min.';

-- ============================================================================
-- Allowlist do dispatcher interno + timeout + cron
-- ============================================================================
-- Lista vigente copiada de 20261201234500:275-305, com webhook-outbox-drain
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
      'winloss-webhook-drain',
      'webhook-outbox-drain',
      -- 20261208300000 (agenda_crons_orfaos) agendou estes tres e os pôs na
      -- lista. Esta migration copiou a lista de 20261201234500, que ainda nao
      -- os tinha, e os DERRUBOU: medido em producao, os 3 jobs falhavam a
      -- cada ciclo com internal_edge_job_not_allowed.
      'generate-executive-briefing',
      'detect-stuck-deals',
      'winloss-webhook-dispatcher'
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

-- Timeout dedicado: o drain chama dispatch-webhook por linha, e cada chamada
-- faz fan-out para os webhooks assinantes com HTTP externo. Lista vigente de
-- 20261201234500:318-333 com o drain novo acrescentado.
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
    WHEN 'webhook-outbox-drain' THEN 60000
    ELSE 5000
  END;
$function$;

REVOKE ALL ON FUNCTION public.internal_edge_job_timeout_ms(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.internal_edge_job_timeout_ms(text)
  TO service_role;

-- Offset 7: os jobs */5 deste repo saem nos minutos 0 a 4, os */15 nos minutos
-- 0 a 5 e o winloss-webhook-drain-5min em '6-59/5' (20261125110000 espalhou
-- para evitar 'job startup timeout'). '7-59/5' mantem a cadencia de 5 minutos
-- nos minutos 7, 12, 17, ..., 57, que nenhum outro job usa — nao soma ao pico.
DO $$
BEGIN
  PERFORM cron.unschedule('webhook-outbox-drain-5min')
  WHERE EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'webhook-outbox-drain-5min'
  );
  PERFORM cron.schedule(
    'webhook-outbox-drain-5min',
    '7-59/5 * * * *',
    'SELECT public.trigger_internal_edge_job(''webhook-outbox-drain'');'
  );
END;
$$;
