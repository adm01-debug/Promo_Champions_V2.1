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
    v_sdr_rule_percentage NUMERIC;
    v_sdr_rule_id UUID;
    v_target_closer_id UUID;
BEGIN
    IF (
        (TG_OP = 'UPDATE' AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed') AND (OLD.status NOT IN ('completed', 'won') AND OLD.deal_status != 'completed'))
        OR
        (TG_OP = 'INSERT' AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed'))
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
        SELECT id, percentage INTO v_rule_id, v_rule_percentage
        FROM public.commission_rules
        WHERE is_active = true
          AND (salesperson_id = v_target_closer_id OR salesperson_id IS NULL)
          AND (category IS NULL OR category = NEW.category)
          AND NEW.amount >= COALESCE(min_amount, 0)
          AND (max_amount IS NULL OR NEW.amount <= max_amount)
        ORDER BY
          (salesperson_id = v_target_closer_id) DESC,
          (category IS NOT NULL) DESC,
          priority DESC
        LIMIT 1;

        IF v_rule_percentage IS NULL THEN v_rule_percentage := 5.0; END IF;

        v_closer_commission := (NEW.amount * v_rule_percentage / 100);

        INSERT INTO public.commissions (
            sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status, is_first_sale
        ) VALUES (
            NEW.id, v_target_closer_id, v_rule_id, NEW.amount, v_rule_percentage, v_closer_commission, 'pending', v_is_activation
        )
        ON CONFLICT (sale_id, salesperson_id) DO NOTHING;

        -- Reabertura + refechamento: recalcula o que ainda nao foi pago nem cancelado.
        UPDATE public.commissions
           SET rule_id = v_rule_id,
               base_amount = NEW.amount,
               percentage = v_rule_percentage,
               commission_amount = v_closer_commission,
               is_first_sale = v_is_activation
         WHERE sale_id = NEW.id
           AND salesperson_id = v_target_closer_id
           AND status IN ('pending', 'approved')
           AND (base_amount IS DISTINCT FROM NEW.amount
                OR percentage IS DISTINCT FROM v_rule_percentage
                OR rule_id IS DISTINCT FROM v_rule_id
                OR is_first_sale IS DISTINCT FROM v_is_activation);

        -- Comissao do SDR na ativacao: regra resolvida para o SDR, nao a do closer.
        IF v_is_activation AND NEW.sdr_id IS NOT NULL AND NEW.sdr_id != v_target_closer_id THEN
            SELECT id, percentage INTO v_sdr_rule_id, v_sdr_rule_percentage
            FROM public.commission_rules
            WHERE is_active = true
              AND (salesperson_id = NEW.sdr_id OR salesperson_id IS NULL)
              AND (category IS NULL OR category = NEW.category)
              AND NEW.amount >= COALESCE(min_amount, 0)
              AND (max_amount IS NULL OR NEW.amount <= max_amount)
            ORDER BY
              (salesperson_id = NEW.sdr_id) DESC,
              (category IS NOT NULL) DESC,
              priority DESC
            LIMIT 1;

            IF v_sdr_rule_percentage IS NULL THEN v_sdr_rule_percentage := 5.0; END IF;

            v_sdr_commission := (NEW.amount * v_sdr_rule_percentage / 100);

            INSERT INTO public.commissions (
                sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status, is_first_sale
            ) VALUES (
                NEW.id, NEW.sdr_id, v_sdr_rule_id, NEW.amount, v_sdr_rule_percentage, v_sdr_commission, 'pending', TRUE
            )
            ON CONFLICT (sale_id, salesperson_id) DO NOTHING;

            UPDATE public.commissions
               SET rule_id = v_sdr_rule_id,
                   base_amount = NEW.amount,
                   percentage = v_sdr_rule_percentage,
                   commission_amount = v_sdr_commission
             WHERE sale_id = NEW.id
               AND salesperson_id = NEW.sdr_id
               AND status IN ('pending', 'approved')
               AND (base_amount IS DISTINCT FROM NEW.amount
                    OR percentage IS DISTINCT FROM v_sdr_rule_percentage
                    OR rule_id IS DISTINCT FROM v_sdr_rule_id);
        END IF;
    END IF;
    RETURN NEW;
END;
$function$
