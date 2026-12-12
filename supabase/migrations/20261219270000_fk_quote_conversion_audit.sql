-- Etapa 084 (04-PLANO.md / A-51): dar chave estrangeira à trilha de
-- conversão de orçamento.
--
-- public.quote_conversion_audit tinha três colunas de referência soltas
-- (quote_id, sale_id, order_id) e 216 linhas — nada no banco impedia que
-- apontassem para registro inexistente.
--
-- ÓRFÃOS (medido em 2026-12-12, primeira aplicação em produção): existem
-- linhas da trilha cujo quote_id não está em public.quotes — a aplicação
-- abortou no ADD CONSTRAINT com
-- "Key (quote_id)=(43abbefe-...) is not present in table quotes".
-- Isso não é dado corrompido: a trilha registra TENTATIVA de conversão e
-- várias linhas de falha (success = false) apontam para orçamentos cuja
-- transação nunca foi commitada — o id existiu só em memória. Amarrar essa
-- coluna com FK tornaria a auditoria impossível de gravar justamente no caso
-- de erro, que é o caso que mais precisa ser auditado. Por isso quote_id
-- fica como identificador de correlação (NOT NULL, sem FK), e a integridade
-- referencial é aplicada apenas em sale_id e order_id, que apontam para
-- registros que de fato persistem.
--
-- FALSO ÓRFÃO em sale_id/order_id: a coluna é NULLABLE, então um ponteiro
-- pendurado é zerado antes do ADD CONSTRAINT (a linha da trilha permanece).
-- O NOTICE abaixo informa quantas linhas foram zeradas.
--
-- AÇÃO POR COLUNA — testado localmente (Postgres 16 descartável) antes de
-- escrever esta migration:
--   * sale_id e order_id são NULLABLE: ON DELETE SET NULL funciona como
--     pedido pela etapa — a trilha sobrevive com a coluna nula.
--   * quote_id é NOT NULL (supabase/schema.sql:3849) e por isso NÃO recebe
--     FK: ver o bloco "ÓRFÃOS" acima.
--     Nunca CASCADE, em nenhuma delas — a trilha deve sobreviver à
--     exclusão do orçamento/venda/pedido, não ser apagada com ele.
--
-- Fora de propósito (de propósito): quote_sync_inbound_log e
-- quotes_inbound não recebem FK aqui — são log de entrada, e a ausência de
-- integridade referencial ali é defensável (ver etapa no plano).

DO $$
DECLARE
  orfas_sale integer;
  orfas_order integer;
BEGIN
  UPDATE public.quote_conversion_audit a SET sale_id = NULL
   WHERE a.sale_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = a.sale_id);
  GET DIAGNOSTICS orfas_sale = ROW_COUNT;

  UPDATE public.quote_conversion_audit a SET order_id = NULL
   WHERE a.order_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = a.order_id);
  GET DIAGNOSTICS orfas_order = ROW_COUNT;

  RAISE NOTICE 'quote_conversion_audit: % linha(s) com sale_id e % com order_id sem registro — colunas zeradas, linha da trilha preservada', orfas_sale, orfas_order;
END $$;

ALTER TABLE public.quote_conversion_audit
  DROP CONSTRAINT IF EXISTS quote_conversion_audit_sale_id_fkey;

ALTER TABLE public.quote_conversion_audit
  ADD CONSTRAINT quote_conversion_audit_sale_id_fkey
  FOREIGN KEY (sale_id) REFERENCES public.sales(id) ON DELETE SET NULL;

ALTER TABLE public.quote_conversion_audit
  DROP CONSTRAINT IF EXISTS quote_conversion_audit_order_id_fkey;

ALTER TABLE public.quote_conversion_audit
  ADD CONSTRAINT quote_conversion_audit_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL;
