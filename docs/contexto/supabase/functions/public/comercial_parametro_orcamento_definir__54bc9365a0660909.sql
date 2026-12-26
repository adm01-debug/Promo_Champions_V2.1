CREATE OR REPLACE FUNCTION public.comercial_parametro_orcamento_definir(p_validade_dias integer, p_pedido_minimo numeric, p_pedido_minimo_modo text, p_motivo text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.comercial_parametro_orcamento
    (validade_dias, pedido_minimo, pedido_minimo_modo, motivo, criado_por)
  VALUES (p_validade_dias, p_pedido_minimo, p_pedido_minimo_modo,
          NULLIF(btrim(COALESCE(p_motivo, '')), ''), auth.uid());
END;
$function$
