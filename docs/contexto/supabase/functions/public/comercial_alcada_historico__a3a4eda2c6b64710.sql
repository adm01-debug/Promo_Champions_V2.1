CREATE OR REPLACE FUNCTION public.comercial_alcada_historico(p_limite integer DEFAULT 50)
 RETURNS TABLE(id uuid, alcada_id uuid, acao text, vendedor text, percentual numeric, percentual_anterior numeric, vigencia_inicio date, vigencia_fim date, motivo text, ator text, registrado_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT h.id,
         h.alcada_id,
         h.acao,
         COALESCE(s.name, 'Padrao geral') AS vendedor,
         h.percentual,
         h.percentual_anterior,
         h.vigencia_inicio,
         h.vigencia_fim,
         h.motivo,
         COALESCE(u.email, h.ator_id::text) AS ator,
         h.registrado_em
  FROM public.comercial_alcada_desconto_historico h
  LEFT JOIN public.salespeople s ON s.id = h.salesperson_id
  LEFT JOIN auth.users u ON u.id = h.ator_id
  ORDER BY h.registrado_em DESC
  LIMIT LEAST(COALESCE(p_limite, 50), 500);
END;
$function$
