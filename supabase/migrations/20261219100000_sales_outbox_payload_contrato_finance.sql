-- Corrige o payload da fila sales_outbox (Champions -> Financeiro) para o contrato real do receptor.
-- Arquivo canonico: aplicado pelo merge via auto-apply-migrations; nao rodar a mao.
--
-- ============================================================================
-- Payload da fila de vendas Champions -> Finance no contrato do receptor.
--
-- CAUSA (lido em Promo_Finance_V2@main, supabase/functions/_shared/venda/schemas.ts)
--   O envelope e' z.object({event, correlation_key, payload}).strict(), mas o
--   `payload` e' .passthrough() com superRefine: exige `os_id` OU `pedido_id`
--   (erro 422 "informe os_id ou pedido_id"). O payload emitido por
--   tg_sales_outbox_from_order (20261211120000) so tem order_id/order_number/
--   total/..., sem pedido_id: todo envio responderia 422 -> http_422 ->
--   backoff -> dead apos 5 tentativas. Alem disso o valor do titulo vem de
--   valor_liquido/valor_total (regras.ts:valorDoTitulo); a main manda `total`,
--   entao, mesmo se passasse, o titulo nasceria com valor 0.
--   Chave extra (vendedor_email, origem, order_id...) NAO e' rejeitada: o
--   payload e' passthrough. So chave extra no ENVELOPE e' rejeitada.
--
-- CORRECAO
--   1. helper public.fn_sales_outbox_payload(order_id) monta o payload no
--      contrato (pedido_id, pedido_numero, valor_total, cliente{nome,cnpj,
--      email}, vendedor_email, source);
--   2. tg_sales_outbox_from_order passa a usar o helper;
--   3. linhas ainda nao entregues (pending/dead) com payload antigo sao
--      reescritas e voltam para a fila. 'delivered' e 'processing' NAO sao
--      tocadas. Reenvio e' seguro: o receptor e' idempotente por
--      contas_receber.referencia_externa = venda:<pedido_id>:<event>.
--
-- DECISOES
--   * `vencimento` fica FORA do payload: o receptor aplica hoje+30
--     (regras.ts:dataVencimento) e a regra e' dele. A branch
--     claude/feat-sales-outbox-finance mandava created_at+30, o que geraria
--     titulo ja vencido para pedido antigo do backfill. Se o dono preferir a
--     data do pedido, e' so acrescentar a chave 'vencimento' no helper.
--   * `origem` da branch sai; o receptor ja grava origem='promo_champions'
--     fixo e o campo equivalente do schema e' `source` (max 40).
-- ============================================================================

-- PRE-CHECK (somente leitura, rodar antes do merge):
--   SELECT status, count(*), min(attempts), max(attempts),
--          count(*) FILTER (WHERE payload ? 'pedido_id') AS ja_no_contrato
--     FROM public.sales_outbox GROUP BY status;
--   SELECT last_error, count(*) FROM public.sales_outbox
--    WHERE last_error IS NOT NULL GROUP BY 1;

CREATE OR REPLACE FUNCTION public.fn_sales_outbox_payload(p_order_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_strip_nulls(jsonb_build_object(
    'pedido_id', o.id,
    'pedido_numero', o.order_number,
    'valor_total', COALESCE(o.total, 0),
    'cliente', jsonb_build_object(
      'nome', COALESCE(
        NULLIF(btrim(COALESCE(c.name, '')), ''),
        NULLIF(btrim(COALESCE(o.metadata ->> 'client_name', '')), '')
      ),
      'cnpj', c.cnpj,
      'email', c.email
    ),
    'vendedor_email', s.email,
    'source', 'promo_champions'
  ))
  FROM public.orders o
  LEFT JOIN public.clients c ON c.id = o.client_id
  LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
  WHERE o.id = p_order_id;
$$;

REVOKE ALL ON FUNCTION public.fn_sales_outbox_payload(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_sales_outbox_payload(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.tg_sales_outbox_from_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  INSERT INTO public.sales_outbox (order_id, payload)
  VALUES (NEW.id, public.fn_sales_outbox_payload(NEW.id))
  ON CONFLICT (order_id, event) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Fila nao vale derrubar a venda (mesma decisao da migration original).
  RAISE WARNING 'sales_outbox falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

-- Fila: reescreve o que ainda nao foi entregue e recoloca para envio.
-- Nunca toca 'delivered' (titulo ja aberto) nem 'processing'.
UPDATE public.sales_outbox q
   SET payload         = public.fn_sales_outbox_payload(q.order_id),
       status          = 'pending',
       attempts        = 0,
       last_error      = NULL,
       next_attempt_at = now()
 WHERE q.status IN ('pending', 'dead')
   AND NOT (q.payload ? 'pedido_id')
   AND public.fn_sales_outbox_payload(q.order_id) IS NOT NULL;

-- POS-CHECK (somente leitura, depois do merge e de alguns minutos de cron):
--   SELECT status, count(*), count(*) FILTER (WHERE payload ? 'pedido_id') AS no_contrato
--     FROM public.sales_outbox GROUP BY status;     -- esperado: pending -> delivered
--   SELECT last_error, count(*) FROM public.sales_outbox
--    WHERE status <> 'delivered' GROUP BY 1;        -- esperado: vazio
--   No Finance: SELECT count(*) FROM contas_receber WHERE origem='promo_champions';
