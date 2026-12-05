CREATE OR REPLACE FUNCTION public.actor_autenticado()
 RETURNS uuid
 LANGUAGE sql
 STABLE
AS $function$
  SELECT auth.uid();
$function$
