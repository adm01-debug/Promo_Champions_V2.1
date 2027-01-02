CREATE OR REPLACE FUNCTION public.orcamento_preparar_envio(p_quote_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_q         public.quotes%ROWTYPE;
  v_param     record;
  v_valor     numeric;
  v_abaixo    boolean;
  v_bloqueado boolean;
  v_hoje      date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_teto      date;
BEGIN
  SELECT * INTO v_q FROM public.quotes WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  v_valor := private.valor_em_reais(v_q.total_value, v_q.currency, v_q.exchange_rate);
  v_abaixo := v_valor < v_param.pedido_minimo;
  v_bloqueado := v_abaixo
                 AND v_param.pedido_minimo_modo = 'bloquear'
                 AND NOT private.pedido_minimo_liberado(p_quote_id, v_valor);

  IF v_q.status IN ('draft', 'expired', 'rejected') AND NOT v_bloqueado THEN
    v_teto := v_hoje + v_param.validade_dias;
    IF v_q.valid_until IS NULL OR v_q.valid_until > v_teto OR v_q.valid_until < v_hoje THEN
      UPDATE public.quotes SET valid_until = v_teto WHERE id = p_quote_id;
      v_q.valid_until := v_teto;
    END IF;
  END IF;

  IF v_bloqueado THEN
    PERFORM private.pedido_minimo_solicitar(p_quote_id);
  END IF;

  RETURN jsonb_build_object(
    'valid_until', v_q.valid_until,
    'pedido_minimo', v_param.pedido_minimo,
    'abaixo_do_minimo', v_abaixo,
    'bloqueado', v_bloqueado
  );
END;
$function$
