CREATE OR REPLACE FUNCTION private.e_da_direcao(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM private.pedido_direcao d JOIN auth.users u ON lower(u.email) = d.email
                  WHERE u.id = p_user AND u.email_confirmed_at IS NOT NULL)
$function$
