CREATE OR REPLACE FUNCTION public.varredura_de_pii_recusa_provar()
 RETURNS TABLE(pode_chamar boolean, anon_bloqueado boolean, servidor_ok boolean)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT has_function_privilege('authenticated',
           'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE'),
         NOT has_function_privilege('anon',
           'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE'),
         has_function_privilege('service_role',
           'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE');
$function$
