CREATE OR REPLACE FUNCTION public.comercial_alcada_definir(p_percentual numeric, p_salesperson_id uuid DEFAULT NULL::uuid, p_vigencia_inicio date DEFAULT CURRENT_DATE, p_vigencia_fim date DEFAULT NULL::date, p_motivo text DEFAULT NULL::text)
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

  IF p_percentual IS NULL OR p_percentual < 0 OR p_percentual > 100 THEN
    RAISE EXCEPTION 'percentual_invalido: %', p_percentual USING ERRCODE = 'check_violation';
  END IF;

  -- Encerra a linha aberta do mesmo escopo no dia anterior ao inicio da nova,
  -- para nao criar sobreposicao. Historico guarda a troca.
  UPDATE public.comercial_alcada_desconto a
  SET vigencia_fim = GREATEST(p_vigencia_inicio - 1, a.vigencia_inicio)
  WHERE a.vigencia_fim IS NULL
    AND a.salesperson_id IS NOT DISTINCT FROM p_salesperson_id
    AND a.vigencia_inicio < p_vigencia_inicio;

  INSERT INTO public.comercial_alcada_desconto (
    salesperson_id, percentual, vigencia_inicio, vigencia_fim, motivo, criado_por
  ) VALUES (
    p_salesperson_id, p_percentual, p_vigencia_inicio, p_vigencia_fim, p_motivo, auth.uid()
  )
  RETURNING * INTO v_linha;

  RETURN v_linha;
END;
$function$
