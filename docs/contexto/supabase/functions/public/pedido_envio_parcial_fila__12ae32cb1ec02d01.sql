CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_fila()
 RETURNS TABLE(id uuid, order_id uuid, numero text, cliente text, vendedor text, itens jsonb, motivo text, status text, solicitado_em timestamp with time zone, decidido_em timestamp with time zone, observacao text, pedi_eu boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT e.id, e.order_id, o.order_number, COALESCE(q.client_name, c.name), s.name, e.itens, e.motivo,
         e.status, e.solicitado_em, e.decidido_em, e.observacao, e.solicitado_por = auth.uid()
    FROM public.pedido_envio_parcial e
    JOIN private.orders_visiveis o ON o.id = e.order_id
    LEFT JOIN private.quotes_visiveis q ON q.id = o.quote_id
    LEFT JOIN public.clients c ON c.id = o.client_id
    LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
   ORDER BY (e.status = 'pendente') DESC, e.solicitado_em DESC
   LIMIT 100;
END;
$function$
