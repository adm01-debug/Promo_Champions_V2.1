CREATE OR REPLACE FUNCTION public.fn_sales_outbox_payload(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_strip_nulls(jsonb_build_object(
    'pedido_id', o.id,
    'pedido_numero', o.order_number,
    'valor_total', COALESCE(o.total, 0),
    'cliente', jsonb_build_object(
      'nome', COALESCE(
        NULLIF(btrim(COALESCE(c.name, '')), ''),
        NULLIF(btrim(COALESCE(o.metadata ->> 'client_name', '')), '')
      ),
      'cnpj', c.cnpj,
      'email', c.email
    ),
    'vendedor_email', s.email,
    'source', 'promo_champions'
  ))
  FROM public.orders o
  LEFT JOIN public.clients c ON c.id = o.client_id
  LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
  WHERE o.id = p_order_id;
$function$
