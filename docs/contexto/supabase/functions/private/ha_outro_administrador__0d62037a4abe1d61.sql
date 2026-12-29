CREATE OR REPLACE FUNCTION private.ha_outro_administrador(p_uid uuid, p_agora timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
     WHERE r.role::text = 'admin' AND r.user_id IS DISTINCT FROM p_uid
       AND u.email_confirmed_at IS NOT NULL AND (u.banned_until IS NULL OR u.banned_until <= p_agora)
       AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = u.id AND s.eh_teste))
$function$
