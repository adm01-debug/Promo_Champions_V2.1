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
$function$
