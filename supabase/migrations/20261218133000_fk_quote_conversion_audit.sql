-- Etapa 084 (04-PLANO.md / A-51): dar chave estrangeira à trilha de
-- conversão de orçamento.
--
-- public.quote_conversion_audit tinha três colunas de referência soltas
-- (quote_id, sale_id, order_id) e 216 linhas — nada no banco impedia que
-- apontassem para registro inexistente.
--
-- ÓRFÃOS: sem acesso ao Postgres de produção nesta sessão (ver nota na PR),
-- a ausência de órfãos não pôde ser confirmada contra os dados reais. Isso
-- é aceitável aqui porque o próprio ADD CONSTRAINT falha, de forma
-- informativa, se existir um órfão (nenhum dado é alterado silenciosamente).
--
-- AÇÃO POR COLUNA — testado localmente (Postgres 16 descartável) antes de
-- escrever esta migration:
--   * sale_id e order_id são NULLABLE: ON DELETE SET NULL funciona como
--     pedido pela etapa — a trilha sobrevive com a coluna nula.
--   * quote_id é NOT NULL (supabase/schema.sql:3849). Testado: com
--     ON DELETE SET NULL, um DELETE real em quotes referenciada falha com
--     "null value in column quote_id ... violates not-null constraint" —
--     tecnicamente bloqueia o delete (quotes usa exclusão lógica, então
--     isso não deve disparar na prática), mas o erro não descreve a causa
--     real. Por isso, para esta coluna específica, uso ON DELETE RESTRICT —
--     mesmo padrão já adotado no repo para essa exata situação (coluna
--     NOT NULL que receberia SET NULL): ver
--     supabase/migrations/20261001190500_fk_on_delete_actions.sql:6-9.
--     RESTRICT também bloqueia o delete, mas com o erro correto de FK.
--     Nunca CASCADE, em nenhuma das três — a trilha deve sobreviver à
--     exclusão do orçamento/venda/pedido, não ser apagada com ele.
--
-- Fora de propósito (de propósito): quote_sync_inbound_log e
-- quotes_inbound não recebem FK aqui — são log de entrada, e a ausência de
-- integridade referencial ali é defensável (ver etapa no plano).

ALTER TABLE public.quote_conversion_audit
  DROP CONSTRAINT IF EXISTS quote_conversion_audit_quote_id_fkey;

ALTER TABLE public.quote_conversion_audit
  ADD CONSTRAINT quote_conversion_audit_quote_id_fkey
  FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE RESTRICT;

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
