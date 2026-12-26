CREATE OR REPLACE FUNCTION public.alteracao_pedido_cancelar(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  UPDATE public.alteracao_pedido
     SET status = 'cancelada', encerrada_por = auth.uid(), encerrada_em = now()
   WHERE id = p_id AND status IN ('em_aprovacao', 'aguardando_cliente')
     AND auth.uid() IS NOT NULL
     AND (solicitado_por = auth.uid() OR public.pode_aprovar_comercial());
  IF NOT FOUND THEN
    RAISE EXCEPTION '[NAO_CANCELA] So quem pediu ou a gestao comercial cancela, e so antes de valer.'
      USING ERRCODE = 'check_violation';
  END IF;
END;
$function$
