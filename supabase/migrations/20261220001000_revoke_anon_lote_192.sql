-- Reconciliacao retroativa (ledger sem SQL) — lote 192 de revoke anon
--
-- Mesmo contexto do lote 191 (ver cabecalho de
-- 20261220000900_revoke_anon_lote_191.sql): versao registrada no ledger com
-- 'statements' NULL, SQL original irrecuperavel, agrupamento tabela-a-lote
-- inventado por esta reconciliacao (seguro por GRANT/REVOKE serem
-- idempotentes). Correcao de fundo: F3911 — default ACL de supabase_admin
-- dava CRUD a anon em objetos preexistentes de public.
--
-- Objetos deste lote — confirmados em 2026-12-13 via introspeccao ao vivo:
--
--   - public.designs_inbound (BASE TABLE, RLS habilitada). pg_policies so
--     tem "Admins e managers podem ler designs_inbound" (SELECT, role
--     authenticated); NAO ha nenhuma policy para anon. Com RLS ligada e sem
--     policy para anon, qualquer grant de anon neste objeto e inerte — anon
--     nunca enxerga nem altera uma linha. Revogamos TODOS os privilegios de
--     anon aqui (inclusive SELECT), diferente dos demais lotes.
--
--   - public.error_logs (BASE TABLE, RLS habilitada). pg_policies mostra
--     policy "anon can insert error logs" (INSERT, role anon) — uso real
--     (telemetria de erro do client sem sessao). Mantemos esse INSERT.
--     As demais (SELECT, UPDATE, DELETE, TRIGGER, REFERENCES) nao tem policy
--     de anon correspondente — SELECT de anon so existe por causa do default
--     ACL (F3911) e nunca retorna linha (RLS bloqueia); revogamos essas.

REVOKE SELECT, INSERT, UPDATE, DELETE, TRIGGER, REFERENCES
  ON TABLE public.designs_inbound
  FROM anon;

REVOKE SELECT, UPDATE, DELETE, TRIGGER, REFERENCES
  ON TABLE public.error_logs
  FROM anon;
