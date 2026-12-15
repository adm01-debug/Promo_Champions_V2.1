CREATE OR REPLACE FUNCTION public.fn_admin_get_new_error_logs(_since_minutes integer DEFAULT 60)
 RETURNS TABLE(id uuid, message text, severity text, category text, component text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- `has_role` (versão de 20261005160000) exige `_user_id = auth.uid()`, e
  -- `auth.uid()` é NULL quando quem chama é service_role (edge function). Sem a
  -- primeira condição a RPC passa a negar acesso ao próprio cron no instante em
  -- que aquela migration for aplicada — por isso a guarda explícita aqui.
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied';
  END IF;

  RETURN QUERY
  SELECT e.id,
         e.message,
         e.severity,
         e.category,
         e.component,
         e.created_at
  FROM public.error_logs e
  WHERE e.created_at > now() - make_interval(mins => _since_minutes)
    AND NOT EXISTS (
      SELECT 1 FROM public.error_log_alerts a WHERE a.error_log_id = e.id
    )
  ORDER BY e.created_at DESC
  LIMIT 1000;
END;
$function$
