CREATE OR REPLACE FUNCTION public.assign_cadence_variant(_ab_test_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'autenticação obrigatória' USING ERRCODE = '42501';
  END IF;
  RETURN private.assign_cadence_variant(_ab_test_id);
END;
$function$
