CREATE OR REPLACE FUNCTION private.nome_da_conta(p_user uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT COALESCE((SELECT s.name FROM public.salespeople s WHERE s.auth_user_id = p_user LIMIT 1),
                  (SELECT u.email::text FROM auth.users u WHERE u.id = p_user))
$function$
