CREATE OR REPLACE FUNCTION private.item_ja_comprado(p_order_id uuid, p_item_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.pedido_fato f
                  WHERE f.order_id = p_order_id AND (f.order_item_id = p_item_id OR f.order_item_id IS NULL)
                    AND (f.tipo = 'compra.emitida' OR private.pedido_etapa_ordem(f.etapa) >= private.pedido_etapa_ordem('compra_emitida')))
$function$
