-- Reconciliação retroativa de migration já aplicada em produção.
--
-- Ledger: supabase_migrations.schema_migrations tem a versão
-- 20261219710000 ("escala_numeric_da_cadeia_de_dinheiro") registrada, mas a
-- coluna `statements` está NULL para essa versão — não há DDL textual
-- original para recuperar. Este arquivo documenta, via introspecção direta
-- do catálogo ao vivo (information_schema.columns), o estado atual da escala
-- numeric nas colunas monetárias da cadeia sales -> commissions ->
-- commission_bonuses -> commission_bonus_awards, confirmado em 2026-12-13:
--
--   sales.amount                              numeric(12,2)
--   commissions.base_amount                   numeric(12,2)
--   commissions.commission_amount             numeric(12,2)
--   commissions.sdr_commission_amount         numeric(12,2)
--   commission_bonuses.bonus_amount           numeric(14,2)
--   commission_bonus_awards.base_amount       numeric(14,2)
--   commission_bonus_awards.computed_amount   numeric(14,2)
--
-- A escala (14,2) nas duas últimas tabelas — maior que a (12,2) de
-- sales/commissions — é consistente com elas agregando valores de várias
-- comissões/vendas (bônus somado por período), por isso comportam números
-- maiores. Os ALTER COLUMN ... TYPE abaixo fixam esse estado já vigente: são
-- idempotentes (reafirmar o mesmo tipo não falha e não altera dado).
-- Reaplicar em base nova/local chega ao mesmo resultado.

ALTER TABLE public.sales
  ALTER COLUMN amount TYPE numeric(12,2);

ALTER TABLE public.commissions
  ALTER COLUMN base_amount TYPE numeric(12,2),
  ALTER COLUMN commission_amount TYPE numeric(12,2),
  ALTER COLUMN sdr_commission_amount TYPE numeric(12,2);

ALTER TABLE public.commission_bonuses
  ALTER COLUMN bonus_amount TYPE numeric(14,2);

ALTER TABLE public.commission_bonus_awards
  ALTER COLUMN base_amount TYPE numeric(14,2),
  ALTER COLUMN computed_amount TYPE numeric(14,2);
