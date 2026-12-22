CREATE OR REPLACE FUNCTION private.fn_provisiona_comissao_do_pedido(p_pedido_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_pedido        public.orders%ROWTYPE;
    v_venda         public.sales%ROWTYPE;
    v_closer        uuid;
    v_base          numeric;
    v_data          date;
    v_rule_id       uuid;
    v_percentual    numeric;
    v_taxa          numeric;
    v_reserva       boolean := FALSE;
    v_is_activation boolean;
    v_motivo        text;
    v_comissao_id   uuid;
    v_sdr           uuid;
    v_sdr_rule      uuid;
    v_sdr_pct       numeric;
BEGIN
    SELECT * INTO v_pedido FROM public.orders WHERE id = p_pedido_id;
    IF v_pedido.id IS NULL OR v_pedido.quote_id IS NULL THEN
        RETURN NULL;
    END IF;
    IF v_pedido.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
        RETURN NULL;
    END IF;

    SELECT s.* INTO v_venda
      FROM public.quotes q
      JOIN public.sales s ON s.id = q.sale_id
     WHERE q.id = v_pedido.quote_id;

    IF v_venda.id IS NULL THEN
        RETURN NULL;
    END IF;

    v_closer := COALESCE(v_venda.closer_id, v_venda.salesperson_id);
    IF v_closer IS NULL THEN
        RETURN NULL;
    END IF;

    v_base := COALESCE(v_pedido.total, v_venda.amount);
    v_data := v_pedido.created_at::date;

    IF v_venda.is_first_sale IS NOT NULL THEN
        v_is_activation := v_venda.is_first_sale;
    ELSIF v_venda.client_id IS NOT NULL THEN
        v_is_activation := private.check_is_first_activation(v_venda.client_id, v_venda.id);
    ELSE
        v_is_activation := TRUE;
    END IF;

    SELECT r.rule_id, r.percentage INTO v_rule_id, v_percentual
      FROM private.fn_commission_rule_for(v_closer, v_venda.category, v_base, v_data) AS r;

    IF v_percentual IS NULL THEN
        SELECT s.commission_rate INTO v_taxa
          FROM public.salespeople s
         WHERE s.id = v_closer AND s.commission_rate > 0;
        v_percentual := v_taxa;
    END IF;

    IF v_percentual IS NULL THEN
        v_percentual := 5.0;
        v_reserva := TRUE;
    END IF;

    IF v_reserva THEN
        v_motivo := 'Sem regra de comissao ativa que case com este pedido'
            || COALESCE(' (categoria "' || v_venda.category || '")', ' (venda sem categoria)')
            || ' - aplicado o percentual de reserva de 5%. Cadastre a regra e recalcule.';
    END IF;

    INSERT INTO public.commissions (
        sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount,
        status, is_first_sale, needs_review, review_reason, pedido_id, fica_firme_em
    ) VALUES (
        v_venda.id, v_closer, v_rule_id, v_base, v_percentual,
        round(v_base * v_percentual / 100, 2),
        'pending', v_is_activation, v_reserva, v_motivo,
        v_pedido.id, v_pedido.created_at + interval '15 days'
    )
    ON CONFLICT (sale_id, salesperson_id) DO NOTHING
    RETURNING id INTO v_comissao_id;

    -- Provisão que nasceu no fechamento da venda ganha o pedido e o prazo.
    UPDATE public.commissions
       SET pedido_id = v_pedido.id,
           fica_firme_em = v_pedido.created_at + interval '15 days'
     WHERE sale_id = v_venda.id
       AND status IN ('pending', 'approved')
       AND (pedido_id IS NULL OR fica_firme_em IS NULL);

    -- SDR de ativação recebe a dele, com a regra resolvida para o SDR.
    IF v_is_activation AND v_venda.sdr_id IS NOT NULL AND v_venda.sdr_id <> v_closer THEN
        v_sdr := v_venda.sdr_id;
        SELECT r.rule_id, r.percentage INTO v_sdr_rule, v_sdr_pct
          FROM private.fn_commission_rule_for(v_sdr, v_venda.category, v_base, v_data) AS r;
        IF v_sdr_pct IS NULL THEN
            SELECT s.commission_rate INTO v_taxa
              FROM public.salespeople s
             WHERE s.id = v_sdr AND s.commission_rate > 0;
            v_sdr_pct := v_taxa;
        END IF;
        IF v_sdr_pct IS NULL THEN
            v_sdr_pct := 5.0;
        END IF;

        INSERT INTO public.commissions (
            sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount,
            status, is_first_sale, needs_review, review_reason, pedido_id, fica_firme_em
        ) VALUES (
            v_venda.id, v_sdr, v_sdr_rule, v_base, v_sdr_pct,
            round(v_base * v_sdr_pct / 100, 2),
            'pending', TRUE, v_sdr_pct IS NULL, NULL,
            v_pedido.id, v_pedido.created_at + interval '15 days'
        )
        ON CONFLICT (sale_id, salesperson_id) DO NOTHING;
    END IF;

    RETURN COALESCE(v_comissao_id, v_pedido.id);
END;
$function$
