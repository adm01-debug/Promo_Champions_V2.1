CREATE OR REPLACE FUNCTION public.comercial_alcada_vigente(p_salesperson_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(percentual numeric, origem text, alcada_id uuid, vigencia_inicio date, vigencia_fim date)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linha public.comercial_alcada_desconto;
BEGIN
  IF p_salesperson_id IS NOT NULL THEN
    SELECT * INTO v_linha
    FROM public.comercial_alcada_desconto a
    WHERE a.salesperson_id = p_salesperson_id
      AND a.vigencia_inicio <= CURRENT_DATE
      AND (a.vigencia_fim IS NULL OR a.vigencia_fim >= CURRENT_DATE)
    ORDER BY a.vigencia_inicio DESC
    LIMIT 1;

    IF v_linha.id IS NOT NULL THEN
      RETURN QUERY SELECT v_linha.percentual, 'vendedor'::text, v_linha.id,
                          v_linha.vigencia_inicio, v_linha.vigencia_fim;
      RETURN;
    END IF;
  END IF;

  SELECT * INTO v_linha
  FROM public.comercial_alcada_desconto a
  WHERE a.salesperson_id IS NULL
    AND a.vigencia_inicio <= CURRENT_DATE
    AND (a.vigencia_fim IS NULL OR a.vigencia_fim >= CURRENT_DATE)
  ORDER BY a.vigencia_inicio DESC
  LIMIT 1;

  IF v_linha.id IS NOT NULL THEN
    RETURN QUERY SELECT v_linha.percentual, 'geral'::text, v_linha.id,
                        v_linha.vigencia_inicio, v_linha.vigencia_fim;
    RETURN;
  END IF;

  -- Padrao do dono (14/12/2026) enquanto o Coordenador Comercial nao gravar nada.
  RETURN QUERY SELECT 10.00::numeric, 'padrao'::text, NULL::uuid, NULL::date, NULL::date;
END;
$function$
