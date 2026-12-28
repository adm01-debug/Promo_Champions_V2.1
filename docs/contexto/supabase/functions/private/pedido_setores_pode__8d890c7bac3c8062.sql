CREATE OR REPLACE FUNCTION private.pedido_setores_pode(p_order_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.orders o
     WHERE o.id = p_order_id
       AND (public.pode_aprovar_comercial()
            OR o.user_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.salespeople s
                        WHERE s.id = o.salesperson_id AND s.auth_user_id = auth.uid() AND s.is_active)))
$function$
