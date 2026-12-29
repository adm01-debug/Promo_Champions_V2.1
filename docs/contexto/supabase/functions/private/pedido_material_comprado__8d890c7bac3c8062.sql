CREATE OR REPLACE FUNCTION private.pedido_material_comprado(p_order_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.pedido_fato f
                  WHERE f.order_id = p_order_id
                    AND (f.tipo = 'compra.emitida' OR private.pedido_etapa_ordem(f.etapa) >= private.pedido_etapa_ordem('compra_emitida')))
      THEN 'sim'
    WHEN EXISTS (SELECT 1 FROM public.orders o WHERE o.id = p_order_id AND o.status = 'pending')
     AND NOT EXISTS (SELECT 1 FROM public.supply_outbox x WHERE x.order_id = p_order_id AND x.status IN ('processing', 'delivered'))
      THEN 'nao'
    ELSE 'nao_confirmado' END
$function$
