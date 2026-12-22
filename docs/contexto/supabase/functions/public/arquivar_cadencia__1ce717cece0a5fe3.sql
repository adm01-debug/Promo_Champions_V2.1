CREATE OR REPLACE FUNCTION public.arquivar_cadencia(_cadence_id uuid, _motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linha public.cadences%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_arquivar_cadencia';
  END IF;

  SELECT * INTO v_linha FROM public.cadences WHERE id = _cadence_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadencia_inexistente';
  END IF;
  IF v_linha.arquivada_em IS NOT NULL THEN
    RETURN jsonb_build_object('cadence_id', v_linha.id, 'arquivada_em', v_linha.arquivada_em, 'ja_arquivada', true);
  END IF;

  UPDATE public.cadences
     SET is_active = false,
         arquivada_em = now(),
         arquivada_por = auth.uid(),
         arquivada_motivo = NULLIF(btrim(COALESCE(_motivo, '')), '')
   WHERE id = _cadence_id;

  RETURN jsonb_build_object('cadence_id', _cadence_id, 'arquivada_em', now(), 'ja_arquivada', false);
END;
$function$
