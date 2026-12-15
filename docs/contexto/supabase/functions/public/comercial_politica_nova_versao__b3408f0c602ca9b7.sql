CREATE OR REPLACE FUNCTION public.comercial_politica_nova_versao(_politica_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_pol public.comercial_politica;
  v_ultima public.comercial_politica_versao;
  v_novo uuid;
BEGIN
  IF NOT public.pode_gerir_politica_comercial(auth.uid()) THEN
    RAISE EXCEPTION 'somente_coordenador_comercial_edita' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_pol FROM public.comercial_politica WHERE id = _politica_id;
  IF v_pol.id IS NULL THEN
    RAISE EXCEPTION 'politica_inexistente' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_ultima FROM public.comercial_politica_versao
   WHERE politica_id = _politica_id ORDER BY numero DESC LIMIT 1;

  INSERT INTO public.comercial_politica_versao (
    politica_id, tipo, numero, situacao, regras, created_by
  ) VALUES (
    _politica_id, v_pol.tipo, COALESCE(v_ultima.numero, 0) + 1, 'rascunho',
    COALESCE(v_ultima.regras, '[]'::jsonb), auth.uid()
  ) RETURNING id INTO v_novo;

  RETURN v_novo;
END;
$function$
