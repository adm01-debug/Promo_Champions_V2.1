CREATE OR REPLACE FUNCTION private.pedido_cancelamento_ve(p_salesperson_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT public.pode_aprovar_comercial() OR COALESCE(p_salesperson_id = public.get_current_salesperson_id(), false)
$function$
