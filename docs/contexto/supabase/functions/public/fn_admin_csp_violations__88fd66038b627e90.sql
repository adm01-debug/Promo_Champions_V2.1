CREATE OR REPLACE FUNCTION public.fn_admin_csp_violations(_limit integer DEFAULT 100, _since timestamp with time zone DEFAULT (now() - '30 days'::interval))
 RETURNS TABLE(id uuid, page_url text, effective_directive text, blocked_uri text, source_file text, occurrences integer, first_seen_at timestamp with time zone, last_seen_at timestamp with time zone, sample text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT r.id,
         r.page_url,
         r.effective_directive,
         r.blocked_uri,
         r.source_file,
         r.occurrences,
         r.first_seen_at,
         r.last_seen_at,
         r.sample
  FROM public.csp_violation_reports r
  WHERE r.last_seen_at >= COALESCE(_since, now() - INTERVAL '30 days')
  ORDER BY r.occurrences DESC, r.last_seen_at DESC
  LIMIT GREATEST(COALESCE(_limit, 100), 1);
END;
$function$
