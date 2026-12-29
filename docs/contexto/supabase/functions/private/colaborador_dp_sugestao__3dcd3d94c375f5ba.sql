CREATE OR REPLACE FUNCTION private.colaborador_dp_sugestao(p_dp text)
 RETURNS TABLE(salesperson_id uuid, auth_user_id uuid, nome text, email text, forca text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH alvos AS (
    SELECT s.id AS sp, s.auth_user_id AS uid, s.name AS nome, COALESCE(u.email, s.email) AS email, s.email AS email2 FROM public.salespeople s LEFT JOIN auth.users u ON u.id = s.auth_user_id
     WHERE NOT EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.salesperson_id = s.id)
    UNION ALL
    SELECT NULL, u.id, NULL, u.email, NULL FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = u.id)
  )
  SELECT a.sp, a.uid, COALESCE(a.nome, a.email), a.email, f.forca
    FROM private.colaborador_dp c, alvos a,
         LATERAL (SELECT CASE WHEN c.email_corporativo IN (lower(a.email), lower(a.email2)) THEN 'email'
                              WHEN lower(btrim(c.nome)) = lower(btrim(a.nome)) THEN 'nome' END AS forca) f
   WHERE c.dp_colaborador_id = p_dp AND f.forca IS NOT NULL
     AND (a.uid IS NULL OR NOT EXISTS (SELECT 1 FROM private.colaborador_dp x WHERE x.auth_user_id = a.uid))
   ORDER BY (f.forca = 'email') DESC, (a.uid IS NULL), a.email LIMIT 1
$function$
