CREATE OR REPLACE FUNCTION private.pedido_cancelamento_avisar(p_users uuid[], p_order_id uuid, p_titulo text, p_texto text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT DISTINCT u, 'cancelamento_pedido', p_titulo, 'Pedido ' || o.order_number || COALESCE(': ' || p_texto, ''),
         'approval', 'high', '/alteracoes-de-pedido', 'Abrir', jsonb_build_object('order_id', o.id)
    FROM unnest(p_users) u, public.orders o
   WHERE o.id = p_order_id AND u IS NOT NULL
$function$
