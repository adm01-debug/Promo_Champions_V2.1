CREATE OR REPLACE FUNCTION public.arquivar_passo_cadencia(_step_id uuid, _motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linha public.cadence_steps%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_arquivar_passo_cadencia';
  END IF;

  SELECT * INTO v_linha FROM public.cadence_steps WHERE id = _step_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'passo_de_cadencia_inexistente';
  END IF;
  IF v_linha.arquivado_em IS NOT NULL THEN
    RETURN jsonb_build_object(
      'step_id', v_linha.id,
      'cadence_id', v_linha.cadence_id,
      'arquivado_em', v_linha.arquivado_em,
      'ja_arquivado', true
    );
  END IF;

  UPDATE public.cadence_steps
     SET arquivado_em = now(),
         arquivado_por = auth.uid(),
         arquivado_motivo = NULLIF(btrim(COALESCE(_motivo, '')), '')
   WHERE id = _step_id;

  RETURN jsonb_build_object(
    'step_id', _step_id,
    'cadence_id', v_linha.cadence_id,
    'arquivado_em', now(),
    'ja_arquivado', false
  );
END;
$function$
