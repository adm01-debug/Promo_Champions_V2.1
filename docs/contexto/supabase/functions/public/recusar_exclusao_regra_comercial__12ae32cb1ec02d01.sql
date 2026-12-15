CREATE OR REPLACE FUNCTION public.recusar_exclusao_regra_comercial()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF current_setting('champions.permite_exclusao_regra_comercial', true) = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'regra_comercial_nao_se_exclui_arquive'
    USING HINT = 'Marque situacao = arquivada (ou arquivada_em): o histórico e as versões ficam.';
END;
$function$
