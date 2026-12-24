-- RESGATE da PR #1210 (fechada sem merge) — Etapa 085/A-52.
--
-- ADAPTACAO MEDIDA NO BANCO OFICIAL em 2026-12-24: a versao original criava as
-- tres FKs validando o historico e falhava, porque `quote_conversion_audit`
-- tem 1024 de 1066 linhas apontando para um `quote_id` que nao existe mais
-- (as cotacoes foram apagadas e o log, que e auditoria, ficou). As FKs de
-- `sale_id` e `order_id` nao tem orfao nenhum.
--
-- As tres entram como NOT VALID — valem para INSERT/UPDATE a partir de agora,
-- sem varrer o historico. Assim a integridade e recuperada para o futuro sem
-- apagar nem "consertar" log de auditoria (o que seria perder prova). Limpar
-- os 1024 orfaos e decisao do dono e fica registrada em docs/estado.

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
  FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.quote_conversion_audit
  DROP CONSTRAINT IF EXISTS quote_conversion_audit_sale_id_fkey;

ALTER TABLE public.quote_conversion_audit
  ADD CONSTRAINT quote_conversion_audit_sale_id_fkey
  FOREIGN KEY (sale_id) REFERENCES public.sales(id) ON DELETE SET NULL NOT VALID;

ALTER TABLE public.quote_conversion_audit
  DROP CONSTRAINT IF EXISTS quote_conversion_audit_order_id_fkey;

ALTER TABLE public.quote_conversion_audit
  ADD CONSTRAINT quote_conversion_audit_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL NOT VALID;
