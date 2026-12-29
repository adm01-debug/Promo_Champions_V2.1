CREATE OR REPLACE FUNCTION public.pedido_cancelamento_desistir(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  UPDATE private.pedido_cancelamento
     SET status = 'desistido', decidido_por = auth.uid(), decidido_em = now()
   WHERE id = p_id AND status = 'aguardando_decisao' AND auth.uid() IS NOT NULL
     AND (solicitado_por = auth.uid() OR public.pode_aprovar_comercial());
  IF NOT FOUND THEN
    RAISE EXCEPTION '[NAO_DESISTE] Só quem pediu ou a gestão desiste, e só antes da decisão.' USING ERRCODE = '22023';
  END IF;
END;
$function$
