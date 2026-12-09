-- Leitura de admin para as tabelas de saude operacional (tela /admin/saude-operacional).
--
-- CAUSA (lida nos catalogos, nao suposta)
-- A tela nova precisa ler cinco tabelas que o navegador hoje nao alcanca:
--   * cron_job_last_run, cron_job_last_run_cursor, webhook_dispatch_rate:
--     RLS ligada, ZERO policies e grant so para service_role. Sao estado
--     interno do monitor de cron e do rate limit de webhooks; para o admin so
--     falta enxergar.
--   * plan_rollback_ddl: unica policy e "Internal admin only - service_role
--     bypasses RLS", com `roles = service_role` e USING true. NAO e furo: o
--     "ALL true" que aparece na listagem de policies e so dessa role. Grant so
--     para service_role. A tela mostra o DDL de rollback em somente leitura.
--   * internal_edge_job_allowlist: 20261209015000 criou as duas policies para
--     `authenticated` (is_admin_or_manager) mas deu REVOKE ALL + GRANT so a
--     service_role. Sem GRANT a policy nunca e avaliada: todo SELECT/INSERT do
--     navegador falha com "permission denied for table".
--
-- CONSERTO
-- (1) GRANT SELECT a authenticated nas quatro tabelas internas + policy de
--     SELECT restrita a has_role(auth.uid(), 'admin'). Sem INSERT/UPDATE/DELETE:
--     quem escreve nelas continua sendo o service_role.
-- (2) GRANT SELECT/INSERT/UPDATE/DELETE a authenticated em
--     internal_edge_job_allowlist. Quem decide e a RLS que ja existe
--     (is_admin_or_manager); nenhuma policy nova nessa tabela.
--
-- O QUE NAO MUDA: nenhuma coluna, nenhum dado, nenhuma funcao; anon continua
-- sem acesso. Nenhuma tabela nova, entao nao ha updated_at a criar.
-- webhook_events fica de fora de proposito: o catalogo a documenta como
-- deny-all intencional (authz 2026-10-01) e o payload dela pode ter dado
-- pessoal.
--
-- Idempotente: GRANT repetido e inofensivo; policies com DROP IF EXISTS.

GRANT SELECT ON public.cron_job_last_run TO authenticated;
GRANT SELECT ON public.cron_job_last_run_cursor TO authenticated;
GRANT SELECT ON public.webhook_dispatch_rate TO authenticated;
GRANT SELECT ON public.plan_rollback_ddl TO authenticated;

DROP POLICY IF EXISTS cron_job_last_run_admin_select ON public.cron_job_last_run;
CREATE POLICY cron_job_last_run_admin_select ON public.cron_job_last_run
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS cron_job_last_run_cursor_admin_select ON public.cron_job_last_run_cursor;
CREATE POLICY cron_job_last_run_cursor_admin_select ON public.cron_job_last_run_cursor
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS webhook_dispatch_rate_admin_select ON public.webhook_dispatch_rate;
CREATE POLICY webhook_dispatch_rate_admin_select ON public.webhook_dispatch_rate
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS plan_rollback_ddl_admin_select ON public.plan_rollback_ddl;
CREATE POLICY plan_rollback_ddl_admin_select ON public.plan_rollback_ddl
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.internal_edge_job_allowlist TO authenticated;
