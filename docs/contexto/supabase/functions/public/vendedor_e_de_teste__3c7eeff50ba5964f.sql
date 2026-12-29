CREATE OR REPLACE FUNCTION public.vendedor_e_de_teste(p_vendedor uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = p_vendedor AND s.eh_teste)
$function$
