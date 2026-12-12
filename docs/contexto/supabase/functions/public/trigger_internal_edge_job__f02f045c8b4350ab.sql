CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
BEGIN
  IF p_function_name IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.internal_edge_job_allowlist AS a
    WHERE a.function_name = p_function_name
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed'
      USING HINT = format('Inclua %L em public.internal_edge_job_allowlist.', p_function_name);
  END IF;

  RETURN public.post_internal_edge_job(p_function_name, 1, 3);
END;
$function$
