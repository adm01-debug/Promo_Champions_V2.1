CREATE OR REPLACE FUNCTION public.prazo_politica_avaliar(_fatos jsonb, _referencia_id uuid DEFAULT NULL::uuid, _gravar boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_versao public.comercial_politica_versao;
  v_regra integer;
  v_saidas jsonb;
  v_etapas jsonb := COALESCE(_fatos->'etapas', '[]'::jsonb);
  v_soma integer := 0;
  v_folga integer := 0;
  v_pico integer := 0;
  v_total integer;
  v_minimo integer;
  v_uf text := NULLIF(upper(_fatos->>'uf'), '');
  v_data_evento date := NULLIF(_fatos->>'data_evento', '')::date;
  v_transporte integer := COALESCE(NULLIF(_fatos->>'transporte_dias', '')::integer, 0);
  v_limite date;
  v_folga_evento integer;
  v_viabilidade text;
  v_resultado jsonb;
  v_faltando boolean := COALESCE((_fatos->>'faltando_dado')::boolean, false);
BEGIN
  SELECT COALESCE(sum((e->>'dias')::numeric), 0)::integer INTO v_soma
    FROM jsonb_array_elements(v_etapas) AS e;

  IF v_faltando THEN
    v_resultado := jsonb_build_object(
      'situacao', 'a_confirmar', 'dias_uteis', v_soma, 'folga', 0,
      'texto', 'Prazo a confirmar — falta cadastro de tempo em alguma etapa.',
      'etapas', v_etapas, 'versao_id', NULL, 'regra_indice', NULL);
    IF _gravar THEN
      INSERT INTO public.comercial_politica_avaliacao (tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por)
      VALUES ('prazo', NULL, _referencia_id, NULL, _fatos, v_resultado, auth.uid());
    END IF;
    RETURN v_resultado;
  END IF;

  SELECT * INTO v_versao
    FROM public.comercial_politica_versao
   WHERE tipo = 'prazo' AND situacao = 'publicada'
     AND (vigencia_inicio IS NULL OR vigencia_inicio <= current_date)
     AND (vigencia_fim IS NULL OR vigencia_fim >= current_date)
   ORDER BY publicada_em DESC NULLS LAST, numero DESC
   LIMIT 1;

  IF v_versao.id IS NOT NULL THEN
    SELECT r.regra_indice, r.saidas INTO v_regra, v_saidas
      FROM public.comercial_politica_escolher_regra(v_versao.regras, _fatos) r;
  END IF;

  IF v_saidas IS NOT NULL THEN
    v_folga := COALESCE((v_saidas->>'folga_dias')::integer, 0)
             + round(v_soma * COALESCE((v_saidas->>'folga_pct')::numeric, 0) / 100);
  END IF;

  SELECT COALESCE(sum(folga_dias), 0)::integer INTO v_pico
    FROM public.comercial_periodo_pico
   WHERE ativo AND current_date BETWEEN inicio AND fim;

  v_total := v_soma + v_folga + v_pico;
  v_minimo := COALESCE((v_saidas->>'prazo_minimo_dias')::integer, 0);
  v_limite := public.dias_uteis_somar(current_date, v_total, v_uf);
  v_folga_evento := public.dias_uteis_entre(v_limite, v_data_evento, v_uf);

  v_viabilidade := CASE
    WHEN v_data_evento IS NULL THEN 'sem_data'
    WHEN v_limite <= v_data_evento THEN 'viavel'
    WHEN COALESCE(v_folga_evento, -999) >= -3 THEN 'apertado'
    ELSE 'inviavel' END;

  v_resultado := jsonb_build_object(
    'situacao', CASE WHEN v_versao.id IS NULL THEN 'sem_politica' ELSE 'calculado' END,
    'dias_uteis', v_soma,
    'folga', v_folga + v_pico,
    'total_dias', v_total,
    'data_limite', v_limite,
    'data_evento', v_data_evento,
    'dias_uteis_folga_evento', v_folga_evento,
    'data_limite_aprovacao',
      CASE WHEN v_data_evento IS NULL THEN NULL
           ELSE public.dias_uteis_subtrair(v_data_evento, v_total, v_uf) END,
    'data_limite_despacho',
      CASE WHEN v_data_evento IS NULL OR v_transporte = 0 THEN NULL
           ELSE public.dias_uteis_subtrair(v_data_evento, v_transporte, v_uf) END,
    'viabilidade', v_viabilidade,
    'prazo_minimo', v_minimo,
    'exige_aprovacao', v_viabilidade = 'inviavel'
      OR (v_minimo > 0 AND v_total < v_minimo)
      OR COALESCE((v_saidas->>'exige_aprovacao')::boolean, false),
    'prioridade', COALESCE(v_saidas->>'prioridade', 'normal'),
    'texto', COALESCE(NULLIF(v_saidas->>'texto', ''),
      CASE WHEN v_versao.id IS NULL
        THEN 'Prazo a confirmar a partir da aprovação do pedido e da arte.'
        ELSE 'Prazo calculado a partir da aprovação do pedido e da arte.' END),
    'etapas', v_etapas,
    'versao_id', v_versao.id,
    'regra_indice', v_regra);

  IF _gravar THEN
    INSERT INTO public.comercial_politica_avaliacao (tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por)
    VALUES ('prazo', v_versao.id, _referencia_id, v_regra, _fatos, v_resultado, auth.uid());
  END IF;

  RETURN v_resultado;
END;
$function$
