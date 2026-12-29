CREATE OR REPLACE FUNCTION public.pedido_quem_grava(p_order_id uuid)
 RETURNS TABLE(item_id uuid, quem text, pode_definir boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT i.id, private.item_quem_grava(i),
         o.status IN ('pending', 'confirmed', 'preparing') AND NOT private.item_ja_comprado(o.id, i.id)
    FROM public.orders o JOIN public.order_items i ON i.order_id = o.id
   WHERE o.id = p_order_id AND NOT i.eh_frete AND private.pode_definir_quem_grava(o.salesperson_id)
$function$
