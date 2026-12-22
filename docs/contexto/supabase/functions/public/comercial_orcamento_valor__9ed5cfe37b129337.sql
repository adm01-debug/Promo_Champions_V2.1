CREATE OR REPLACE FUNCTION public.comercial_orcamento_valor(p_quote_id uuid)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT COALESCE(
    NULLIF((SELECT q.subtotal FROM public.quotes q WHERE q.id = p_quote_id), 0),
    NULLIF((SELECT SUM(qi.total_price) FROM public.quote_items qi WHERE qi.quote_id = p_quote_id), 0),
    (SELECT q.total_value FROM public.quotes q WHERE q.id = p_quote_id),
    0
  )
$function$
