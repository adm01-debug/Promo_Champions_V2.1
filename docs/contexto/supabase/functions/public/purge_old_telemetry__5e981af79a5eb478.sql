CREATE OR REPLACE FUNCTION public.purge_old_telemetry(_retention_days integer DEFAULT 90)
 RETURNS TABLE(table_name text, rows_deleted bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  targets jsonb := '[
    {"t":"web_vitals_samples",       "c":"created_at"},
    {"t":"access_denied_logs",       "c":"created_at"},
    {"t":"page_analytics",           "c":"created_at"},
    {"t":"geo_access_logs",          "c":"created_at"},
    {"t":"rate_limit_logs",          "c":"created_at"},
    {"t":"integration_logs",         "c":"timestamp"},
    {"t":"login_attempts",           "c":"created_at"},
    {"t":"mfa_verification_attempts","c":"created_at"}
  ]'::jsonb;
  item jsonb;
  cutoff timestamptz := now() - make_interval(days => _retention_days);
  affected bigint;
BEGIN
  IF _retention_days < 1 THEN
    RAISE EXCEPTION 'retention_days must be >= 1';
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(targets) LOOP
    EXECUTE format(
      'DELETE FROM public.%I WHERE %I < $1',
      item->>'t', item->>'c'
    ) USING cutoff;
    GET DIAGNOSTICS affected = ROW_COUNT;
    table_name := item->>'t';
    rows_deleted := affected;
    RETURN NEXT;
  END LOOP;
END;
$function$
