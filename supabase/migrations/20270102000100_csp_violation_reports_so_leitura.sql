-- Regressao apontada pela suite csp_violation_reports_assertions:
-- 20261220001800_relatorios_de_csp deu SELECT, INSERT, UPDATE e DELETE em
-- csp_violation_reports para `authenticated`. O modelo da tabela e outro: a
-- coleta entra por fn_csp_report_ingest (service_role) e a leitura por
-- fn_admin_csp_violations; a policy de SELECT ja limita a admin.
--
-- O grant de escrita nao acrescentava funcionalidade (RLS nao tem policy de
-- INSERT/UPDATE/DELETE, entao todo write de usuario falhava) e ampliava a
-- superficie: qualquer authenticated chegava ao table privilege.
REVOKE INSERT, UPDATE, DELETE ON public.csp_violation_reports FROM authenticated;
GRANT SELECT ON public.csp_violation_reports TO authenticated;