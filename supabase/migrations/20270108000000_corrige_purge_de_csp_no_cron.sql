-- O cron csp-reports-purge-diario falha todos os dias as 04:20 desde que nasceu:
--   ERROR: access denied  (fn_csp_reports_purge, linha 7)
--
-- A guarda da 20261220001800_relatorios_de_csp.sql decide por auth.role(), mas
-- o pg_cron executa como postgres sem JWT: auth.role() devolve NULL, o
-- COALESCE cai em 'anon' e a funcao sai com 42501 antes de apagar nada.
-- Nenhum outro purge diario (fn_cleanup_stale_logs, purge_old_telemetry,
-- purge_telemetry_retention) tem guarda, e todos rodam ha dias sem falha.
--
-- A autorizacao ja e feita no GRANT (so service_role executa); a guarda
-- interna so precisava reconhecer o dono da tabela, que e quem o cron usa.
-- Relatorios de CSP nunca eram descartados e a tabela crescia sem limite.

CREATE OR REPLACE FUNCTION public.fn_csp_reports_purge(_dias integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _removidas INTEGER;
BEGIN
  -- Cron (postgres/superusuario) e service_role passam; qualquer outro role
  -- continua barrado aqui alem do GRANT.
  IF current_user NOT IN ('postgres', 'supabase_admin', 'service_role')
     AND COALESCE(auth.role(), 'anon') <> 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.csp_violation_reports
  WHERE last_seen_at < now() - make_interval(days => GREATEST(COALESCE(_dias, 90), 1));

  GET DIAGNOSTICS _removidas = ROW_COUNT;
  RETURN _removidas;
END;
$function$;