-- Reconciliacao retroativa (ledger sem SQL) — lote 196 de revoke anon
--
-- Mesmo contexto dos lotes anteriores (ver cabecalho de
-- 20261220000900_revoke_anon_lote_191.sql). Versao registrada no ledger com
-- 'statements' NULL; agrupamento tabela-a-lote inventado por esta
-- reconciliacao, seguro por GRANT/REVOKE serem idempotentes.
--
-- Objeto deste lote — confirmado em 2026-12-13 com anon ainda tendo
-- INSERT/UPDATE/DELETE/TRIGGER/REFERENCES (role_table_grants), sem policy de
-- anon em pg_policies e sem INSTEAD OF trigger (so SELECT e uso real):
--   - public.revenue_forecast_view (VIEW)

REVOKE INSERT, UPDATE, DELETE, TRIGGER, REFERENCES
  ON TABLE public.revenue_forecast_view
  FROM anon;
