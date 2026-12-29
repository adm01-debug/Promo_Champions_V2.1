CREATE OR REPLACE FUNCTION private.quem_grava_conferir(p_order_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF private.pedido_de_teste_retido(p_order_id)
     OR NOT EXISTS (SELECT 1 FROM public.order_items i WHERE i.order_id = p_order_id AND private.item_quem_grava(i) = 'nao_informado')
     OR EXISTS (SELECT 1 FROM public.notifications n WHERE n.type = 'quem_grava_a_conferir' AND n.metadata->>'order_id' = p_order_id::text) THEN
    RETURN;
  END IF;
  WITH compras AS (
    SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.area = 'compras' AND a.ativo
  )
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT u.user_id, 'quem_grava_a_conferir', 'Confira quem grava os itens do pedido ' || o.order_number,
         'O orcamento nao diz se o fornecedor entrega gravado. O pedido segue; defina antes de comprar.',
         'approval', 'high', '/acompanhamento-pedidos/' || o.id, 'Conferir', jsonb_build_object('order_id', o.id)
    FROM public.orders o, (SELECT c.user_id FROM compras c
          UNION SELECT r.user_id FROM public.user_roles r WHERE r.role::text = 'admin' AND NOT EXISTS (SELECT 1 FROM compras)) u
   WHERE o.id = p_order_id;
EXCEPTION WHEN OTHERS THEN
  -- O aviso nunca impede o pedido.
  RAISE WARNING 'aviso de quem grava falhou no pedido %: % (%)', p_order_id, SQLERRM, SQLSTATE;
END;
$function$
