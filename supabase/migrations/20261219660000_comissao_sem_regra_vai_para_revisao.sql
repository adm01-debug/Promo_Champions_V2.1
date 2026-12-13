-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261219660000'
-- name='20261219660000_comissao_sem_regra_vai_para_revisao', com
-- `statements` NULL (texto original da migration não ficou gravado). Este
-- arquivo documenta o estado atual via introspecção do catálogo
-- (pg_get_functiondef, pg_get_triggerdef, medidos em 2026-12-13), não foi
-- possível recuperar o DDL textual original.
--
-- OBJETOS IDENTIFICADOS (nenhum valor de status novo foi criado — não existe
-- status 'revisao' em public.commissions; a constraint commissions_status_check
-- continua restrita a pending/approved/paid/cancelled. "Vai para revisão" é
-- o flag needs_review=true + review_reason preenchido, somado pela app/gestor,
-- nunca zerado por estes triggers):
--
--   (a) private.fn_commission_rule_for — resolve a regra de comissão
--       aplicável (override mensal do vendedor > regra do vendedor+categoria
--       > faixa de valor > prioridade > global). Quando nenhuma linha casa,
--       devolve rule_id NULL.
--
--   (b) private.handle_sale_commissions (trigger tr_handle_sale_commissions
--       em public.sales) — ao fechar a venda, chama (a); se vier rule_id
--       NULL, usa o percentual de reserva de 5% e grava a comissão com
--       needs_review=true e review_reason explicando a falta de regra, em vez
--       de aplicar o percentual em silêncio. Mesma lógica para a comissão do
--       SDR na ativação.
--
--   (c) private.flag_commission_for_review (trigger
--       trg_flag_commission_for_review em public.sales) — sinaliza
--       needs_review=true quando uma comissão já criada tem a venda alterada
--       depois (soft delete, mudança de status ou de valor), exceto no
--       instante do primeiro fechamento (que (b) já cobre).
CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(p_salesperson_id uuid, p_category text DEFAULT NULL::text, p_amount numeric DEFAULT 0, p_month date DEFAULT NULL::date)
 RETURNS TABLE(rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH cfg AS (
    -- Etapa 120: taxa fixada pelo gestor para este vendedor neste mes. `p_month`
    -- NULL (a UI nao manda data) significa mes corrente. Vale como override.
    SELECT c.rate
    FROM public.salesperson_commission_configs c
    WHERE c.salesperson_id = p_salesperson_id
      AND c.month = date_trunc('month', COALESCE(p_month, now()))::date
    LIMIT 1
  ), regra AS (
    -- Mesma ordem de 20261013130000: regra do vendedor > match de categoria >
    -- faixa de valor > prioridade > global. Uma copia a menos no codigo.
    SELECT r.id, r.percentage
    FROM public.commission_rules r
    WHERE r.is_active = true
      AND (r.salesperson_id = p_salesperson_id OR r.salesperson_id IS NULL)
      AND (r.category IS NULL OR r.category = p_category)
      -- Sem COALESCE no valor de proposito: e a mesma expressao do trigger
      -- original (`NEW.amount >= COALESCE(min_amount, 0)`), entao amount NULL
      -- continua nao casando faixa nenhuma.
      AND p_amount >= COALESCE(r.min_amount, 0)
      AND (r.max_amount IS NULL OR p_amount <= r.max_amount)
    ORDER BY
      -- NULLS LAST e obrigatorio: `salesperson_id = p_salesperson_id` devolve NULL
      -- para regra global, e o DESC do formato antigo punha NULL primeiro.
      (r.salesperson_id = p_salesperson_id) DESC NULLS LAST,
      (r.category IS NOT NULL) DESC,
      r.priority DESC
    LIMIT 1
  )
  SELECT NULL::uuid, cfg.rate FROM cfg
  UNION ALL
  SELECT regra.id, regra.percentage FROM regra WHERE NOT EXISTS (SELECT 1 FROM cfg);
$function$;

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

        IF v_rule_percentage IS NULL THEN v_rule_percentage := 5.0; END IF;

        -- Etapa 100: sem regra, o percentual de reserva continua sendo pago,
        -- mas o caso vai sinalizado para o gestor em vez de passar em silencio.
        IF v_rule_id IS NULL THEN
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
            SELECT r.rule_id, r.percentage INTO v_sdr_rule_id, v_sdr_rule_percentage
            FROM private.fn_commission_rule_for(
              NEW.sdr_id, NEW.category, NEW.amount,
              COALESCE(NEW.closed_at, NEW.created_at)::date
            ) AS r;

            IF v_sdr_rule_percentage IS NULL THEN v_sdr_rule_percentage := 5.0; END IF;

            IF v_sdr_rule_id IS NULL THEN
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

CREATE OR REPLACE FUNCTION private.flag_commission_for_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_reason text;
  v_is_first_close boolean;
BEGIN
  -- Evento de primeiro fechamento: handle_sale_commissions ainda vai criar
  -- a comissao nesta mesma transacao (ou ja criou, se o trigger dele correu
  -- antes pela ordem alfabetica) — nao sinalizar o nascimento da comissao
  -- como se fosse uma revisao necessaria.
  -- Mesma expressao de private.handle_sale_commissions() (etapa 067), de
  -- proposito: precisa concordar bit a bit com a condicao que cria a
  -- comissao, inclusive o NULL-propagation quando deal_status ainda nao
  -- existe (venda pre-etapa que nao tenha a coluna GENERATED populada).
  v_is_first_close := COALESCE(
    (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed')
    AND (OLD.status NOT IN ('completed', 'won') AND OLD.deal_status != 'completed'),
    false
  );

  IF v_is_first_close THEN
    RETURN NEW;
  END IF;

  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at AND NEW.deleted_at IS NOT NULL THEN
    v_reason := 'Venda excluída (soft delete) em ' || to_char(NEW.deleted_at, 'DD/MM/YYYY HH24:MI');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    v_reason := 'Status da venda mudou de "' || OLD.status || '" para "' || NEW.status || '"';
  ELSIF NEW.amount IS DISTINCT FROM OLD.amount THEN
    v_reason := 'Valor da venda mudou de ' || OLD.amount::text || ' para ' || NEW.amount::text;
  END IF;

  IF v_reason IS NOT NULL THEN
    UPDATE public.commissions
       SET needs_review = true,
           review_reason = v_reason
     WHERE sale_id = NEW.id
       AND status IN ('pending', 'approved');
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS tr_handle_sale_commissions ON public.sales;
CREATE TRIGGER tr_handle_sale_commissions
  AFTER INSERT OR UPDATE ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.handle_sale_commissions();

DROP TRIGGER IF EXISTS trg_flag_commission_for_review ON public.sales;
CREATE TRIGGER trg_flag_commission_for_review
  AFTER UPDATE OF amount, status, deleted_at ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.flag_commission_for_review();
