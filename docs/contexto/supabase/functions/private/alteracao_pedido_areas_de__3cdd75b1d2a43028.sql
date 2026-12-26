CREATE OR REPLACE FUNCTION private.alteracao_pedido_areas_de(p_user uuid)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT COALESCE(array_agg(DISTINCT x.area), '{}'::text[])
    FROM (
      SELECT a.area FROM public.alteracao_pedido_aprovador a WHERE a.user_id = p_user AND a.ativo
      UNION ALL
      SELECT 'comercial' FROM public.user_roles r
       WHERE r.user_id = p_user AND r.role::text = 'coordenador_comercial'
    ) x
$function$
