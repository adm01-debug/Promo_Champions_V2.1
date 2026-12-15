CREATE OR REPLACE FUNCTION public.fn_admin_mark_error_logs_alerted(_error_log_ids uuid[], _notified_admin_count integer DEFAULT 0)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _marked INTEGER;
BEGIN
  -- `has_role` (versão de 20261005160000) exige `_user_id = auth.uid()`, e
  -- `auth.uid()` é NULL quando quem chama é service_role (edge function). Sem a
  -- primeira condição a RPC passa a negar acesso ao próprio cron no instante em
  -- que aquela migration for aplicada — por isso a guarda explícita aqui.
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied';
  END IF;
  IF _error_log_ids IS NULL OR array_length(_error_log_ids, 1) IS NULL THEN
    RETURN 0;
  END IF;

  INSERT INTO public.error_log_alerts (error_log_id, severity, category, component, notified_admin_count)
  SELECT e.id, e.severity, e.category, e.component, GREATEST(COALESCE(_notified_admin_count, 0), 0)
  FROM public.error_logs e
  WHERE e.id = ANY(_error_log_ids)
  ON CONFLICT (error_log_id) DO NOTHING;

  GET DIAGNOSTICS _marked = ROW_COUNT;
  RETURN _marked;
END;
$function$
