CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_cancelar(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  UPDATE public.pedido_envio_parcial
     SET status = 'cancelado', decidido_por = auth.uid(), decidido_em = now()
   WHERE id = p_id AND status = 'pendente' AND solicitado_por = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION '[JA_DECIDIDO] So quem pediu cancela, e so enquanto estiver pendente.'
      USING ERRCODE = 'check_violation';
  END IF;
END;
$function$
