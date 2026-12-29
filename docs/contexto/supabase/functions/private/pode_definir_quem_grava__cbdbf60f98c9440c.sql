CREATE OR REPLACE FUNCTION private.pode_definir_quem_grava(p_salesperson_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT auth.uid() IS NOT NULL AND (private.pedido_cancelamento_ve(p_salesperson_id) OR 'compras' = ANY (private.alteracao_pedido_areas_de(auth.uid())))
$function$
