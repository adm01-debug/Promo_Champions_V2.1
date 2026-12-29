CREATE OR REPLACE FUNCTION private.venda_e_de_teste(p_sale_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = p_sale_id AND s.eh_teste)
$function$
