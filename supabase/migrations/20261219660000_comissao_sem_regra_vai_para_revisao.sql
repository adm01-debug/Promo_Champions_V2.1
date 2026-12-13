-- Versao: 20261219370000 -> 20261219390000 -> 20261219660000 (ver notas abaixo).
-- Aquele slot ja estava ocupado por 20261219370000_restaura_timeout_por_funcao_no_dispatcher.sql
-- (PR #1287), e duas migrations com a mesma versao colidem no Apply Migration.
-- 20261219380000 e usado pela PR #1283; 20261219390000 esta ocupado pela PR #1304
-- (20261220000100_bi_abc_agrega_no_banco.sql), que e a dona da faixa 2026121939-2026121961.
-- Renumerada de 20261219390000 para 20261219660000 em 13/12/2026: 2026121962 a 2026121965
-- estao ocupados pelas PRs #1311, #1315 e #1318.
-- [Etapa 100 - 04-PLANO.md] Comissao sem regra deixa de ser paga em silencio.
--
-- PROBLEMA (A-03)
-- `private.handle_sale_commissions()` (definicao vigente:
-- 20261212040000_comissao_idempotente_na_reabertura.sql:29) resolvia a regra
-- ativa que casa com a venda e, quando nada casava, aplicava 5.0 como
-- percentual de reserva:
--     IF v_rule_percentage IS NULL THEN v_rule_percentage := 5.0; END IF;
-- gravando rule_id NULL, percentage 5 e commission_amount, sem qualquer sinal
-- para ninguem. Medido em producao em 12/12/2026 (PostgREST, chave de servico):
--     commissions                             944 linhas
--     ... com rule_id NULL                    944  (100%)
--     ... com percentage 5.0                  944  (100%)
--     commission_rules                        0 linhas (nenhuma regra ativa)
--     salespeople.commission_rate             8 a 12% (o que a tela mostra)
-- Ou seja: a base inteira foi paga pelo fallback, e o vendedor ve na tela um
-- percentual que o banco nao paga.
--
-- CAUSA RAIZ
-- Percentual de negocio embutido como valor de reserva, em vez de sinalizar a
-- ausencia de regra.
--
-- DECISAO (opcao "a" do plano - a unica segura hoje)
-- A opcao "b" (recusar o fechamento) travaria 100% dos fechamentos, porque
-- `commission_rules` esta vazia. Entao a comissao continua sendo criada com o
-- MESMO valor de antes e passa a nascer sinalizada para revisao, reusando o
-- mecanismo da etapa 068 (20261219220000_sinaliza_comissao_para_revisao.sql:
-- colunas `needs_review` e `review_reason`, ja exibidas ao gestor em
-- src/pages/AdminComissoes.tsx:79,413,458).
-- Nada de valor, percentual ou status muda aqui: so o sinal.
--
-- O calculo e a resolucao de regra NAO foram tocados (proibicao explicita da
-- etapa): o SELECT de commission_rules e o fallback de 5.0 continuam byte a
-- byte iguais aos de 20261212040000.
--
-- Backfill: as comissoes ja gravadas com rule_id NULL e ainda pending/approved
-- recebem o mesmo sinal. `paid` e `cancelled` ficam intocadas - mesma regra da
-- etapa 068 (dinheiro que ja saiu tem fluxo proprio de estorno).
--
-- Idempotente: CREATE OR REPLACE FUNCTION + UPDATE filtrado por needs_review.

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
  'Cria/recalcula a comissao do closer e do SDR no fechamento da venda. Etapa 100: quando nenhuma regra de commission_rules casa, o percentual de reserva de 5% continua sendo aplicado (calculo inalterado desde 20261212040000), mas a linha nasce com needs_review = true e review_reason explicando a regra faltante.';

-- Backfill: o sinal tambem vale para o que ja esta na base. So pending/approved,
-- pela mesma regra da etapa 068 (paid/cancelled tem fluxo proprio).
UPDATE public.commissions
   SET needs_review = true,
       review_reason = COALESCE(
           review_reason,
           'Sem regra de comissao ativa que case com esta venda - comissao gravada com o percentual de reserva de 5%. Cadastre a regra e recalcule.'
       )
 WHERE rule_id IS NULL
   AND needs_review = false
   AND status IN ('pending', 'approved');
