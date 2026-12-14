-- ---------------------------------------------------------------------------
-- Comissao saia a 5% para todo mundo, ignorando a taxa do vendedor (R001)
-- ---------------------------------------------------------------------------
-- POR QUE
-- Quem cria a comissao da venda e private.handle_sale_commissions()
-- (gatilho tr_handle_sale_commissions em public.sales), nao
-- private.auto_create_commission(): esse ultimo esta no gatilho
-- trg_auto_create_commission, que esta DESABILITADO em producao
-- (tgenabled='D'). Corrigir so o desabilitado nao muda nada, por isso a
-- migration mexe nos dois caminhos.
--
-- A funcao ativa resolve a taxa em private.fn_commission_rule_for() e, quando
-- acha NULL, cai num 5% fixo. Medido em producao:
--   commission_rules ................ 0 linhas
--   salesperson_commission_configs .. 0 linhas
--   commissions ..................... 944 linhas, TODAS com percentage = 5.00
--   salespeople.commission_rate ..... 7 vendedores com taxa real (8, 9, 10, 11%)
-- Ou seja: nenhuma comissao jamais usou a taxa cadastrada no vendedor, porque
-- nenhuma das duas funcoes olha salespeople.commission_rate.
--
-- O QUE MUDA
-- A taxa passa a ser resolvida na ordem que o sistema ja tem cadastro para:
--   1. override do mes / regra de comissao (private.fn_commission_rule_for,
--      fonte unica que ja resolve salesperson_commission_configs e
--      commission_rules);
--   2. taxa do vendedor (salespeople.commission_rate);
--   3. 5% apenas como ultimo recurso, quando o vendedor nao tem taxa nenhuma.
-- O sinalizador needs_review/review_reason continua sendo levantado quando a
-- taxa veio do 5% de reserva, para o gestor saber que falta cadastro.
-- Nada de historico e recalculado: as 944 comissoes ja gravadas ficam como
-- estao (o valor pago e decisao do dono).
-- ---------------------------------------------------------------------------

-- 1) Funcao ativa: taxa do vendedor antes do 5% de reserva (closer e SDR).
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
               AND (base_amount IS DISTINCT FROM NEW.amount
                    OR percentage IS DISTINCT FROM v_sdr_rule_percentage
                    OR rule_id IS DISTINCT FROM v_sdr_rule_id
                    OR (v_sdr_review_reason IS NOT NULL AND needs_review = false));
        END IF;
    END IF;
    RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION private.handle_sale_commissions() IS
  'Cria a comissao da venda fechada (closer e SDR) usando a regra do mes, depois a taxa do vendedor (salespeople.commission_rate) e 5% so como ultimo recurso (R001).';

-- 2) Caminho legado (gatilho desabilitado): mesma ordem, para o dia em que for religado.
CREATE OR REPLACE FUNCTION private.auto_create_commission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rule_percentage NUMERIC(5,2);
  v_rule_id UUID;
  v_commission_amount NUMERIC(12,2);
BEGIN
  -- Only trigger on completed sales with a salesperson
  IF NEW.deal_status != 'completed' OR NEW.salesperson_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Skip if commission already exists for this sale
  IF EXISTS (SELECT 1 FROM public.commissions WHERE sale_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  -- Fonte unica de regra: override do mes > regra do vendedor > categoria > valor.
  SELECT r.rule_id, r.percentage
    INTO v_rule_id, v_rule_percentage
    FROM private.fn_commission_rule_for(
      NEW.salesperson_id, NEW.category, NEW.amount,
      COALESCE(NEW.closed_at, NEW.created_at)::date
    ) AS r;

  IF v_rule_percentage IS NULL THEN
    -- Sem regra configurada: vale a taxa cadastrada no vendedor.
    SELECT s.commission_rate INTO v_rule_percentage
      FROM public.salespeople s
     WHERE s.id = NEW.salesperson_id
       AND s.commission_rate IS NOT NULL
       AND s.commission_rate > 0;
    v_rule_id := NULL;
  END IF;

  -- Ultimo recurso: vendedor sem taxa cadastrada.
  IF v_rule_percentage IS NULL THEN
    v_rule_percentage := 5.00;
  END IF;

  v_commission_amount := ROUND(NEW.amount * v_rule_percentage / 100, 2);

  INSERT INTO public.commissions (
    sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status
  ) VALUES (
    NEW.id, NEW.salesperson_id, v_rule_id, NEW.amount, v_rule_percentage, v_commission_amount, 'pending'
  );

  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION private.auto_create_commission() IS
  'Caminho legado (gatilho trg_auto_create_commission desabilitado). Usa a regra do mes, depois a taxa do vendedor e 5% so como ultimo recurso (R001).';