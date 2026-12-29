CREATE OR REPLACE FUNCTION public.alteracao_pedido_aprovadores()
 RETURNS TABLE(area text, user_id uuid, email text, nome text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT a.area, a.user_id, u.email::text, s.name
    FROM public.alteracao_pedido_aprovador a
    JOIN auth.users u ON u.id = a.user_id
    LEFT JOIN public.salespeople s ON s.auth_user_id = a.user_id
   WHERE a.ativo
  UNION ALL
  SELECT p.area, NULL::uuid, p.email, NULL::text
    FROM private.alteracao_pedido_aprovador_previsto p
   ORDER BY 1, 3;
END;
$function$
