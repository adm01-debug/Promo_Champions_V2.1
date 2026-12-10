-- Etapa 025 do plano de QA (docs/qa/04-PLANO.md): revoga o DML do papel anon
-- no núcleo de negócio (venda, cliente, dinheiro). Hoje essas 8 tabelas têm
-- GRANT SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER, MAINTAIN para
-- anon (default privilege do Supabase no schema public; REVOKE ... FROM
-- PUBLIC não desfaz, porque PUBLIC != anon). Só a RLS separa a internet do
-- dado hoje -- esta migration fecha a segunda camada.
--
-- Conferido em supabase/schema.sql antes de escrever (commit 07354a7f6, origin/main):
--   GRANT ... TO anon ligado em sales:33349, clients:32487,
--   client_portfolio:32479, commissions:32539,
--   commission_bonus_awards:32527, salespeople:33373, sales_goals:33361 e
--   user_roles:33635 -- todas com RLS já ligada (ALTER TABLE ... ENABLE ROW
--   LEVEL SECURITY, linhas 26082-26374 do mesmo arquivo).
--
-- Mantém os grants de authenticated (AGENTS.md e a migration de referência
-- 20261117060000_revoke_grants_tabelas_webhook.sql explicam por quê: sem o
-- grant, as policies "FOR ... TO authenticated" não têm nada para filtrar --
-- grant e policy são filtros em série, não alternativas). Não toca
-- service_role. Não inclui error_logs (tem INSERT anônimo intencional e
-- escopado, supabase/schema.sql:28374).
--
-- Verificação local (não contra produção -- ver corpo da PR): aplicada via
-- psql num Postgres descartável com as 8 tabelas + RLS replicadas do
-- schema.sql, dentro de BEGIN/ROLLBACK, confirmando has_table_privilege
-- ('anon', '<tabela>', 'SELECT') = false e ('authenticated', ..., 'SELECT')
-- = true depois do REVOKE.

REVOKE ALL ON TABLE public.sales FROM anon;
REVOKE ALL ON TABLE public.clients FROM anon;
REVOKE ALL ON TABLE public.client_portfolio FROM anon;
REVOKE ALL ON TABLE public.commissions FROM anon;
REVOKE ALL ON TABLE public.commission_bonus_awards FROM anon;
REVOKE ALL ON TABLE public.salespeople FROM anon;
REVOKE ALL ON TABLE public.sales_goals FROM anon;
REVOKE ALL ON TABLE public.user_roles FROM anon;
