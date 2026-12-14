-- Reconciliacao retroativa (ledger sem SQL) — lote 193 de revoke anon
--
-- Mesmo contexto dos lotes 191/192 (ver cabecalho de
-- 20261220000900_revoke_anon_lote_191.sql). Versao registrada no ledger com
-- 'statements' NULL; agrupamento tabela-a-lote inventado por esta
-- reconciliacao, seguro por GRANT/REVOKE serem idempotentes.
--
-- Objetos deste lote — confirmados em 2026-12-13 com anon ainda tendo
-- INSERT/UPDATE/DELETE/TRIGGER/REFERENCES (role_table_grants), sem nenhuma
-- policy de anon em pg_policies e sem INSTEAD OF trigger (so SELECT e uso
-- real nessas views):
--   - public.engagement_score_leaderboard (VIEW)
--   - public.follow_up_audit_view (VIEW)

REVOKE INSERT, UPDATE, DELETE, TRIGGER, REFERENCES
  ON TABLE public.engagement_score_leaderboard
  FROM anon;

REVOKE INSERT, UPDATE, DELETE, TRIGGER, REFERENCES
  ON TABLE public.follow_up_audit_view
  FROM anon;
