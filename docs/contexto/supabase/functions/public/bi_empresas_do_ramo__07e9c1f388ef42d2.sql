CREATE OR REPLACE FUNCTION public.bi_empresas_do_ramo(p_ramo text, p_cliente uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT count(*)
  FROM public.clients c
  WHERE c.ramo_atividade = p_ramo
    AND c.deleted_at IS NULL
    AND (p_cliente IS NULL OR c.id <> p_cliente)
$function$
