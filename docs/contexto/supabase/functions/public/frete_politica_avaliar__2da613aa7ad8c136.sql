CREATE OR REPLACE FUNCTION public.frete_politica_avaliar(_fatos jsonb, _referencia_id uuid DEFAULT NULL::uuid, _gravar boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_versao public.comercial_politica_versao;
  v_regra integer;
  v_saidas jsonb;
  v_frete numeric := COALESCE((_fatos->>'frete_cotado')::numeric, 0);
  v_venda numeric := COALESCE((_fatos->>'valor_venda')::numeric, 0);
  v_modo text;
  v_teto numeric;
  v_teto_reais numeric;
  v_teto_pct_frete numeric;
  v_teto_pct_venda numeric;
  v_assumido numeric;
  v_cobrado numeric;
  v_acrescimo numeric := 0;
  v_minimo numeric := 0;
  v_resultado jsonb;
  v_confirmar boolean := COALESCE((_fatos->>'faltando_dado')::boolean, false);
BEGIN
  SELECT * INTO v_versao
    FROM public.comercial_politica_versao
   WHERE tipo = 'frete' AND situacao = 'publicada'
     AND (vigencia_inicio IS NULL OR vigencia_inicio <= current_date)
     AND (vigencia_fim IS NULL OR vigencia_fim >= current_date)
   ORDER BY publicada_em DESC NULLS LAST, numero DESC
   LIMIT 1;

  IF v_versao.id IS NULL THEN
    v_resultado := jsonb_build_object(
      'situacao', CASE WHEN v_confirmar THEN 'a_confirmar' ELSE 'a_combinar' END,
      'cobrado', NULL, 'assumido', NULL, 'versao_id', NULL, 'regra_indice', NULL,
      'texto', 'Frete a combinar — nenhuma política de frete publicada.',
      'alerta', NULL, 'exige_aprovacao', false);
    -- Sem regra publicada a resposta também é uma avaliação: entra na trilha.
    IF _gravar THEN
      INSERT INTO public.comercial_politica_avaliacao (
        tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por
      ) VALUES ('frete', NULL, _referencia_id, NULL, _fatos, v_resultado, auth.uid());
    END IF;
    RETURN v_resultado;
  END IF;

  SELECT r.regra_indice, r.saidas INTO v_regra, v_saidas
    FROM public.comercial_politica_escolher_regra(v_versao.regras, _fatos) r;

  IF v_saidas IS NULL THEN
    RAISE EXCEPTION 'politica_de_frete_sem_regra_padrao (versao %)', v_versao.id
      USING ERRCODE = '55000';
  END IF;

  v_modo := COALESCE(v_saidas->>'quem_paga', 'a_combinar');

  IF v_confirmar OR v_modo = 'a_combinar' OR v_frete <= 0 THEN
    v_resultado := jsonb_build_object(
      'situacao', CASE WHEN v_confirmar OR v_frete <= 0 THEN 'a_confirmar' ELSE 'a_combinar' END,
      'cobrado', NULL, 'assumido', NULL,
      'versao_id', v_versao.id, 'regra_indice', v_regra,
      'texto', COALESCE(v_saidas->>'texto', 'Frete a combinar.'),
      'alerta', NULL,
      'exige_aprovacao', COALESCE((v_saidas->>'exige_aprovacao')::boolean, false));
  ELSE
    v_teto_reais := NULLIF(v_saidas->>'teto_reais', '')::numeric;
    v_teto_pct_frete := NULLIF(v_saidas->>'teto_pct_frete', '')::numeric;
    v_teto_pct_venda := NULLIF(v_saidas->>'teto_pct_venda', '')::numeric;

    v_teto := v_frete;
    IF v_teto_reais IS NOT NULL THEN
      v_teto := LEAST(v_teto, v_teto_reais);
    END IF;
    IF v_teto_pct_frete IS NOT NULL THEN
      v_teto := LEAST(v_teto, v_frete * v_teto_pct_frete / 100);
    END IF;
    IF v_teto_pct_venda IS NOT NULL THEN
      v_teto := LEAST(v_teto, v_venda * v_teto_pct_venda / 100);
    END IF;

    v_assumido := CASE v_modo
      WHEN 'cliente' THEN 0
      WHEN 'promo' THEN v_frete
      WHEN 'teto' THEN GREATEST(LEAST(v_frete, v_teto), 0)
      WHEN 'dividido' THEN round(v_frete * COALESCE((v_saidas->>'dividido_pct_promo')::numeric, 50) / 100, 2)
      ELSE 0
    END;

    v_cobrado := GREATEST(v_frete - v_assumido, 0);

    v_acrescimo := COALESCE((v_saidas->>'acrescimo_pct')::numeric, 0) * v_cobrado / 100
                 + COALESCE((v_saidas->>'acrescimo_valor')::numeric, 0);
    v_minimo := COALESCE((v_saidas->>'minimo_cobrado')::numeric, 0);
    IF v_cobrado > 0 THEN
      v_cobrado := GREATEST(v_cobrado + v_acrescimo, v_minimo);
    END IF;
    v_cobrado := round(v_cobrado, COALESCE((v_saidas->>'casas_decimais')::integer, 2));

    v_resultado := jsonb_build_object(
      'situacao', CASE WHEN v_assumido >= v_frete THEN 'promo_paga' ELSE 'cliente_paga' END,
      'frete_cotado', v_frete,
      'cobrado', v_cobrado,
      'assumido', v_assumido,
      'versao_id', v_versao.id,
      'regra_indice', v_regra,
      'quem_paga', v_modo,
      'teto', v_teto,
      'texto', COALESCE(v_saidas->>'texto', ''),
      'alerta', CASE
        WHEN v_venda > 0 AND v_frete >= v_venda * COALESCE((v_saidas->>'alerta_pct_venda')::numeric, 20) / 100
          THEN 'frete_alto_sobre_a_venda'
        WHEN v_saidas->>'alerta_margem_minima' = 'true'
          AND COALESCE((_fatos->>'margem_reais')::numeric, 0) < 0
          THEN 'margem_negativa'
        ELSE NULL END,
      'exige_aprovacao', COALESCE((v_saidas->>'exige_aprovacao')::boolean, false));
  END IF;

  IF _gravar THEN
    INSERT INTO public.comercial_politica_avaliacao (
      tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por
    ) VALUES (
      'frete', v_versao.id, _referencia_id, v_regra, _fatos, v_resultado, auth.uid()
    );
  END IF;

  RETURN v_resultado;
END;
$function$
