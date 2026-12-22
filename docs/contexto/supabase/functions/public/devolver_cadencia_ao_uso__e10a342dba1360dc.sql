CREATE OR REPLACE FUNCTION public.devolver_cadencia_ao_uso(_cadence_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_devolver_cadencia';
  END IF;

  UPDATE public.cadences
     SET is_active = true,
         arquivada_em = NULL,
         arquivada_por = NULL,
         arquivada_motivo = NULL
   WHERE id = _cadence_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadencia_inexistente';
  END IF;

  RETURN jsonb_build_object('cadence_id', _cadence_id, 'is_active', true);
END;
$function$
