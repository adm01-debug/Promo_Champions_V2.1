CREATE OR REPLACE FUNCTION public.colaborador_dp_listar()
 RETURNS TABLE(dp_colaborador_id text, nome text, email_corporativo text, cargo text, ativo boolean, situacao text, login_id uuid, vendedor_id uuid, login_nome text, sugestao_login_id uuid, sugestao_vendedor_id uuid, sugestao_nome text, sugestao_forca text, confirmado_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador ve os pares com o Departamento Pessoal.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT c.dp_colaborador_id, c.nome, c.email_corporativo, c.cargo, c.ativo,
         CASE WHEN c.confirmado_em IS NOT NULL THEN 'confirmado' WHEN NOT c.ativo AND g.forca IS NOT NULL THEN 'desligado_sem_par' WHEN f.fora AND g.forca IS NOT NULL THEN 'retirado_sem_par' ELSE 'aguardando_par' END,
         c.auth_user_id, v.sp, COALESCE(v.nome, u.email::text), g.auth_user_id, g.salesperson_id, g.nome, g.forca, c.confirmado_em
    FROM private.colaborador_dp c
    LEFT JOIN auth.users u ON u.id = c.auth_user_id
    LEFT JOIN LATERAL (SELECT s.id AS sp, s.name AS nome FROM private.vendedor_dp d JOIN public.salespeople s ON s.id = d.salesperson_id WHERE d.dp_colaborador_id = c.dp_colaborador_id ORDER BY s.id LIMIT 1) v ON true
    LEFT JOIN LATERAL (SELECT * FROM private.colaborador_dp_sugestao(c.dp_colaborador_id) WHERE c.confirmado_em IS NULL) g ON true
    LEFT JOIN LATERAL (SELECT NOT c.ativo OR private.acesso_retirada_em_vigor(c.dp_colaborador_id, now()) IS NOT NULL AS fora) f ON true
   ORDER BY (c.confirmado_em IS NULL AND f.fora AND g.forca IS NOT NULL) DESC, (c.confirmado_em IS NULL) DESC, c.nome;
END;
$function$
