-- Desfazer de 20270368000000_item_sem_valor_nao_vira_pedido.sql
--
-- A migration acrescenta 3 colunas, 2 gatilhos, 8 funcoes privadas e 2 publicas
-- dentro do dominio de orcamento (aprovacao que espera o ultimo item sem valor).
--
-- AS COLUNAS FICAM. `quotes.aprovacao_em_espera`, `quotes.provas_superadas` e
-- `order_items.cortesia` ja receberam dados desde a aplicacao; DROP COLUMN
-- perderia o retrato do que o cliente aprovou e a marca de brinde de cortesia,
-- e a regra do dono (30/12, mural 8350) proibe remover coluna com historico.
-- Desfazer aqui = tirar o comportamento novo, nao o dado.
--
-- Ordem: os gatilhos saem primeiro (senao as funcoes abaixo continuam sendo
-- chamadas por INSERT/UPDATE); depois so as funcoes que esta migration criou.
BEGIN;
SET LOCAL lock_timeout = '10s';

DROP TRIGGER IF EXISTS trg_quotes_item_sem_valor ON public.quotes;
DROP TRIGGER IF EXISTS trg_quotes_avisa_valor_pendente ON public.quotes;
DROP TRIGGER IF EXISTS trg_order_items_valor ON public.order_items;

DROP FUNCTION IF EXISTS public.orcamento_confirmar_itens(text, jsonb);
DROP FUNCTION IF EXISTS public.register_quote_client_approval(uuid, uuid);

DROP FUNCTION IF EXISTS private.tg_order_items_valor();
DROP FUNCTION IF EXISTS private.tg_quotes_avisa_valor_pendente();
DROP FUNCTION IF EXISTS private.tg_quotes_item_sem_valor();
DROP FUNCTION IF EXISTS private.itens_marcas_do_valor(jsonb, boolean);
DROP FUNCTION IF EXISTS private.orcamento_retrato(public.quotes);
DROP FUNCTION IF EXISTS private.orcamento_itens_a_confirmar(public.quotes);
DROP FUNCTION IF EXISTS private.item_a_confirmar(jsonb);

COMMIT;
