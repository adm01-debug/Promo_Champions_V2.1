-- types-drift: pre-migration
-- As vendas antigas paradas em quarentena na fila do Financeiro viram historico. Nada e apagado nem enviado.
--
-- Causa: em 14/12/2026 a fila sales_outbox guardou em 'quarentena' as 241 vendas anteriores a ligacao com o
-- Financeiro, esperando decisao. O dono decidiu em 27/12/2026: as vendas de hoje sao de teste.
--
-- Conferido no banco em 27/12/2026: 131 ja tinham a marca de teste (carga inicial, valor zero, sem vendedor nem
-- cliente) e 110 sao da conta do robo de testes. Nenhuma tem cara de venda real.
--
-- 1. O pedido convertido por uma conta de teste, e que perdeu o orcamento de origem, ganha a marca que os outros
--    110 ja recebem de 20270347000000. Fica anotado em private.marca_de_teste_aplicada, como os demais.
-- 2. So a linha de pedido de teste vai para 'historico'. Se alguma nao for, continua em 'quarentena' e aparece
--    no aviso do fim: alguem decide.
-- O motivo original fica em last_error. O despacho so le 'pending': nada sai para o Financeiro.
--
-- Rollback: UPDATE public.sales_outbox SET status = 'quarentena' WHERE status = 'historico' AND
-- last_error LIKE 'historico_anterior_ao_dispatcher:%'. A marca do item 1 sai pela lista
-- private.marca_de_teste_aplicada.

BEGIN;
SET LOCAL lock_timeout = '10s';

WITH m AS (
  UPDATE public.orders o SET eh_teste = true
    FROM public.salespeople s
   WHERE s.auth_user_id = o.user_id AND s.eh_teste
     AND NOT o.eh_teste
     AND o.salesperson_id IS NULL AND o.client_id IS NULL
     AND o.metadata->>'source' = 'quote_conversion'
     AND NOT EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = o.quote_id)
  RETURNING o.id)
INSERT INTO private.marca_de_teste_aplicada (tabela, registro) SELECT 'orders', id FROM m ON CONFLICT DO NOTHING;

DO $$
DECLARE
  v_movidas integer;
  v_ficam   integer;
BEGIN
  UPDATE public.sales_outbox f SET status = 'historico'
   WHERE f.status = 'quarentena' AND f.attempts = 0 AND f.delivered_at IS NULL AND private.pedido_e_de_teste(f.order_id);
  GET DIAGNOSTICS v_movidas = ROW_COUNT;
  SELECT count(*) INTO v_ficam FROM public.sales_outbox WHERE status = 'quarentena';
  RAISE NOTICE 'vendas antigas: % em historico, % continuam em quarentena', v_movidas, v_ficam;
END $$;

COMMENT ON COLUMN public.sales_outbox.status IS
  'pending | processing | delivered | dead | quarentena (espera decisao) | historico (venda antiga ou de teste, guardada sem enviar ao Financeiro).';

COMMIT;
