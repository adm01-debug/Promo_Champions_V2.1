CREATE OR REPLACE FUNCTION public.comercial_politica_publicar(_versao_id uuid)
 RETURNS comercial_politica_versao
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v public.comercial_politica_versao;
BEGIN
  IF NOT public.pode_gerir_politica_comercial(auth.uid()) THEN
    RAISE EXCEPTION 'somente_coordenador_comercial_publica' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v FROM public.comercial_politica_versao WHERE id = _versao_id FOR UPDATE;
  IF v.id IS NULL THEN
    RAISE EXCEPTION 'versao_inexistente' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.comercial_politica_versao
     SET situacao = 'arquivada'
   WHERE tipo = v.tipo AND situacao = 'publicada' AND id <> v.id;

  UPDATE public.comercial_politica_versao
     SET situacao = 'publicada',
         publicada_por = auth.uid(),
         publicada_em = now(),
         vigencia_inicio = COALESCE(vigencia_inicio, current_date)
   WHERE id = v.id
  RETURNING * INTO v;

  RETURN v;
END;
$function$
