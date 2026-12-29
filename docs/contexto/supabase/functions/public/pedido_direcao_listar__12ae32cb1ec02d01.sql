CREATE OR REPLACE FUNCTION public.pedido_direcao_listar()
 RETURNS TABLE(email text, nome text, tem_conta boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador vê esta lista.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT d.email, s.name, u.id IS NOT NULL
    FROM private.pedido_direcao d
    LEFT JOIN auth.users u ON lower(u.email) = d.email AND u.email_confirmed_at IS NOT NULL
    LEFT JOIN public.salespeople s ON s.auth_user_id = u.id
   ORDER BY d.email;
END;
$function$
