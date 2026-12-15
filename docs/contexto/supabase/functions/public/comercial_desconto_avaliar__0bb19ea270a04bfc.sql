CREATE OR REPLACE FUNCTION public.comercial_desconto_avaliar(p_quote_id uuid, p_percentual numeric, p_custo_total numeric DEFAULT NULL::numeric, p_valor_original numeric DEFAULT NULL::numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_quote public.quotes;
  v_alcada record;
  v_valor numeric;
  v_desconto numeric;
  v_liquido numeric;
  v_margem_valor numeric;
  v_margem_pct numeric;
  v_abaixo boolean;
BEGIN
  IF p_percentual IS NULL OR p_percentual < 0 OR p_percentual > 100 THEN
    RAISE EXCEPTION 'percentual_invalido: %', p_percentual USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = p_quote_id;
  IF v_quote.id IS NULL THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado: %', p_quote_id USING ERRCODE = 'no_data_found';
  END IF;

  SELECT * INTO v_alcada FROM public.comercial_alcada_vigente(v_quote.created_by);

  v_valor := COALESCE(NULLIF(p_valor_original, 0), public.comercial_orcamento_valor(p_quote_id));
  v_desconto := ROUND(v_valor * p_percentual / 100.0, 2);
  v_liquido := GREATEST(v_valor - v_desconto, 0);

  IF p_custo_total IS NOT NULL AND p_custo_total > 0 THEN
    v_margem_valor := ROUND(v_liquido - p_custo_total, 2);
    v_margem_pct := ROUND(v_margem_valor / NULLIF(v_liquido, 0) * 100.0, 2);
    v_abaixo := v_liquido < (2 * p_custo_total);
  END IF;

  RETURN jsonb_build_object(
    'quote_id', p_quote_id,
    'vendedor_id', v_quote.created_by,
    'alcada_percentual', v_alcada.percentual,
    'alcada_origem', v_alcada.origem,
    'alcada_id', v_alcada.alcada_id,
    'percentual', p_percentual,
    'valor_original', v_valor,
    'valor_desconto', v_desconto,
    'valor_liquido', v_liquido,
    'dentro_da_alcada', p_percentual <= v_alcada.percentual,
    'precisa_aprovacao', p_percentual > v_alcada.percentual,
    'excede_em', GREATEST(p_percentual - v_alcada.percentual, 0),
    'custo_total', p_custo_total,
    'margem_valor', v_margem_valor,
    'margem_percentual', v_margem_pct,
    'abaixo_de_2x_custo', COALESCE(v_abaixo, false),
    'custo_disponivel', p_custo_total IS NOT NULL AND p_custo_total > 0
  );
END;
$function$
