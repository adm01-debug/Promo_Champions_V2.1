CREATE OR REPLACE FUNCTION public.pode_gerir_cadencias(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT COALESCE(_user_id IS NOT NULL AND (
    SELECT EXISTS (
      SELECT 1 FROM public.user_roles ur
       WHERE ur.user_id = _user_id
         AND ur.role::text IN ('admin', 'manager', 'coordenador_comercial')
    )
  ), false);
$function$
