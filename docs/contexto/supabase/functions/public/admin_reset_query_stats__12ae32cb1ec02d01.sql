CREATE OR REPLACE FUNCTION public.admin_reset_query_stats()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_erro text;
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
    v_erro := SQLERRM;
    INSERT INTO public.maintenance_log(job_name, status, completed_at, error_message, metadata)
    VALUES ('pg_stat_statements_reset', 'failed', now(), v_erro,
            jsonb_build_object('reset_by', auth.uid()));
  END;

  -- Fora do bloco: o chamador precisa saber que o reset nao aconteceu.
  IF v_erro IS NOT NULL THEN
    RAISE EXCEPTION 'falha ao reiniciar as estatisticas de queries: %', v_erro;
  END IF;
END;
$function$
