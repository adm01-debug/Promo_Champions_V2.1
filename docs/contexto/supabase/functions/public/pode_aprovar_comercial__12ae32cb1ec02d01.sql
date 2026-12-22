CREATE OR REPLACE FUNCTION public.pode_aprovar_comercial()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT public.is_admin_or_manager() OR public.is_coordenador_comercial()
$function$
