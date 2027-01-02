CREATE OR REPLACE FUNCTION public.pode_decidir_pedido_minimo()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.user_roles r
                  WHERE r.user_id = auth.uid()
                    AND r.role::text IN ('coordenador_comercial', 'coordenador_financeiro'))
$function$
