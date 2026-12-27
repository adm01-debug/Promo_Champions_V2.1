CREATE OR REPLACE FUNCTION public.alteracao_pedido_decidir(p_id uuid, p_area text, p_aprovar boolean, p_observacao text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_a   public.alteracao_pedido%ROWTYPE;
  v_obs text := NULLIF(btrim(COALESCE(p_observacao, '')), '');
  v_status text := 'em_aprovacao';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_area IS NULL OR NOT (p_area = ANY (private.alteracao_pedido_areas_de(v_uid))) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  IF p_aprovar IS NULL THEN
    RAISE EXCEPTION 'decisao_invalida' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_a FROM public.alteracao_pedido WHERE id = p_id FOR UPDATE;
  IF v_a.id IS NULL OR v_a.status <> 'em_aprovacao' THEN
    RAISE EXCEPTION '[JA_DECIDIDA] Esta alteracao nao esta mais aguardando aprovacao interna.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_a.solicitado_por = v_uid THEN
    RAISE EXCEPTION '[NAO_DECIDE_A_PROPRIA] Quem pediu a alteracao nao pode aprovar.' USING ERRCODE = '42501';
  END IF;
  IF p_aprovar AND now() > v_a.prazo_em
     AND (SELECT v.alteracao_aprovacao_modo FROM public.comercial_parametro_orcamento_vigente() v) = 'bloquear' THEN
    RAISE EXCEPTION '[PRAZO_VENCIDO] O prazo desta aprovacao passou. Recuse, ou peca que a alteracao seja refeita.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF NOT p_aprovar AND v_obs IS NULL THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que recusou.' USING ERRCODE = 'check_violation';
  END IF;
  BEGIN
    INSERT INTO public.alteracao_pedido_decisao (alteracao_id, area, aprovador, aprovou, observacao)
    VALUES (p_id, p_area, v_uid, p_aprovar, v_obs);
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION '[JA_DECIDIU] Esta area ja decidiu, ou voce ja decidiu por outra area: cada aprovacao e de uma pessoa.'
      USING ERRCODE = 'unique_violation';
  END;

  IF NOT p_aprovar THEN
    v_status := 'recusada';
    UPDATE public.alteracao_pedido SET status = v_status, encerrada_por = v_uid, encerrada_em = now() WHERE id = p_id;
  ELSIF (SELECT count(*) FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = p_id AND d.aprovou) = 4 THEN
    v_status := 'aguardando_cliente';
    UPDATE public.alteracao_pedido SET status = v_status, aprovada_em = now() WHERE id = p_id;
  END IF;

  IF v_status <> 'em_aprovacao' THEN
    PERFORM private.alteracao_pedido_avisar(ARRAY[v_a.solicitado_por], v_a.order_id,
      CASE v_status WHEN 'recusada' THEN 'Alteracao de pedido recusada'
                    ELSE 'Alteracao aprovada: falta a aprovacao do cliente' END, v_obs);
  END IF;
  RETURN v_status;
END;
$function$
