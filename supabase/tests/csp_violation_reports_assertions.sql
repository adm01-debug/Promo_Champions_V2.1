-- Etapa 35: garante que a coleta dos relatorios de CSP continua fechada para
-- anon/authenticated e que a ingestao so roda como service_role.
--
-- pre-migration: SELECT CASE WHEN to_regclass('public.csp_violation_reports') IS NULL THEN 0 ELSE 1 END
--
-- Somente leitura.

DO $t$
DECLARE
  _linhas integer;
  _recusou boolean := false;
BEGIN
  IF to_regclass('public.csp_violation_reports') IS NULL THEN
    RAISE EXCEPTION 'tabela_de_relatorios_de_csp_desapareceu';
  END IF;

  -- anon e authenticated nao leem nem escrevem direto: a coleta e a leitura
  -- passam por RPC (fn_csp_report_ingest / fn_admin_csp_violations).
  IF has_table_privilege('anon', 'public.csp_violation_reports', 'SELECT')
     OR has_table_privilege('anon', 'public.csp_violation_reports', 'INSERT')
     OR has_table_privilege('anon', 'public.csp_violation_reports', 'UPDATE')
     OR has_table_privilege('anon', 'public.csp_violation_reports', 'DELETE') THEN
    RAISE EXCEPTION 'grant_anonimo_voltou_nas_csp_violation_reports';
  END IF;

  IF has_table_privilege('authenticated', 'public.csp_violation_reports', 'INSERT')
     OR has_table_privilege('authenticated', 'public.csp_violation_reports', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.csp_violation_reports', 'DELETE') THEN
    RAISE EXCEPTION 'authenticated_consegue_escrever_relatorio_de_csp';
  END IF;

  IF has_function_privilege('anon', 'public.fn_csp_report_ingest(jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon_pode_chamar_fa_csp_report_ingest';
  END IF;

  IF has_function_privilege('authenticated', 'public.fn_csp_report_ingest(jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated_pode_chamar_fa_csp_report_ingest';
  END IF;

  IF NOT has_function_privilege('service_role', 'public.fn_csp_report_ingest(jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'edge_function_perdeu_execute_em_fa_csp_report_ingest';
  END IF;

  IF NOT has_function_privilege('authenticated', 'public.fn_admin_csp_violations(integer, timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'painel_admin_perdeu_execute_em_fa_admin_csp_violations';
  END IF;

  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.csp_violation_reports'::regclass) THEN
    RAISE EXCEPTION 'rls_desligada_em_csp_violation_reports';
  END IF;

  SELECT count(*) INTO _linhas FROM pg_policies
   WHERE schemaname = 'public' AND tablename = 'csp_violation_reports' AND cmd = 'SELECT';
  IF _linhas = 0 THEN
    RAISE EXCEPTION 'sem_policy_de_select_em_csp_violation_reports';
  END IF;

  -- A ingestao recusa quem nao e service_role (provado aqui no proprio banco).
  BEGIN
    PERFORM public.fn_csp_report_ingest('{"fingerprint":"x|y","page_url":"https://app/x"}'::jsonb);
  EXCEPTION WHEN insufficient_privilege THEN
    _recusou := true;
  END;
  IF NOT _recusou THEN
    RAISE EXCEPTION 'fa_csp_report_ingest_aceitou_chamador_sem_service_role';
  END IF;
END;
$t$;
