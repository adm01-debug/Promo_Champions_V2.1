CREATE OR REPLACE FUNCTION public.conta_ativa()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT NOT private.conta_desativada(auth.uid())
$function$
