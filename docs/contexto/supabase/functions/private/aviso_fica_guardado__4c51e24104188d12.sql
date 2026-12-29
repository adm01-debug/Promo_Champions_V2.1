CREATE OR REPLACE FUNCTION private.aviso_fica_guardado(p_ids jsonb)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT CASE WHEN p_ids->>'champions_pedido_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' THEN
           NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = (p_ids->>'champions_pedido_id')::uuid)
           OR private.pedido_de_teste_retido((p_ids->>'champions_pedido_id')::uuid)
         ELSE false END
$function$
