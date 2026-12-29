CREATE OR REPLACE FUNCTION private.fn_comissao_motivo_de_nao_firmar(p_comissao_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_c       public.commissions%ROWTYPE;
    v_venda   public.sales%ROWTYPE;
    v_pedido  public.orders%ROWTYPE;
    v_quote   public.quotes%ROWTYPE;
    v_email   text;
    v_tem_compra boolean;
BEGIN
    SELECT * INTO v_c FROM public.commissions WHERE id = p_comissao_id;
    IF v_c.id IS NULL THEN RETURN 'comissao_ausente'; END IF;
    IF v_c.firme_em IS NOT NULL THEN RETURN 'ja_firme'; END IF;
    IF v_c.eh_teste THEN RETURN 'comissao_de_teste'; END IF;

    -- Trava de dado: sem pedido não houve formalização, logo não há provisão.
    IF v_c.pedido_id IS NULL THEN RETURN 'sem_pedido'; END IF;

    SELECT * INTO v_pedido FROM public.orders WHERE id = v_c.pedido_id;
    IF v_pedido.id IS NULL THEN RETURN 'sem_pedido'; END IF;
    IF v_pedido.status = 'cancelled' THEN RETURN 'pedido_cancelado'; END IF;
    IF v_pedido.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
        RETURN 'pedido_nao_formalizado';
    END IF;

    SELECT * INTO v_venda FROM public.sales WHERE id = v_c.sale_id;
    IF v_venda.id IS NULL THEN RETURN 'venda_ausente'; END IF;
    IF v_venda.status IN ('cancelled', 'lost') OR v_venda.deal_status::text IN ('lost', 'cancelled') THEN
        RETURN 'venda_cancelada';
    END IF;

    -- Trava 1: percentual definido. Provisão de reserva (5%) nunca vira firme.
    IF COALESCE(v_c.needs_review, false) THEN RETURN 'revisao_pendente'; END IF;

    SELECT * INTO v_quote FROM public.quotes WHERE id = v_pedido.quote_id;

    -- Trava 2: formalização por e-mail corporativo de contato que já existia.
    v_email := COALESCE(v_quote.client_email, (SELECT c.email FROM public.clients c WHERE c.id = v_pedido.client_id));
    IF NOT private.fn_email_corporativo(v_email) THEN RETURN 'sem_email_corporativo'; END IF;
    IF v_pedido.client_id IS NULL THEN RETURN 'cliente_nao_identificado'; END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.clients c
         WHERE c.id = v_pedido.client_id AND c.created_at < v_pedido.created_at
    ) THEN
        RETURN 'cliente_novo_na_formalizacao';
    END IF;

    -- Trava 3: pedido aprovado pelo Financeiro (crédito decidido ou não aplicável).
    IF COALESCE(v_pedido.credit_status, 'nao_aplicavel') NOT IN ('aprovado', 'nao_aplicavel') THEN
        RETURN 'aguardando_financeiro';
    END IF;

    -- Trava 4: compra ou NF até o 15º dia. Sem nenhuma das duas, alerta em vez de firmar.
    v_tem_compra := v_pedido.status IN ('preparing', 'shipped', 'delivered')
        OR EXISTS (
            SELECT 1 FROM public.supply_outbox so
             WHERE so.order_id = v_pedido.id AND so.delivered_at IS NOT NULL
        );
    IF NOT v_tem_compra THEN RETURN 'sem_compra_ou_nf'; END IF;

    RETURN NULL;
END;
$function$
