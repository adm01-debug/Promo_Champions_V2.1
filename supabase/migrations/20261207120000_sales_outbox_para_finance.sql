-- Enfileira a venda aprovada para o Promo Finance.
--
-- CAUSA (medida em 07/12/2026)
-- `sales-dispatch` existe e entrega `sales_outbox` ao `receber-venda` do
-- Finance, mas a tabela nunca foi criada e nada a enchia: nenhuma venda
-- aprovada no Champions virava titulo em `contas_receber` no Finance. O
-- vendedor fechava a venda e o Financeiro so descobria pelo WhatsApp.
--
-- DESENHO (mesmo das outras outboxes do repo: supply_outbox 20261126090000,
-- credit_outbox 20261128130000, webhook_outbox 20261208530000)
--   1. trigger em `orders` enfileira quando o pedido vira vendavel;
--   2. `sales-dispatch` drena, assina com HMAC e entrega ao `receber-venda`;
--   3. 2xx = delivered; falha volta com backoff e vira dead apos 5 tentativas.
--
-- CONTRATO (fixado em 07/12/2026 lendo o receptor)
-- O `receber-venda` do Finance valida o envelope com Zod STRICT
-- (`Promo_Finance_V2/supabase/functions/_shared/venda/schemas.ts`):
--   { event: 'venda.aprovada', correlation_key, payload: { pedido_id,
--     pedido_numero?, valor_total, vencimento? 'YYYY-MM-DD',
--     cliente?: { nome?, cnpj?, email? } } }
-- `correlation_key` e' preenchido pelo dispatcher com o id da linha. Payload
-- com chave fora desse contrato responde 422 e a venda vira dead-letter, por
-- isso o build abaixo so emite as chaves do schema.
--
-- "Vendavel" = status 'confirmed' (ou adiante) E credito nao bloqueando
-- ('nao_aplicavel' ou 'aprovado'). A analise de credito da primeira venda
-- (20261128130000) segura o pedido em 'aguardando_credito' e depois move
-- credit_status; por isso o gatilho tambem escuta UPDATE de credit_status.
-- Nao sobrescreve linha ja entregue: a venda tem um titulo so.

CREATE TABLE IF NOT EXISTS public.sales_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event text NOT NULL DEFAULT 'venda.aprovada',
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sales_outbox_status_check
    CHECK (status = ANY (ARRAY['pending', 'processing', 'delivered', 'dead']::text[]))
);

ALTER TABLE public.sales_outbox
  DROP CONSTRAINT IF EXISTS sales_outbox_order_event_key;
ALTER TABLE public.sales_outbox
  ADD CONSTRAINT sales_outbox_order_event_key UNIQUE (order_id, event);

CREATE INDEX IF NOT EXISTS idx_sales_outbox_due
  ON public.sales_outbox (next_attempt_at) WHERE status = 'pending';

ALTER TABLE public.sales_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sales_outbox FROM anon, authenticated;
GRANT SELECT ON public.sales_outbox TO authenticated;

DROP POLICY IF EXISTS sales_outbox_admin_read ON public.sales_outbox;
CREATE POLICY sales_outbox_admin_read ON public.sales_outbox
  FOR SELECT TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

CREATE OR REPLACE FUNCTION public.tg_sales_outbox_touch_updated_at()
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

DROP TRIGGER IF EXISTS trg_sales_outbox_updated_at ON public.sales_outbox;
CREATE TRIGGER trg_sales_outbox_updated_at
  BEFORE UPDATE ON public.sales_outbox
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_sales_outbox_touch_updated_at();

CREATE OR REPLACE FUNCTION public.tg_sales_outbox_from_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cliente_nome  text;
  v_cliente_cnpj  text;
  v_cliente_email text;
  v_vendedor      text;
  v_vencimento    date;
BEGIN
  IF NEW.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN NEW;
  END IF;
  IF COALESCE(NEW.credit_status, 'nao_aplicavel') NOT IN ('nao_aplicavel', 'aprovado') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND OLD.status IS NOT DISTINCT FROM NEW.status
     AND OLD.credit_status IS NOT DISTINCT FROM NEW.credit_status THEN
    RETURN NEW;
  END IF;

  SELECT c.name, c.cnpj, c.email
    INTO v_cliente_nome, v_cliente_cnpj, v_cliente_email
    FROM public.clients c WHERE c.id = NEW.client_id;

  SELECT s.email INTO v_vendedor
    FROM public.salespeople s WHERE s.id = NEW.salesperson_id;

  -- Regra de vencimento igual a do receptor (30 dias); explicitar aqui evita
  -- que o Finance grave uma data diferente da combinada no pedido.
  v_vencimento := (COALESCE(NEW.created_at, now())::date + 30);

  INSERT INTO public.sales_outbox (order_id, payload)
  VALUES (
    NEW.id,
    jsonb_build_object(
      'pedido_id', NEW.id,
      'pedido_numero', NEW.order_number,
      'valor_total', COALESCE(NEW.total, 0),
      'vencimento', to_char(v_vencimento, 'YYYY-MM-DD'),
      'cliente', jsonb_build_object(
        'nome', COALESCE(NULLIF(btrim(COALESCE(v_cliente_nome, '')), ''), NULLIF(btrim(COALESCE(NEW.metadata ->> 'client_name', '')), '')),
        'cnpj', v_cliente_cnpj,
        'email', v_cliente_email
      ),
      'vendedor_email', v_vendedor,
      'origem', 'promo_champions'
    )
  )
  ON CONFLICT (order_id, event) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Fila nao vale derrubar a venda (mesma decisao do webhook_outbox).
  RAISE WARNING 'sales_outbox falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sales_outbox_from_order ON public.orders;
CREATE TRIGGER trg_sales_outbox_from_order
  AFTER INSERT OR UPDATE OF status, credit_status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_sales_outbox_from_order();

-- Vendas que ja estavam aprovadas antes desta migration precisam ir tambem:
-- sem o backfill, so as vendas novas chegariam ao Finance.
INSERT INTO public.sales_outbox (order_id, payload)
SELECT o.id,
       jsonb_build_object(
         'pedido_id', o.id,
         'pedido_numero', o.order_number,
         'valor_total', COALESCE(o.total, 0),
         'vencimento', to_char((COALESCE(o.created_at, now())::date + 30), 'YYYY-MM-DD'),
         'cliente', jsonb_build_object(
           'nome', COALESCE(NULLIF(btrim(COALESCE(c.name, '')), ''), NULLIF(btrim(COALESCE(o.metadata ->> 'client_name', '')), '')),
           'cnpj', c.cnpj,
           'email', c.email
         ),
         'vendedor_email', s.email,
         'origem', 'promo_champions'
       )
  FROM public.orders o
  LEFT JOIN public.clients c ON c.id = o.client_id
  LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
 WHERE o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')
   AND COALESCE(o.credit_status, 'nao_aplicavel') IN ('nao_aplicavel', 'aprovado')
ON CONFLICT (order_id, event) DO NOTHING;

COMMENT ON TABLE public.sales_outbox IS
  'Fila de entrega de vendas aprovadas do Promo Champions ao Promo Finance (edge sales-dispatch).';

-- ---------------------------------------------------------------------------
-- Disparo: autoriza o job, define o timeout e agenda o cron de 1 minuto.
-- Sem isto a fila enche e nunca drena — foi exatamente o que aconteceu com
-- `supply_outbox` antes de 20261126090000.
-- A allowlist vigente em producao e' a tabela `internal_edge_job_allowlist`
-- (a funcao `trigger_internal_edge_job` le dela); nao recriar a funcao aqui.
-- ---------------------------------------------------------------------------

INSERT INTO public.internal_edge_job_allowlist (function_name, note)
VALUES ('sales-dispatch', 'drena sales_outbox e entrega a venda aprovada ao Promo Finance (receber-venda)')
ON CONFLICT (function_name) DO NOTHING;

CREATE OR REPLACE FUNCTION public.internal_edge_job_timeout_ms(p_function_name text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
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

REVOKE ALL ON FUNCTION public.internal_edge_job_timeout_ms(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.internal_edge_job_timeout_ms(text) TO service_role;

DO $$
BEGIN
  PERFORM cron.unschedule('sales-dispatch-1min')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sales-dispatch-1min');
  PERFORM cron.schedule(
    'sales-dispatch-1min',
    '* * * * *',
    'SELECT public.trigger_internal_edge_job(''sales-dispatch'');'
  );
END;
$$;
