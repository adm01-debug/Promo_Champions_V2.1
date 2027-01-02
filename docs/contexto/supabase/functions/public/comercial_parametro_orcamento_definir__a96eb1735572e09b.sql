CREATE OR REPLACE FUNCTION public.comercial_parametro_orcamento_definir(p_validade_dias integer, p_pedido_minimo numeric, p_pedido_minimo_modo text, p_motivo text DEFAULT NULL::text, p_alteracao_aprovacao_horas integer DEFAULT NULL::integer, p_alteracao_aprovacao_modo text DEFAULT NULL::text)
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
  IF p_pedido_minimo_modo = 'bloquear'
     AND NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.role::text IN ('coordenador_comercial', 'coordenador_financeiro')) THEN
    RAISE EXCEPTION '[SEM_QUEM_DECIDA] Antes de barrar, de o papel de Coordenador Comercial ou de Coordenacao do Financeiro a alguem.'
      USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO public.comercial_parametro_orcamento
    (validade_dias, pedido_minimo, pedido_minimo_modo, motivo, criado_por,
     alteracao_aprovacao_horas, alteracao_aprovacao_modo)
  SELECT p_validade_dias, p_pedido_minimo, p_pedido_minimo_modo,
         NULLIF(btrim(COALESCE(p_motivo, '')), ''), auth.uid(),
         COALESCE(p_alteracao_aprovacao_horas, v.alteracao_aprovacao_horas, 4),
         COALESCE(p_alteracao_aprovacao_modo, v.alteracao_aprovacao_modo, 'avisar')
    FROM (SELECT 1) um
    LEFT JOIN public.comercial_parametro_orcamento_vigente() v ON true;
END;
$function$
