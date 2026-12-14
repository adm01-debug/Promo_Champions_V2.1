-- Reconciliação retroativa: esta mudança já está em produção desde
-- 2026-12-20 (ledger supabase_migrations.schema_migrations, versão
-- 20261220002200, nome "portfolio_settings_lista_de_permitidos"). Não foi
-- possível recuperar o DDL textual original porque a coluna `statements`
-- do ledger está NULL para essa versão. Este arquivo documenta o estado
-- ATUAL do catálogo, obtido por introspecção ao vivo em 2026-12-13
-- (information_schema.columns, pg_policies), não uma cópia do SQL que
-- rodou originalmente.
--
-- O que a introspecção confirmou em produção:
--
-- public.portfolio_settings NÃO tem coluna array/jsonb de allowlist — tem
-- uma coluna `is_public boolean NOT NULL DEFAULT false`, e a policy de
-- SELECT para authenticated não-admin é `USING (is_public = true)`
-- ("Authenticated users can read public portfolio settings"). Isso
-- substituiu a policy anterior de
-- supabase/migrations/20260718000002_fix_portfolio_settings_rls_credential_leak.sql
-- ("Authenticated users can read non-sensitive portfolio settings"), que
-- usava blacklist por nome de chave (`setting_key NOT ILIKE '%token%'` etc.)
-- — um default-allow que vaza qualquer chave sensível nova cujo nome não
-- bata com os padrões. A versão atual é um default-deny: cada linha só
-- fica visível para authenticated comum se for marcada explicitamente
-- `is_public = true` (lista de permitidos), daí o nome da migration.
-- As policies de admin ("Admins can manage portfolio_settings" e "Admins
-- can read all portfolio settings including credentials") não mudaram e
-- continuam vindo das migrations anteriores — não são tocadas aqui.
--
-- Pré-requisito (já existe via outra migration do repo): tabela
-- public.portfolio_settings (20251214172514_*.sql) e a policy ILIKE de
-- 20260718000002_fix_portfolio_settings_rls_credential_leak.sql.

ALTER TABLE public.portfolio_settings
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;

-- Substitui a policy anterior baseada em blacklist de nome de chave por uma
-- allowlist explícita via coluna is_public.
DROP POLICY IF EXISTS "Authenticated users can read non-sensitive portfolio settings" ON public.portfolio_settings;
DROP POLICY IF EXISTS "Authenticated users can read public portfolio settings" ON public.portfolio_settings;

CREATE POLICY "Authenticated users can read public portfolio settings"
  ON public.portfolio_settings
  FOR SELECT
  TO authenticated
  USING (is_public = true);
