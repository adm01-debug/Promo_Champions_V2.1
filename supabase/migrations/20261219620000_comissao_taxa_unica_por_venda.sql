-- types-drift: pre-migration
-- Etapa 042 (A-122): uma unica fonte para "a comissao desta venda".
--
-- Problema: tres taxas convivem — `commission_rules.percentage` (o que o banco
-- grava, pela funcao de trigger), `salespeople.commission_rate` (o que a tela
-- mostra, digitado a mao, padrao 10) e `salesperson_commission_configs.rate`
-- (gravada pela tela e lida por ninguem). O vendedor ve na tela de Metas um
-- valor que pode ser o dobro do que recebe, porque a tela estima com a taxa
-- digitada e o banco paga pela regra.
--
-- Correcao: a resolucao de regra passa a morar numa funcao so,
-- `private.fn_commission_rule_for(salesperson, category, amount)`, usada pelo
-- trigger (que grava) e exposta ao front por `public.fn_commission_rate_for`,
-- para a tela ESTIMAR com a mesma regra em vez de recalcular com outra.
--
-- O front continua mostrando estimativa (venda projetada nao tem linha em
-- `commissions`); o numero que ele usa para estimar e, desde aqui, o mesmo que
-- o banco vai gravar quando a venda fechar.
--
-- ACHADO no caminho (corrigido aqui): a ordenacao herdada de 20261013130000 era
-- `ORDER BY (salesperson_id = <vendedor>) DESC`. Em PostgreSQL, `DESC` ordena
-- NULL como maior, ou seja NULLS FIRST por padrao — e a comparacao
-- `salesperson_id = <vendedor>` devolve NULL (nao false) quando a regra e
-- global. Resultado: em toda venda com regra especifica de vendedor E regra
-- global, a global vinha primeiro e a especifica era ignorada. Ou seja, a
-- comissao era sempre a da regra global, mesmo quando o vendedor tinha taxa
-- propria. Medido em Postgres 16 com 5 regras (global 5%, categoria 7%, faixa
-- 9%, vendedor 12%, vendedor+categoria 15%): antes, vendedor com 12% recebia 5%.
-- A ordenacao passa a usar `NULLS LAST` explicito.

CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(
  p_salesperson_id uuid,
  p_category text DEFAULT NULL,
  p_amount numeric DEFAULT 0
)
 RETURNS TABLE(rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  -- Mesma ordem de 20261013130000: regra do vendedor > match de categoria >
  -- faixa de valor > prioridade > global. Uma copia a menos no codigo.
  SELECT c.id, c.percentage
  FROM public.commission_rules c
  WHERE c.is_active = true
    AND (c.salesperson_id = p_salesperson_id OR c.salesperson_id IS NULL)
    AND (c.category IS NULL OR c.category = p_category)
    -- Sem COALESCE no valor de proposito: e a mesma expressao do trigger
    -- original (`NEW.amount >= COALESCE(min_amount, 0)`), entao amount NULL
    -- continua nao casando faixa nenhuma.
    AND p_amount >= COALESCE(c.min_amount, 0)
    AND (c.max_amount IS NULL OR p_amount <= c.max_amount)
  ORDER BY
    -- NULLS LAST e obrigatorio: `salesperson_id = p_salesperson_id` devolve NULL
    -- para regra global, e o DESC do formato antigo punha NULL primeiro.
    (c.salesperson_id = p_salesperson_id) DESC NULLS LAST,
    (c.category IS NOT NULL) DESC,
    c.priority DESC
  LIMIT 1;
$function$;

REVOKE ALL ON FUNCTION private.fn_commission_rule_for(uuid, text, numeric)
  FROM PUBLIC, anon, authenticated;

-- Taxa que o banco vai aplicar nesta venda. Sem regra casada devolve NULL de
-- proposito: e a etapa 100 que decide o que fazer com a venda sem regra
-- (hoje o trigger ainda assume 5%). Devolver 5 aqui esconderia essa pendencia
-- atras de um numero que a tela mostraria como "a comissao".
CREATE OR REPLACE FUNCTION public.fn_commission_rate_for(
  p_salesperson_id uuid,
  p_category text DEFAULT NULL,
  p_amount numeric DEFAULT 0
)
 RETURNS numeric
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.percentage FROM private.fn_commission_rule_for(p_salesperson_id, p_category, p_amount) AS r;
$function$;

REVOKE ALL ON FUNCTION public.fn_commission_rate_for(uuid, text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_commission_rate_for(uuid, text, numeric) TO authenticated;

-- O trigger passa a usar a funcao unica. Corpo = versao de
-- 20261219220000_sinaliza_comissao_para_revisao.sql (etapa 068, sinalizacao) com
-- as duas mudancas da etapa 100 (PR #1282: comissao sem regra nasce sinalizada,
-- mais backfill) — porque a etapa 100 e a proxima dona desta funcao e duas
-- migrations com CREATE OR REPLACE da MESMA funcao se atropelam: a que aplicar
-- depois apaga o trabalho da outra. Esta migration absorve a #1282 para que a
-- fonte unica de taxa e a sinalizacao convivam no mesmo corpo.
--
-- Diferenca em relacao a #1282: os dois SELECT de resolucao de regra saem
-- daqui e passam a chamar private.fn_commission_rule_for. Nada mais muda —
-- incluindo o fallback de 5% e o needs_review/review_reason.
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

        -- Regra do closer resolvida em um lugar so (etapa 042): mesma ordem do
        -- SELECT que morava aqui, com NULLS LAST corrigido.
        SELECT r.rule_id, r.percentage
          INTO v_rule_id, v_rule_percentage
          FROM private.fn_commission_rule_for(v_target_closer_id, NEW.category, NEW.amount) AS r;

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
            SELECT r.rule_id, r.percentage
              INTO v_sdr_rule_id, v_sdr_rule_percentage
              FROM private.fn_commission_rule_for(NEW.sdr_id, NEW.category, NEW.amount) AS r;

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
  'Cria/recalcula a comissao do closer e do SDR no fechamento da venda. A resolucao de regra vem de private.fn_commission_rule_for (etapa 042), fonte unica usada tambem pela tela. Etapa 100: quando nenhuma regra de commission_rules casa, o percentual de reserva de 5% continua sendo aplicado (calculo inalterado desde 20261212040000; ordem de resolucao passou a ser a da etapa 042), mas a linha nasce com needs_review = true e review_reason explicando a regra faltante.';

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

-- Versao em lote para as telas que mostram varios vendedores de uma vez
-- (Metas, BI, ROI, lista de vendedores): uma chamada por tela, nao uma por
-- vendedor. `percentage` volta NULL quando nao ha regra casada — o front mostra
-- "sem regra" em vez de inventar 10%.
CREATE OR REPLACE FUNCTION public.fn_commission_rates_for_salespeople(p_ids uuid[])
 RETURNS TABLE(salesperson_id uuid, rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT i.id, r.rule_id, r.percentage
  FROM unnest(COALESCE(p_ids, ARRAY[]::uuid[])) AS i(id)
  LEFT JOIN LATERAL private.fn_commission_rule_for(i.id, NULL, 0) AS r ON true;
$function$;

REVOKE ALL ON FUNCTION public.fn_commission_rates_for_salespeople(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_commission_rates_for_salespeople(uuid[]) TO authenticated;
