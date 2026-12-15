CREATE OR REPLACE FUNCTION public.prazo_politica_simular(_fatos jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT public.prazo_politica_avaliar(_fatos, NULL, false);
$function$
