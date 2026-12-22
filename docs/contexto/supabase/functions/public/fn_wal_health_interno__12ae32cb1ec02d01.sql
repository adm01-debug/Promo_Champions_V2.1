CREATE OR REPLACE FUNCTION public.fn_wal_health_interno()
 RETURNS SETOF v_platform_wal_health
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- Sem filtro de papel DE PROPOSITO: quem chama e sempre o backend
  -- (service_role, ver REVOKE abaixo). O filtro por admin fica na RPC
  -- publica `fn_admin_wal_health`, que segue sendo a porta dos usuarios.
  SELECT * FROM public.v_platform_wal_health;
$function$
