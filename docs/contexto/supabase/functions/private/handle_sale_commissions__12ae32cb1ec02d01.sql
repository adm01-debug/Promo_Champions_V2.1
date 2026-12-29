CREATE OR REPLACE FUNCTION private.handle_sale_commissions()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_activation BOOLEAN;
    v_sdr_commission NUMERIC := 0;
    v_closer_commission NUMERIC := 0;
    v_rule_percentage NUMERIC;
    v_rule_id UUID;
    v_taxa_do_vendedor NUMERIC;
    v_taxa_de_reserva BOOLEAN := FALSE;
    v_sdr_rule_percentage NUMERIC;
    v_sdr_rule_id UUID;
    v_target_closer_id UUID;
    v_review_reason TEXT;
    v_sdr_review_reason TEXT;
    v_reason_prefix TEXT := 'Sem regra de comissao ativa que case com esta venda';
    -- O administrador so tira a marca: a comissao que ja existe fica com o valor que tinha.
    v_em_correcao BOOLEAN := private.marca_de_teste_em_correcao();
BEGIN
    IF (
        (TG_OP = 'UPDATE' AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed') AND (OLD.status NOT IN ('completed', 'won') AND OLD.deal_status != 'completed'))
        OR
        (TG_OP = 'INSERT' AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed'))
        OR
        -- Venda ja ganha que deixa de ser teste: a comissao nasce agora.
        (TG_OP = 'UPDATE' AND OLD.eh_teste AND NOT NEW.eh_teste AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed'))
    ) THEN
        v_target_closer_id := COALESCE(NEW.closer_id, NEW.salesperson_id);

        IF v_target_closer_id IS NULL THEN
            RETURN NEW;
        END IF;

        IF NEW.is_first_sale IS NOT NULL THEN
            v_is_activation := NEW.is_first_sale;
        ELSE
            IF NEW.client_id IS NOT NULL THEN
                v_is_activation := private.check_is_first_activation(NEW.client_id, NEW.id);
            ELSE
                v_is_activation := TRUE;
            END IF;
        END IF;

        -- Regra do closer: especifica do vendedor > categoria > faixa > global.
        -- Faixa: amount dentro de [min_amount, max_amount] quando definidos.
        -- Etapa 042: a resolucao de regra fica numa funcao so (ordem do vendedor >
        -- categoria > faixa > prioridade > global, com NULLS LAST). A etapa 100
        -- manteve a sinalizacao abaixo; esta migration reconcilia as duas.
        -- Etapa 120: a taxa mensal por vendedor (salesperson_commission_configs)
        -- entra como override dentro da funcao, vencendo as regras genericas.
        SELECT r.rule_id, r.percentage INTO v_rule_id, v_rule_percentage
        FROM private.fn_commission_rule_for(
          v_target_closer_id, NEW.category, NEW.amount,
          COALESCE(NEW.closed_at, NEW.created_at)::date
        ) AS r;

        -- R001: sem regra configurada, vale a taxa cadastrada no vendedor.
        IF v_rule_percentage IS NULL THEN
            SELECT s.commission_rate INTO v_taxa_do_vendedor
              FROM public.salespeople s
             WHERE s.id = v_target_closer_id
               AND s.commission_rate IS NOT NULL
               AND s.commission_rate > 0;
            v_rule_percentage := v_taxa_do_vendedor;
        END IF;

        IF v_rule_percentage IS NULL THEN
            v_rule_percentage := 5.0;
            v_taxa_de_reserva := TRUE;
        END IF;

        -- Etapa 100: so o percentual de reserva de 5% vai sinalizado para o
        -- gestor. R001: regra cadastrada ou taxa do vendedor nao pede revisao.
        IF v_taxa_de_reserva THEN
            v_review_reason := v_reason_prefix
                || COALESCE(' (categoria "' || NEW.category || '")', ' (venda sem categoria)')
                || ' - aplicado o percentual de reserva de 5%. Cadastre a regra e recalcule.';
        END IF;

        v_closer_commission := (NEW.amount * v_rule_percentage / 100);

        INSERT INTO public.commissions (
            sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status, is_first_sale,
            needs_review, review_reason
        ) VALUES (
            NEW.id, v_target_closer_id, v_rule_id, NEW.amount, v_rule_percentage, v_closer_commission, 'pending', v_is_activation,
            v_review_reason IS NOT NULL, v_review_reason
        )
        ON CONFLICT (sale_id, salesperson_id) DO NOTHING;

        -- Reabertura + refechamento: recalcula o que ainda nao foi pago nem cancelado.
        -- `needs_review` so sobe (nunca e limpo por aqui): o flag da etapa 068
        -- pode ter sido posto por outro motivo e nao cabe a este trigger apaga-lo.
        UPDATE public.commissions
           SET rule_id = v_rule_id,
               base_amount = NEW.amount,
               percentage = v_rule_percentage,
               commission_amount = v_closer_commission,
               is_first_sale = v_is_activation,
               needs_review = (needs_review OR v_review_reason IS NOT NULL),
               review_reason = COALESCE(v_review_reason, review_reason)
         WHERE sale_id = NEW.id
           AND salesperson_id = v_target_closer_id
           AND status IN ('pending', 'approved')
           AND NOT v_em_correcao
           AND (base_amount IS DISTINCT FROM NEW.amount
                OR percentage IS DISTINCT FROM v_rule_percentage
                OR rule_id IS DISTINCT FROM v_rule_id
                OR is_first_sale IS DISTINCT FROM v_is_activation
                OR (v_review_reason IS NOT NULL AND needs_review = false));

        -- Comissao do SDR na ativacao: regra resolvida para o SDR, nao a do closer.
        IF v_is_activation AND NEW.sdr_id IS NOT NULL AND NEW.sdr_id != v_target_closer_id THEN
            v_taxa_do_vendedor := NULL;
            v_taxa_de_reserva := FALSE;

            SELECT r.rule_id, r.percentage INTO v_sdr_rule_id, v_sdr_rule_percentage
            FROM private.fn_commission_rule_for(
              NEW.sdr_id, NEW.category, NEW.amount,
              COALESCE(NEW.closed_at, NEW.created_at)::date
            ) AS r;

            -- R001: mesma ordem para o SDR.
            IF v_sdr_rule_percentage IS NULL THEN
                SELECT s.commission_rate INTO v_taxa_do_vendedor
                  FROM public.salespeople s
                 WHERE s.id = NEW.sdr_id
                   AND s.commission_rate IS NOT NULL
                   AND s.commission_rate > 0;
                v_sdr_rule_percentage := v_taxa_do_vendedor;
            END IF;

            IF v_sdr_rule_percentage IS NULL THEN
                v_sdr_rule_percentage := 5.0;
                v_taxa_de_reserva := TRUE;
            END IF;

            IF v_taxa_de_reserva THEN
                v_sdr_review_reason := v_reason_prefix
                    || ' para o SDR'
                    || COALESCE(' (categoria "' || NEW.category || '")', ' (venda sem categoria)')
                    || ' - aplicado o percentual de reserva de 5%. Cadastre a regra e recalcule.';
            END IF;

            v_sdr_commission := (NEW.amount * v_sdr_rule_percentage / 100);

            INSERT INTO public.commissions (
                sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status, is_first_sale,
                needs_review, review_reason
            ) VALUES (
                NEW.id, NEW.sdr_id, v_sdr_rule_id, NEW.amount, v_sdr_rule_percentage, v_sdr_commission, 'pending', TRUE,
                v_sdr_review_reason IS NOT NULL, v_sdr_review_reason
            )
            ON CONFLICT (sale_id, salesperson_id) DO NOTHING;

            UPDATE public.commissions
               SET rule_id = v_sdr_rule_id,
                   base_amount = NEW.amount,
                   percentage = v_sdr_rule_percentage,
                   commission_amount = v_sdr_commission,
                   needs_review = (needs_review OR v_sdr_review_reason IS NOT NULL),
                   review_reason = COALESCE(v_sdr_review_reason, review_reason)
             WHERE sale_id = NEW.id
               AND salesperson_id = NEW.sdr_id
               AND status IN ('pending', 'approved')
               AND NOT v_em_correcao
               AND (base_amount IS DISTINCT FROM NEW.amount
                    OR percentage IS DISTINCT FROM v_sdr_rule_percentage
                    OR rule_id IS DISTINCT FROM v_sdr_rule_id
                    OR (v_sdr_review_reason IS NOT NULL AND needs_review = false));
        END IF;
    END IF;
    RETURN NEW;
END;
$function$
