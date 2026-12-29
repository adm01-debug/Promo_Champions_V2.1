CREATE OR REPLACE FUNCTION private.pedido_cancelamento_caminho(p_order_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN o.status NOT IN ('pending', 'confirmed', 'preparing') THEN 'nao_cancela'
    WHEN o.status = 'pending' AND m.comprado <> 'sim'
     AND NOT EXISTS (SELECT 1 FROM public.pedido_fato f WHERE f.order_id = o.id AND f.tipo = 'titulo.pago') THEN 'direto'
    WHEN m.comprado = 'nao' THEN 'gestao'
    ELSE 'direcao' END
    FROM public.orders o, LATERAL (SELECT private.pedido_material_comprado(o.id) AS comprado) m
   WHERE o.id = p_order_id
$function$
