CREATE OR REPLACE FUNCTION private.badges_desde()
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (value #>> '{}')::timestamptz FROM public.app_config WHERE key = 'badges.ativacao';
$function$
