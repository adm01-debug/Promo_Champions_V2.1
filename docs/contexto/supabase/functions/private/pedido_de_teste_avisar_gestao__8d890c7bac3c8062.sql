CREATE OR REPLACE FUNCTION private.pedido_de_teste_avisar_gestao(p_order_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, metadata)
  SELECT DISTINCT r.user_id, 'pedido_de_teste', 'Pedido marcado como teste não foi enviado',
         'O pedido ' || o.order_number || ' não foi para o Financeiro, Compras nem os demais setores porque o cliente ou o orçamento está marcado como teste. '
           || 'Se for venda de verdade, corrija o cliente e refaça o pedido.',
         'system', 'high', '/acompanhamento-pedidos/' || o.id, jsonb_build_object('order_id', o.id)
    FROM public.orders o
    CROSS JOIN public.user_roles r
   WHERE o.id = p_order_id
     AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = o.salesperson_id AND s.eh_teste)
     AND r.role::text IN ('admin', 'manager')
     AND NOT EXISTS (SELECT 1 FROM public.notifications n
                      WHERE n.user_id = r.user_id AND n.type = 'pedido_de_teste' AND n.metadata->>'order_id' = o.id::text)
$function$
