CREATE OR REPLACE FUNCTION private.pedido_e_de_teste(p_order_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o
      LEFT JOIN public.quotes q ON q.id = o.quote_id
     WHERE o.id = p_order_id
       AND (o.eh_teste OR COALESCE(q.eh_teste, false)
            OR private.orcamento_e_de_teste(o.client_id, o.salesperson_id,
                                            COALESCE(q.client_name, o.metadata->>'client_name'))))
$function$
