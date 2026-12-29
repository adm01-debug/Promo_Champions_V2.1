CREATE OR REPLACE FUNCTION public.cadencia_e_de_teste(p_sale_id uuid, p_quote_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = p_sale_id AND s.eh_teste)
      OR EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = p_quote_id AND q.eh_teste)
$function$
