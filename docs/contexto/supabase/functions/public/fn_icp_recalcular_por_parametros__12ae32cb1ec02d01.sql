CREATE OR REPLACE FUNCTION public.fn_icp_recalcular_por_parametros()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.icp_data SET updated_at = now();
  RETURN NULL;
END;
$function$
