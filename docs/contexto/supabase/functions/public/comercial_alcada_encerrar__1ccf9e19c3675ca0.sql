CREATE OR REPLACE FUNCTION public.comercial_alcada_encerrar(p_id uuid, p_vigencia_fim date DEFAULT CURRENT_DATE, p_motivo text DEFAULT NULL::text)
 RETURNS comercial_alcada_desconto
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linha public.comercial_alcada_desconto;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_linha FROM public.comercial_alcada_desconto WHERE id = p_id;
  IF v_linha.id IS NULL THEN
    RAISE EXCEPTION 'alcada_nao_encontrada: %', p_id USING ERRCODE = 'no_data_found';
  END IF;

  -- Reencerrar reescreveria o historico: a transicao 'encerrada' so existe uma
  -- vez por linha. Quem quer outro prazo define alcada nova.
  IF v_linha.vigencia_fim IS NOT NULL THEN
    RAISE EXCEPTION 'alcada_ja_encerrada: % (vigencia_fim = %)', p_id, v_linha.vigencia_fim
      USING ERRCODE = '42501';
  END IF;

  IF p_vigencia_fim IS NULL THEN
    RAISE EXCEPTION 'vigencia_fim_obrigatoria' USING ERRCODE = '22023';
  END IF;

  IF p_vigencia_fim < v_linha.vigencia_inicio THEN
    RAISE EXCEPTION 'vigencia_fim_antes_do_inicio: % < %', p_vigencia_fim, v_linha.vigencia_inicio
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.comercial_alcada_desconto
     SET vigencia_fim = p_vigencia_fim,
         motivo = COALESCE(p_motivo, motivo)
   WHERE id = p_id
  RETURNING * INTO v_linha;

  RETURN v_linha;
END;
$function$
