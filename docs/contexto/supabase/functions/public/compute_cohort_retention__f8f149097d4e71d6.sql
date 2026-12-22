CREATE OR REPLACE FUNCTION public.compute_cohort_retention(_cohort_id uuid, _periods integer DEFAULT 12)
 RETURNS TABLE(cohort_period text, period_offset integer, customers integer, retention_pct numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- A função private já restringe ao dono da análise (owner_id) ou admin/manager.
  RETURN QUERY
    SELECT r.cohort_period, r.period_offset, r.customers, r.retention_pct
    FROM private.compute_cohort_retention(_cohort_id, _periods) r;
END;
$function$
