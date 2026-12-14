-- Reconcilia??o retroativa de migration j? aplicada em produ??o.
--
-- Ledger: supabase_migrations.schema_migrations tem a vers?o
-- 20261219710000 ("escala_numeric_da_cadeia_de_dinheiro") registrada, mas a
-- coluna `statements` est? NULL para essa vers?o ? n?o h? DDL textual
-- original para recuperar. Este arquivo documenta, via introspec??o direta
-- do cat?logo ao vivo (information_schema.columns), o estado atual da escala
-- numeric nas colunas monet?rias da cadeia sales -> commissions ->
-- commission_bonuses -> commission_bonus_awards:
--
--   sales.amount                              numeric(12,2)
--   commissions.base_amount                   numeric(12,2)
--   commissions.commission_amount             numeric(12,2)
--   commissions.sdr_commission_amount         numeric(12,2)
--   commission_bonuses.bonus_amount           numeric(14,2)
--   commission_bonus_awards.base_amount       numeric(14,2)
--   commission_bonus_awards.computed_amount   numeric(14,2)
--
-- A escala (14,2) nas duas ?ltimas tabelas ? maior que a (12,2) de
-- sales/commissions ? ? consistente com elas agregando valores de v?rias
-- comiss?es/vendas (b?nus somado por per?odo), por isso comportam n?meros
-- maiores.
--
-- ALTER COLUMN ... TYPE em coluna que j? tem o tipo alvo n?o ? inofensivo:
-- `sales.amount` ? usada por uma generated column (`margin_amount`), e o
-- Postgres recusa o ALTER mesmo quando o tipo n?o muda. Por isso cada ALTER
-- s? roda quando a precis?o/escala medida diverge do alvo ? reaplicar em base
-- onde o estado j? vigente n?o falha.

DO $mig$
DECLARE
  alvo record;
BEGIN
  FOR alvo IN
    SELECT * FROM (VALUES
      ('sales', 'amount', 12),
      ('commissions', 'base_amount', 12),
      ('commissions', 'commission_amount', 12),
      ('commissions', 'sdr_commission_amount', 12),
      ('commission_bonuses', 'bonus_amount', 14),
      ('commission_bonus_awards', 'base_amount', 14),
      ('commission_bonus_awards', 'computed_amount', 14)
    ) AS t(tabela, coluna, precisao)
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns c
       WHERE c.table_schema = 'public'
         AND c.table_name = alvo.tabela
         AND c.column_name = alvo.coluna
         AND (c.data_type <> 'numeric'
              OR c.numeric_precision IS DISTINCT FROM alvo.precisao
              OR c.numeric_scale IS DISTINCT FROM 2)
    ) THEN
      EXECUTE format('ALTER TABLE public.%I ALTER COLUMN %I TYPE numeric(%s,2)',
                     alvo.tabela, alvo.coluna, alvo.precisao);
    END IF;
  END LOOP;
END
$mig$;
