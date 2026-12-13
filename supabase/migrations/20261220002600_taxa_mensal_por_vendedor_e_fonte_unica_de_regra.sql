-- [Etapa 120 - 04-PLANO.md] Taxa mensal por vendedor deixa de ser tela sem efeito.
--
-- PROBLEMA (A-122)
-- `src/pages/admin/AdminComercial.tsx` grava `salesperson_commission_configs.rate`
-- por mes e NENHUM consumidor lia a tabela: o gestor configurava a taxa e o banco
-- pagava outra coisa.
--
-- RECONCILIACAO DE DUAS ETAPAS QUE SE ATROPELAVAM
-- `20261219620000_comissao_taxa_unica_por_venda.sql` (etapa 042) centralizou a
-- resolucao de regra em `private.fn_commission_rule_for` e corrigiu o `ORDER BY`
-- para `NULLS LAST` ? sem isso uma regra GLOBAL (salesperson_id NULL) vencia a
-- regra especifica do vendedor em `salesperson_id = id DESC`.
-- `20261219660000_comissao_sem_regra_vai_para_revisao.sql` (etapa 100) e POSTERIOR
-- e recriou `private.handle_sale_commissions` a partir da versao de
-- `20261212040000`, com os dois SELECT inline de volta: a etapa 042 foi revertida
-- no trigger e o banco voltou a pagar pela ordem errada. A tela lia
-- `fn_commission_rate_for` (etapa 042) e o trigger pagava outra regra.
--
-- Esta migration junta as tres coisas num corpo so:
--   1. resolucao unica em `private.fn_commission_rule_for` (etapa 042, com NULLS LAST);
--   2. sinalizacao `needs_review` + percentual de reserva de 5% (etapa 100), intactas;
--   3. `salesperson_commission_configs` como override explicito do mes (etapa 120).
--
-- O override vence as regras genericas de proposito: e configuracao declarada do
-- gestor, para um vendedor e um mes especificos. Sem linha configurada, o
-- comportamento e exatamente o de hoje (nada muda para quem nao usa a tela).
--
-- Reversao: aplicar as duas migrations anteriores em ordem (19620000, 19660000).

CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(
  p_salesperson_id uuid,
  p_category text DEFAULT NULL,
  p_amount numeric DEFAULT 0,
  p_month date DEFAULT NULL
)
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

DROP FUNCTION IF EXISTS private.fn_commission_rule_for(uuid, text, numeric);

REVOKE ALL ON FUNCTION private.fn_commission_rule_for(uuid, text, numeric, date)
  FROM PUBLIC, anon, authenticated;

-- Taxa que o banco vai aplicar nesta venda. Sem regra casada devolve NULL de
-- proposito: e a etapa 100 que decide o que fazer com a venda sem regra
-- (hoje o trigger ainda assume 5%). Devolver 5 aqui esconderia essa pendencia
-- atras de um numero que a tela mostraria como "a comissao".
CREATE OR REPLACE FUNCTION public.fn_commission_rate_for(
  p_salesperson_id uuid,
  p_category text DEFAULT NULL,
  p_amount numeric DEFAULT 0,
  p_month date DEFAULT NULL
)
 RETURNS numeric
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.percentage FROM private.fn_commission_rule_for(
    p_salesperson_id, p_category, p_amount, p_month
  ) AS r;
$function$;

DROP FUNCTION IF EXISTS public.fn_commission_rate_for(uuid, text, numeric);

REVOKE ALL ON FUNCTION public.fn_commission_rate_for(uuid, text, numeric, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_commission_rate_for(uuid, text, numeric, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.fn_commission_rates_for_salespeople(p_ids uuid[])
 RETURNS TABLE(salesperson_id uuid, rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT i.id, r.rule_id, r.percentage
  FROM unnest(COALESCE(p_ids, ARRAY[]::uuid[])) AS i(id)
  LEFT JOIN LATERAL private.fn_commission_rule_for(i.id, NULL, 0, NULL) AS r ON true;
$function$;

REVOKE ALL ON FUNCTION public.fn_commission_rates_for_salespeople(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_commission_rates_for_salespeople(uuid[]) TO authenticated;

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

COMMENT ON FUNCTION private.handle_sale_commissions() IS
  'Cria/recalcula a comissao do closer e do SDR no fechamento da venda. Resolucao de regra '
  'unica em private.fn_commission_rule_for (etapa 042, ordem do vendedor > categoria > faixa '
  '> prioridade > global, NULLS LAST; etapa 120: taxa mensal do vendedor vence como override). '
  'Etapa 100: quando nenhuma regra casa, o percentual de reserva de 5% continua sendo pago e a '
  'comissao nasce com needs_review e review_reason.';
