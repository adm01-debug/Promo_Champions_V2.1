CREATE OR REPLACE FUNCTION public.colaborador_dp_sem_par()
 RETURNS TABLE(login_id uuid, vendedor_id uuid, nome text, email text, vendedor_ativo boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador ve os pares com o Departamento Pessoal.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT s.auth_user_id, s.id, s.name, COALESCE(u.email::text, s.email), s.is_active FROM public.salespeople s LEFT JOIN auth.users u ON u.id = s.auth_user_id
   WHERE NOT s.eh_teste AND NOT EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.salesperson_id = s.id)
  UNION ALL
  SELECT u.id, NULL, u.email::text, u.email::text, NULL FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = u.id) AND NOT EXISTS (SELECT 1 FROM private.colaborador_dp c WHERE c.auth_user_id = u.id)
   ORDER BY 3;
END;
$function$
