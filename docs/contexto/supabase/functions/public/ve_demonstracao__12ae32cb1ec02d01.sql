CREATE OR REPLACE FUNCTION public.ve_demonstracao()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT COALESCE(NULLIF(current_setting('request.headers', true), '')::jsonb ->> 'x-demonstracao', '') = '1'
     AND current_setting('transaction_read_only') = 'on'
     AND public.has_role(auth.uid(), 'admin'::public.app_role)
$function$
