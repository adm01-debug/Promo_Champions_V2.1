CREATE OR REPLACE FUNCTION private.marca_de_teste_em_correcao()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM private.marca_de_teste_correcao c WHERE c.transacao = pg_current_xact_id_if_assigned())
$function$
