CREATE OR REPLACE FUNCTION public.bloquear_mudanca_versao_publicada()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF OLD.situacao IN ('publicada', 'arquivada')
     AND (NEW.regras IS DISTINCT FROM OLD.regras
          OR NEW.vigencia_inicio IS DISTINCT FROM OLD.vigencia_inicio)
  THEN
    RAISE EXCEPTION 'versao_publicada_nao_muda_crie_outra'
      USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END;
$function$
