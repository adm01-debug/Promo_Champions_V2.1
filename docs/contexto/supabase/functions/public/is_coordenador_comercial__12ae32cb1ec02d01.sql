CREATE OR REPLACE FUNCTION public.is_coordenador_comercial()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'coordenador_comercial'::public.app_role
  )
$function$
