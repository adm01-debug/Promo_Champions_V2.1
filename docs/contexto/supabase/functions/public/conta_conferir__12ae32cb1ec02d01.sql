CREATE OR REPLACE FUNCTION public.conta_conferir()
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND private.conta_desativada(auth.uid()) THEN
    RAISE EXCEPTION '[CONTA_DESATIVADA] Esta conta esta desativada. Fale com o administrador.' USING ERRCODE = 'PT403';
  END IF;
END;
$function$
