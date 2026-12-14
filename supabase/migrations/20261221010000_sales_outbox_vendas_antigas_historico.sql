-- ============================================================================
-- Vendas antigas da fila do Finance viram HISTORICO (nada e apagado).
--
-- Em 13/12/2026 a fila public.sales_outbox tinha 241 linhas 'pending', todas
-- criadas em 07/12/2026 pelo backfill, de pedidos de 17/07/2025 a 24/11/2026.
-- O cron sales-dispatch (20261219650000) drena a fila 'pending': sem esta
-- migration, as 241 vendas antigas virariam contas a receber no Finance, e as
-- que ja foram cobradas por fora ficariam duplicadas.
--
-- Decisao (13/12/2026, dono autorizou executar as recomendacoes): o Finance
-- recebe so as vendas novas; as antigas ficam guardadas com o motivo e podem
-- voltar para a fila, uma a uma ou todas, com:
--   UPDATE public.sales_outbox SET status = 'pending', next_attempt_at = now(),
--          last_error = NULL, updated_at = now()
--    WHERE status = 'historico' [AND order_id = '<pedido>'];
--
-- Precisa rodar ANTES de 20261219650000 (versao menor, de proposito).
-- ============================================================================

-- 20261221002000 (aplicada em 14/12) ja mandou as 241 vendas antigas para
-- 'quarentena'. O CHECK nasce aceitando os dois vocabularios, para nao derrubar
-- o estado que ja esta no banco; o UPDATE abaixo vira no-op hoje.
ALTER TABLE public.sales_outbox
  DROP CONSTRAINT IF EXISTS sales_outbox_status_check;
ALTER TABLE public.sales_outbox
  ADD CONSTRAINT sales_outbox_status_check
    CHECK (status = ANY (ARRAY['pending', 'processing', 'delivered', 'dead', 'quarentena', 'historico']::text[]));

UPDATE public.sales_outbox s
   SET status     = 'historico',
       last_error = 'historico_pre_integracao: venda anterior a ligacao Champions -> Finance (13/12/2026); reenviar so por decisao do financeiro',
       updated_at = now()
  FROM public.orders o
 WHERE o.id = s.order_id
   AND s.status = 'pending'
   AND s.attempts = 0
   AND s.delivered_at IS NULL
   AND s.created_at < '2026-12-13 00:00:00-03'
   AND o.created_at < '2026-12-07 00:00:00-03';

COMMENT ON COLUMN public.sales_outbox.status IS
  'pending | processing | delivered | dead | historico (venda anterior a 13/12/2026, guardada sem enviar ao Finance; ver 20261219640000).';
