CREATE OR REPLACE FUNCTION public.pedido_cancelamento_decidir(p_id uuid, p_aprovar boolean, p_observacao text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  c         private.pedido_cancelamento%ROWTYPE;
  o         public.orders%ROWTYPE;
  v_obs     text := left(NULLIF(btrim(COALESCE(p_observacao, '')), ''), 1000);
  v_direcao boolean;
  v_gestao  boolean;
  v_compra  text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada.' USING ERRCODE = '42501';
  END IF;
  v_direcao := private.e_da_direcao(v_uid);
  v_gestao := public.pode_aprovar_comercial();
  -- O pedido primeiro, na mesma ordem de quem pede: em ordem trocada uma trava prende a outra.
  SELECT x.* INTO o FROM public.orders x
   WHERE x.id = (SELECT y.order_id FROM private.pedido_cancelamento y WHERE y.id = p_id) FOR UPDATE;
  SELECT * INTO c FROM private.pedido_cancelamento WHERE id = p_id FOR UPDATE;
  IF c.id IS NULL OR NOT (v_gestao OR v_direcao) THEN
    RAISE EXCEPTION '[NAO_ENCONTRADO] Cancelamento não encontrado, ou você não decide cancelamento.' USING ERRCODE = 'PT404';
  END IF;
  IF p_aprovar IS NULL THEN
    RAISE EXCEPTION '[DECISAO_INVALIDA] Aprove ou recuse.' USING ERRCODE = '22023';
  END IF;
  IF c.status <> 'aguardando_decisao' THEN
    RAISE EXCEPTION '[JA_DECIDIDO] Este cancelamento já foi encerrado.' USING ERRCODE = '22023';
  END IF;
  IF c.solicitado_por = v_uid THEN
    RAISE EXCEPTION '[NAO_DECIDE_O_PROPRIO] Quem pediu o cancelamento não decide.' USING ERRCODE = '42501';
  END IF;

  -- A resposta de Compras pode mudar entre o pedido e a decisao. So muda para pior: compra nao se desfaz aqui.
  IF p_aprovar THEN
    v_compra := private.pedido_material_comprado(o.id);
    IF v_compra <> c.material_comprado AND c.material_comprado <> 'sim' AND v_compra <> 'nao' THEN
      UPDATE private.pedido_cancelamento SET material_comprado = v_compra WHERE id = p_id;
      -- O destino do sinal mudou: quem ia aprovar leu outra coisa na tela, mesmo que tambem seja da direcao.
      IF c.material_comprado = 'nao' THEN
        PERFORM private.pedido_cancelamento_chamar(p_id);
        RETURN 'passou_para_a_direcao';
      END IF;
      c.material_comprado := v_compra;
    END IF;
  END IF;
  IF c.material_comprado <> 'nao' AND NOT v_direcao THEN
    RAISE EXCEPTION '[SO_A_DIRECAO] O material já foi comprado, ou Compras não confirmou: só a direção decide.' USING ERRCODE = '42501';
  ELSIF c.material_comprado = 'nao' AND NOT v_gestao THEN
    RAISE EXCEPTION '[SO_A_GESTAO] Antes da compra, quem decide é a gestão comercial.' USING ERRCODE = '42501';
  END IF;

  IF NOT p_aprovar THEN
    IF v_obs IS NULL THEN
      RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que recusou.' USING ERRCODE = '22023';
    END IF;
    UPDATE private.pedido_cancelamento SET status = 'recusado', decidido_por = v_uid, decidido_em = now(), observacao = v_obs WHERE id = p_id;
    PERFORM private.pedido_cancelamento_avisar(ARRAY[c.solicitado_por], o.id, 'Cancelamento recusado: o pedido continua', v_obs);
    RETURN 'recusado';
  END IF;

  IF o.status NOT IN ('pending', 'confirmed', 'preparing') THEN
    RAISE EXCEPTION '[JA_DESPACHADO] O pedido foi despachado ou encerrado enquanto esperava a decisão. Recuse este cancelamento.' USING ERRCODE = '22023';
  END IF;
  PERFORM private.pedido_cancelamento_efetivar(p_id, v_uid, v_obs);
  RETURN 'aprovado';
END;
$function$
