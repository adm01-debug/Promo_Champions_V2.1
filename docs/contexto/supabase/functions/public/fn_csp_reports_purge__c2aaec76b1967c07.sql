CREATE OR REPLACE FUNCTION public.fn_csp_reports_purge(_dias integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _removidas INTEGER;
BEGIN
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.csp_violation_reports
  WHERE last_seen_at < now() - make_interval(days => GREATEST(COALESCE(_dias, 90), 1));

  GET DIAGNOSTICS _removidas = ROW_COUNT;
  RETURN _removidas;
END;
$function$
