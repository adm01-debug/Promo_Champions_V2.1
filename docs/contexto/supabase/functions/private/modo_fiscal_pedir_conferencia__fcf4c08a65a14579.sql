CREATE OR REPLACE FUNCTION private.modo_fiscal_pedir_conferencia(p_order_id uuid, p_valor text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH financeiro AS (
    SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.area = 'financeiro' AND a.ativo
  )
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, metadata)
  SELECT u.user_id, 'modo_fiscal_a_conferir', 'Confira o modo fiscal do pedido ' || o.order_number,
         'O credito foi aprovado, mas o modo fiscal veio como "' || p_valor || '", que o Champions nao conhece. Defina de novo no Financeiro.',
         'sales', 'high', '/acompanhamento-pedidos/' || o.id, jsonb_build_object('order_id', o.id, 'recebido', p_valor)
    FROM public.orders o,
         LATERAL (SELECT f.user_id FROM financeiro f
                  UNION SELECT r.user_id FROM public.user_roles r WHERE r.role::text = 'admin' AND NOT EXISTS (SELECT 1 FROM financeiro)) u
   WHERE o.id = p_order_id
$function$
