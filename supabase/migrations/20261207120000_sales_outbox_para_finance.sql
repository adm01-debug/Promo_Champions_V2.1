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
  v_cliente_nome text;
  v_cliente_doc  text;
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

  SELECT c.name, c.cnpj INTO v_cliente_nome, v_cliente_doc
    FROM public.clients c WHERE c.id = NEW.client_id;

  INSERT INTO public.sales_outbox (order_id, payload)
  VALUES (
    NEW.id,
    jsonb_build_object(
      'event', 'venda.aprovada',
      'order_id', NEW.id,
      'order_number', NEW.order_number,
      'quote_id', NEW.quote_id,
      'numero_documento', NEW.order_number,
      'cliente_id', NEW.client_id,
      'cliente_nome', COALESCE(v_cliente_nome, 'Cliente ' || COALESCE(NEW.order_number, '')),
      'cliente_documento', v_cliente_doc,
      'total', NEW.total,
      'subtotal', NEW.subtotal,
      'frete', NEW.shipping,
      'aprovada_em', now()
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
         'event', 'venda.aprovada',
         'order_id', o.id,
         'order_number', o.order_number,
         'quote_id', o.quote_id,
         'numero_documento', o.order_number,
         'cliente_id', o.client_id,
         'cliente_nome', COALESCE(c.name, 'Cliente ' || o.order_number),
         'cliente_documento', c.cnpj,
         'total', o.total,
         'subtotal', o.subtotal,
         'frete', o.shipping,
         'aprovada_em', o.created_at
       )
  FROM public.orders o
  LEFT JOIN public.clients c ON c.id = o.client_id
 WHERE o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')
   AND COALESCE(o.credit_status, 'nao_aplicavel') IN ('nao_aplicavel', 'aprovado')
ON CONFLICT (order_id, event) DO NOTHING;

COMMENT ON TABLE public.sales_outbox IS
  'Fila de entrega de vendas aprovadas do Promo Champions ao Promo Finance (edge sales-dispatch).';
