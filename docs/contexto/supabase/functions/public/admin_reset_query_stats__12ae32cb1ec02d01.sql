CREATE OR REPLACE FUNCTION public.admin_reset_query_stats()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  BEGIN
    PERFORM extensions.pg_stat_statements_reset();
    INSERT INTO public.maintenance_log(job_name, status, completed_at, metadata)
    VALUES ('pg_stat_statements_reset', 'completed', now(),
            jsonb_build_object('reset_by', auth.uid()));
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.maintenance_log(job_name, status, completed_at, error_message, metadata)
    VALUES ('pg_stat_statements_reset', 'failed', now(), SQLERRM,
            jsonb_build_object('reset_by', auth.uid()));
  END;
END;
$function$
