-- Etapa 019 (docs/qa/04-PLANO.md, achado A-43) — fecha a leitura irrestrita
-- de entity_versions.
--
-- CAUSA
-- supabase/schema.sql:28356 (policy "Authenticated users can view versions",
-- criada em 20260831130000_harden_public_access_and_privileged_rpcs.sql:74-77)
-- da SELECT USING (true) a qualquer usuario autenticado. A coluna
-- entity_versions.data jsonb guarda o instantaneo inteiro do registro
-- versionado (sales, clients, etc.), entao qualquer vendedor logado le o
-- historico de vendas e clientes que a RLS das tabelas originais nao deixaria
-- ele ver.
--
-- CONSERTO
-- Restringe o SELECT a admin/gestor (public.is_admin_or_manager(auth.uid())),
-- caminho recomendado pela etapa: tabela generica de versionamento, join por
-- entity_type dentro da policy seria lento e fragil. A unica tela que le a
-- tabela hoje e /admin/saude-operacional (src/hooks/admin/useSaudeOperacional.ts:315,
-- src/components/admin/saude-operacional/VersoesTab.tsx), ja protegida por
-- <Admin> (role 'admin') em src/routes/AppRoutes.tsx:1045-1050 — nenhuma tela
-- de vendedor depende da leitura ampla. Policy de INSERT inalterada.
--
-- NAO MUDA: grant (a tabela nao tem grant para anon, confirmado no achado;
-- risco era so de usuario autenticado comum). Nenhuma coluna, nenhum dado.
--
-- VERIFICACAO (local, nao em producao — ver corpo da PR): Postgres 16
-- descartavel com o pedaco relevante de supabase/schema.sql replicado
-- (public.user_roles, public.is_admin_or_manager, public.entity_versions tal
-- como estao hoje) mais esta migration, dentro de BEGIN/ROLLBACK:
--   vendedor comum  -> SELECT count(*) FROM entity_versions => 0
--   gestor / admin  -> SELECT count(*) FROM entity_versions => contagem real
-- A aplicacao real depende do merge + auto-apply-migrations.yml.
--
-- Idempotente: DROP POLICY IF EXISTS + CREATE POLICY.

DROP POLICY IF EXISTS "Authenticated users can view versions" ON public.entity_versions;

CREATE POLICY "Admin ou gestor podem ver versoes de entidade" ON public.entity_versions
  FOR SELECT TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));
