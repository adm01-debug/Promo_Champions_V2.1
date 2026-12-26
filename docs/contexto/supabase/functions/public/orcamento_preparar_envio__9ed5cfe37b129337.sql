CREATE OR REPLACE FUNCTION public.orcamento_preparar_envio(p_quote_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_q      public.quotes%ROWTYPE;
  v_param  record;
  v_abaixo boolean;
  v_teto   date;
BEGIN
  SELECT * INTO v_q FROM public.quotes WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  v_abaixo := COALESCE(v_q.currency, 'BRL') = 'BRL'
              AND COALESCE(v_q.total_value, 0) < v_param.pedido_minimo;

  IF v_q.status = 'draft' AND NOT (v_abaixo AND v_param.pedido_minimo_modo = 'bloquear') THEN
    v_teto := (now() AT TIME ZONE 'America/Sao_Paulo')::date + v_param.validade_dias;
    IF v_q.valid_until IS NULL OR v_q.valid_until > v_teto THEN
      UPDATE public.quotes SET valid_until = v_teto WHERE id = p_quote_id;
      v_q.valid_until := v_teto;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'valid_until', v_q.valid_until,
    'pedido_minimo', v_param.pedido_minimo,
    'abaixo_do_minimo', v_abaixo,
    'bloqueado', v_q.status = 'draft' AND v_abaixo AND v_param.pedido_minimo_modo = 'bloquear'
  );
END;
$function$
