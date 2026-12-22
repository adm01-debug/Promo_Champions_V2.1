CREATE OR REPLACE FUNCTION public.recusar_exclusao_cadencia()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'cadencia_nao_se_exclui_arquive'
    USING HINT = 'Use public.arquivar_cadencia(id, motivo): a cadência sai de uso e o histórico é preservado.';
END;
$function$
