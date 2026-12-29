CREATE OR REPLACE FUNCTION public.pedido_cancelamento_previa(p_order_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = p_order_id AND private.pedido_cancelamento_ve(o.salesperson_id)) THEN
    RETURN 'nao_cancela';
  END IF;
  RETURN private.pedido_cancelamento_caminho(p_order_id);
END;
$function$
