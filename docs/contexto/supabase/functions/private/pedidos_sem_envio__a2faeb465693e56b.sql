CREATE OR REPLACE FUNCTION private.pedidos_sem_envio(p_pedidos uuid[])
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT count(*)
    FROM public.orders o
   WHERE o.id = ANY (p_pedidos) AND NOT o.eh_teste
     AND ((o.credit_status = 'aguardando_credito' AND o.status <> 'cancelled'
           AND NOT EXISTS (SELECT 1 FROM public.credit_outbox x WHERE x.order_id = o.id))
       OR (o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')
           AND COALESCE(o.credit_status, 'nao_aplicavel') IN ('nao_aplicavel', 'aprovado')
           AND NOT EXISTS (SELECT 1 FROM public.sales_outbox x WHERE x.order_id = o.id)))
$function$
