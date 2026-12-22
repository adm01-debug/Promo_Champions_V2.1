CREATE OR REPLACE FUNCTION public.bloquear_mudanca_historico_cadencia()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'historico_de_cadencia_so_aceita_acrescimo';
END;
$function$
