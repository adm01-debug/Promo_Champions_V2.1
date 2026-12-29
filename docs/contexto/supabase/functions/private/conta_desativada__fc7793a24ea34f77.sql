CREATE OR REPLACE FUNCTION private.conta_desativada(p_uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p_uid AND u.banned_until > now())
      OR (EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid)
          AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid AND s.is_active IS NOT FALSE)
          AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p_uid AND r.role::text <> 'salesperson'))
$function$
