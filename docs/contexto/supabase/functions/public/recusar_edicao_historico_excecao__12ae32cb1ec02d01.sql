CREATE OR REPLACE FUNCTION public.recusar_edicao_historico_excecao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'historico_de_excecao_so_cresce';
END;
$function$
