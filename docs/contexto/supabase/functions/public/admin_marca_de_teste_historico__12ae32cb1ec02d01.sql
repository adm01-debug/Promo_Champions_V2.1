CREATE OR REPLACE FUNCTION public.admin_marca_de_teste_historico()
 RETURNS TABLE(id uuid, client_id uuid, nome text, de_teste boolean, motivo text, feito_por text, feito_em timestamp with time zone, efeito jsonb, pode_devolver boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador vê este histórico.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT h.id, h.client_id, COALESCE(c.name, 'Cliente excluído'), h.de_teste, h.motivo,
         COALESCE((SELECT v.name FROM public.salespeople v WHERE v.auth_user_id = h.feito_por LIMIT 1),
                  (SELECT u.email::text FROM auth.users u WHERE u.id = h.feito_por), 'Conta removida'),
         h.feito_em, h.efeito,
         NOT h.de_teste AND NOT COALESCE(c.eh_teste, true) AND c.deleted_at IS NULL
           AND h.feito_em = max(h.feito_em) OVER (PARTITION BY h.client_id)
    FROM private.marca_de_teste_historico h
    LEFT JOIN public.clients c ON c.id = h.client_id
   ORDER BY h.feito_em DESC
   LIMIT 200;
END;
$function$
