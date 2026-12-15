CREATE OR REPLACE FUNCTION public.bloquear_mudanca_avaliacao_comercial()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'avaliacao_de_politica_so_aceita_acrescimo';
END;
$function$
