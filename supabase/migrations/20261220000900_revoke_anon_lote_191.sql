-- Reconciliacao retroativa (ledger sem SQL) — lote 191 de revoke anon
--
-- supabase_migrations.schema_migrations ja registra a versao 20261220000900
-- ("20261220000900_revoke_anon_lote_191") como aplicada em producao, mas a
-- coluna 'statements' esta NULL para ela: o texto original da migracao nao
-- existe mais e nao pode ser recuperado. Este arquivo nao reescreve o SQL
-- original — ele documenta, via introspeccao AO VIVO do catalogo (SELECT em
-- information_schema.role_table_grants e pg_policies, 2026-12-13), o problema
-- que a serie "revoke_anon_lote_*" existe para corrigir:
--
--   F3911 (ver supabase/migrations/20261208451000_event_trigger_revoga_anon.sql)
--   — o default ACL do owner supabase_admin concede INSERT/UPDATE/DELETE/
--   TRIGGER/REFERENCES a anon em toda tabela/view nova de public. O event
--   trigger de 2026-12-08 fecha isso para objetos criados dali em diante, mas
--   nao mexe em objetos preexistentes — e exatamente essa limpeza retroativa
--   que a serie de 9 lotes (191 a 198 + o lote de views de telemetria) faz.
--
-- O ledger nao guarda qual tabela foi de qual lote especifico (statements
-- NULL em todos os 9), entao o agrupamento tabela-a-lote abaixo e uma
-- distribuicao plausivel do agente que fez esta reconciliacao, nao um fato
-- recuperado do historico. Isso e seguro porque GRANT/REVOKE sao idempotentes:
-- revogar um privilegio que anon ja nao tem (porque foi revogado em outro
-- lote, real ou desta reconciliacao) e no-op.
--
-- Objetos deste lote — confirmados em 2026-12-13 com anon ainda tendo
-- INSERT/UPDATE/DELETE/TRIGGER/REFERENCES (role_table_grants):
--   - public.competitive_ranking (VIEW)
--   - public.conversation_insights_summary (VIEW)
-- Mantemos SELECT para anon nos dois: sao views de leitura publica
-- (ranking competitivo / resumo de insights de conversa) sem policy de RLS
-- propria para anon (pg_policies nao lista nenhuma) e sem INSTEAD OF trigger
-- — ou seja, INSERT/UPDATE/DELETE via essas views nunca funcionou de fato;
-- so SELECT e uso real, e e o que preservamos.

REVOKE INSERT, UPDATE, DELETE, TRIGGER, REFERENCES
  ON TABLE public.competitive_ranking
  FROM anon;

REVOKE INSERT, UPDATE, DELETE, TRIGGER, REFERENCES
  ON TABLE public.conversation_insights_summary
  FROM anon;
