-- types-drift: pre-migration
-- Venda de teste nao gera comissao, bonus, XP nem meta, e nao sai para outros sistemas.
--
-- Causa: as contas de teste e de demonstracao vendem no mesmo banco da operacao. Orcamento e pedido
-- tem a marca eh_teste (20270346000000); venda e comissao nao tinham, e o valor delas entrava na
-- comissao apurada, na meta, no bonus e nos indicadores que a Promo 360 le.
--
-- 1. sales.eh_teste e commissions.eh_teste. A venda herda a marca do cliente, de quem ganha a comissao
--    (fechador ou vendedor) ou, sem vendedor, do prefixo "E2E " dos testes. Quem esta logado nao escolhe a marca.
-- 2. Venda de teste nao gera comissao; a que ja existe nao e confirmada, aprovada nem paga. Venda que
--    deixa de ser teste ja ganha recebe a comissao na hora.
-- 3. Bonus, XP, meta progressiva e os indicadores de meta e comissao ignoram o que e de teste.
-- 4. Aviso a sistema externo (webhooks) nao leva venda, orcamento nem cliente de teste.
-- 5. O que ja existe ganha a marca pela mesma regra. Nada e apagado, nenhum valor ou situacao muda, e
--    private.marca_de_teste_aplicada guarda cada registro marcado aqui, para poder desfazer.
--
-- Os gatilhos ficam desligados so durante a marcacao: marcar nao e vender, e eles avisariam pessoas,
-- mexeriam em estoque e em ranking. So os que estavam ligados voltam.
--
-- Rollback: tirar a marca dos registros de private.marca_de_teste_aplicada; DROP dos gatilhos
-- trg_sales_herda_marca_de_teste, trg_sales_marca_a_comissao e trg_commissions_de_teste; recriar as funcoes do schema.sql anterior. As colunas podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ 1. a marca
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS eh_teste boolean NOT NULL DEFAULT false;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS eh_teste boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.sales.eh_teste IS 'Venda de teste ou de demonstracao. Nao gera comissao, bonus, XP nem meta, e fica fora de todo indicador de negocio.';
COMMENT ON COLUMN public.commissions.eh_teste IS 'Comissao de venda ou de conta de teste. Nao e aprovada nem paga, e fica fora de todo indicador de negocio.';

CREATE OR REPLACE FUNCTION private.venda_e_de_teste(p_sale_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = p_sale_id AND s.eh_teste)
$$;

CREATE OR REPLACE FUNCTION private.tg_sales_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  -- Marca que veio da regra acompanha o cadastro; a posta de outro jeito fica.
  IF TG_OP = 'UPDATE' AND OLD.eh_teste
     AND private.orcamento_e_de_teste(OLD.client_id, COALESCE(OLD.closer_id, OLD.salesperson_id), OLD.client_name) THEN
    NEW.eh_teste := false;
  END IF;
  NEW.eh_teste := NEW.eh_teste
    OR private.orcamento_e_de_teste(NEW.client_id, COALESCE(NEW.closer_id, NEW.salesperson_id), NEW.client_name);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_sales_herda_marca_de_teste ON public.sales;
CREATE TRIGGER trg_sales_herda_marca_de_teste
  BEFORE INSERT OR UPDATE OF client_id, salesperson_id, closer_id, client_name, eh_teste ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.tg_sales_herda_marca_de_teste();

-- ------------------------------------------------------------------ 2. comissao
CREATE OR REPLACE FUNCTION private.tg_commissions_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF private.venda_e_de_teste(NEW.sale_id)
       OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = NEW.salesperson_id AND s.eh_teste) THEN
      RETURN NULL;
    END IF;
    NEW.eh_teste := false;
    RETURN NEW;
  END IF;

  -- So a venda muda a marca (gatilho dela, um nivel abaixo).
  IF auth.uid() IS NOT NULL AND pg_trigger_depth() = 1 THEN
    NEW.eh_teste := OLD.eh_teste;
  END IF;
  IF NEW.eh_teste AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('approved', 'paid') THEN
    RAISE EXCEPTION 'Comissão de teste não é aprovada nem paga.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_commissions_de_teste ON public.commissions;
CREATE TRIGGER trg_commissions_de_teste
  BEFORE INSERT OR UPDATE OF status, eh_teste ON public.commissions
  FOR EACH ROW EXECUTE FUNCTION private.tg_commissions_de_teste();

CREATE OR REPLACE FUNCTION private.tg_sales_marca_a_comissao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.commissions c
     SET eh_teste = NEW.eh_teste
                    OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = c.salesperson_id AND s.eh_teste)
   WHERE c.sale_id = NEW.id;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_sales_marca_a_comissao ON public.sales;
CREATE TRIGGER trg_sales_marca_a_comissao
  AFTER UPDATE ON public.sales
  FOR EACH ROW WHEN (OLD.eh_teste IS DISTINCT FROM NEW.eh_teste)
  EXECUTE FUNCTION private.tg_sales_marca_a_comissao();
-- A venda ganha que deixa de ser teste passa pela regra de sempre: fechador (ou vendedor) e SDR.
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
$function$;

-- ------------------------------------------------------------------ 3. bonus, XP, meta e indicadores
CREATE OR REPLACE FUNCTION public.award_bonus_if_eligible(_bonus_id uuid, _computed_amount numeric, _bonus_kind text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _sp_id uuid;
  _bonus record;
  _period date := date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date;
  _period_start timestamptz := date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
  _existing uuid;
  _new_id uuid;
  _trigger jsonb;
  _milestone numeric;
  _rank_top integer;
  _streak_days integer;
  _mtd_revenue numeric;
  _current_streak integer;
  _total_sales integer;
  _rank integer;
  _eligible boolean := false;
  _base_amount numeric;
  _pct numeric;
  _valor numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  -- Deriva salesperson_id do usuário autenticado (impossível forjar)
  SELECT id INTO _sp_id FROM public.salespeople WHERE auth_user_id = auth.uid() LIMIT 1;
  IF _sp_id IS NULL OR EXISTS (SELECT 1 FROM public.salespeople WHERE id = _sp_id AND eh_teste) THEN
    RETURN NULL;
  END IF;

  -- Valida bônus ativo e elegibilidade de escopo (individual/global)
  SELECT * INTO _bonus FROM public.commission_bonuses WHERE id = _bonus_id AND is_active = true;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Se o bônus tem alvo individual, precisa ser o próprio vendedor
  IF _bonus.salesperson_id IS NOT NULL AND _bonus.salesperson_id <> _sp_id THEN
    RETURN NULL;
  END IF;

  -- Elegibilidade real, no servidor: trigger_condition é a fonte de verdade.
  -- O cliente (useEligibleBonuses) continua podendo mostrar progresso; o seu
  -- `achieved` não autoriza mais nada a partir daqui.
  _trigger := COALESCE(_bonus.trigger_condition, '{}'::jsonb);

  IF jsonb_typeof(_trigger->'milestone_amount') = 'number' THEN
    _milestone := (_trigger->>'milestone_amount')::numeric;
    SELECT COALESCE(SUM(amount), 0) INTO _mtd_revenue
    FROM public.sales
    WHERE salesperson_id = _sp_id AND created_at >= _period_start
      AND deleted_at IS NULL AND NOT eh_teste;
    _eligible := _mtd_revenue >= _milestone;

  ELSIF jsonb_typeof(_trigger->'rank_top') = 'number' THEN
    _rank_top := ((_trigger->>'rank_top')::numeric)::integer;
    -- Mesma regra de public.mv_competitive_ranking, que e a fonte do ranking
    -- que o vendedor ve na tela (/ranking e AdminPremiacoes): so venda ganha
    -- conta, a janela do mes e o fechamento (COALESCE(closed_at, updated_at))
    -- e so vendedor ativo entra no ranking (D084). Antes daqui saia RANK()
    -- sobre toda venda criada no mes, de qualquer status e inclusive de
    -- vendedor inativo, entao o premio aparecia conquistado na tela e nao era
    -- gravado (ou o contrario).
    -- Nao le a MV: ela e REFRESH ... CONCURRENTLY dentro de trigger (nao pode
    -- rodar em transacao) e ficaria defasada na primeira venda do periodo.
    SELECT pos INTO _rank
    FROM (
      SELECT salesperson_id,
             RANK() OVER (ORDER BY SUM(COALESCE((to_jsonb(s)->>'total_amount')::numeric, (to_jsonb(s)->>'amount')::numeric)) DESC) AS pos
      FROM public.sales s
      WHERE status IN ('completed', 'won', 'closed')
        AND deleted_at IS NULL AND NOT eh_teste
        AND COALESCE(closed_at, updated_at) >= _period_start
        AND COALESCE(closed_at, updated_at) < (_period_start + interval '1 month')
      GROUP BY salesperson_id
    ) ranked
    WHERE salesperson_id = _sp_id AND _sp_id IN (
      SELECT id FROM public.salespeople WHERE is_active = true
    );
    _eligible := _rank IS NOT NULL AND _rank <= _rank_top;

  ELSIF jsonb_typeof(_trigger->'streak_days') = 'number' THEN
    _streak_days := ((_trigger->>'streak_days')::numeric)::integer;
    SELECT COALESCE(current_streak, 0) INTO _current_streak
    FROM public.sales_streaks WHERE salesperson_id = _sp_id;
    _eligible := COALESCE(_current_streak, 0) >= _streak_days;

  ELSIF (_trigger->'first_sale') = 'true'::jsonb THEN
    SELECT count(*) INTO _total_sales FROM public.sales
    WHERE salesperson_id = _sp_id AND deleted_at IS NULL AND NOT eh_teste;
    _eligible := _total_sales >= 1;

  ELSE
    -- Trigger vazio ou chave não reconhecida: recusa (não concede).
    _eligible := false;
  END IF;

  IF NOT _eligible THEN
    RETURN NULL;
  END IF;

  -- Idempotência: já registrado no mês?
  SELECT id INTO _existing
  FROM public.commission_bonus_awards
  WHERE bonus_id = _bonus_id
    AND salesperson_id = _sp_id
    AND period_month = _period
  LIMIT 1;

  IF _existing IS NOT NULL THEN
    RETURN _existing;
  END IF;

  -- Valor/tipo vêm da regra no banco — NUNCA dos parâmetros do cliente.
  -- Percentual não é valor: `commission_bonuses.bonus_amount` guarda 5 para
  -- "5%", e gravar isso em `computed_amount` fazia R$ 5,00 entrar no total a
  -- pagar. A linha guarda o valor em reais e preserva percentual + base como
  -- referência. Base = receita do mês corrente do vendedor, mesma fonte da
  -- avaliação acima (sem filtro de status, com deleted_at IS NULL).
  IF _bonus.bonus_kind = 'percentage' THEN
    SELECT COALESCE(SUM(amount), 0) INTO _base_amount
    FROM public.sales
    WHERE salesperson_id = _sp_id AND created_at >= _period_start
      AND deleted_at IS NULL AND NOT eh_teste;
    _pct := COALESCE(_bonus.bonus_amount, 0);
    _valor := round(_base_amount * _pct / 100.0, 2);
  ELSE
    _pct := NULL;
    _base_amount := NULL;
    _valor := COALESCE(_bonus.bonus_amount, 0);
  END IF;

  INSERT INTO public.commission_bonus_awards (
    bonus_id, salesperson_id, period_month, computed_amount, bonus_kind, status,
    bonus_percentage, base_amount
  ) VALUES (
    _bonus_id, _sp_id, _period, _valor, _bonus.bonus_kind, 'pending',
    _pct, _base_amount
  )
  ON CONFLICT (bonus_id, salesperson_id, period_month) DO NOTHING
  RETURNING id INTO _new_id;

  RETURN _new_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_sale_xp(p_sale_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sale record;
  v_per_1000 numeric;
  v_xp integer;
  v_old_xp integer;
  v_new_xp integer;
  v_thresholds jsonb;
  v_prev_level integer;
  v_new_level integer;
  v_full_result boolean;
BEGIN
  -- service_role não carrega uid de usuário: o GRANT já é a fronteira —
  -- a concessão é feita em nome do dono da venda, nunca do caller.
  IF auth.role() IS DISTINCT FROM 'service_role' AND auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória' USING ERRCODE = '28000';
  END IF;

  SELECT id, salesperson_id, amount, status, client_name, eh_teste
    INTO v_sale
    FROM public.sales
   WHERE id = p_sale_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada' USING ERRCODE = 'P0002';
  END IF;

  v_full_result := auth.role() = 'service_role'
    OR public.is_admin_or_manager(auth.uid())
    OR v_sale.salesperson_id = public.get_current_salesperson_id();

  IF v_sale.status IS NULL
     OR NOT (v_sale.status = ANY (ARRAY['completed','won','closed'])) THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'sale_not_won');
  END IF;

  IF v_sale.eh_teste THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'test_sale');
  END IF;

  IF v_sale.salesperson_id IS NULL THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'no_salesperson');
  END IF;

  v_per_1000 := COALESCE(
    (SELECT (value ->> 'SALE_PER_1000')::numeric
       FROM public.app_config WHERE key = 'xp.rewards'),
    10
  );
  v_xp := (floor(v_sale.amount / 1000) * v_per_1000)::int;
  IF v_xp <= 0 THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'no_xp', 'xp_awarded', 0);
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('award_sale_xp:' || p_sale_id::text));

  IF EXISTS (
    SELECT 1 FROM public.xp_history
     WHERE source_type = 'sale' AND source_id = p_sale_id::text
  ) THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'already_awarded', 'xp_awarded', 0);
  END IF;

  SELECT total_xp INTO v_old_xp
    FROM public.salesperson_xp
   WHERE salesperson_id = v_sale.salesperson_id;
  v_old_xp := COALESCE(v_old_xp, 0);
  v_new_xp := v_old_xp + v_xp;

  INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
  VALUES (
    v_sale.salesperson_id, v_xp, 'sale', p_sale_id::text,
    'Venda de R$ ' || to_char(v_sale.amount, 'FM999G999G990D00')
      || CASE WHEN v_sale.client_name IS NOT NULL
              THEN ' — ' || v_sale.client_name ELSE '' END
  );

  SELECT value INTO v_thresholds
    FROM public.app_config WHERE key = 'xp.level_thresholds';
  v_thresholds := COALESCE(v_thresholds,
    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb);

  SELECT count(*) INTO v_new_level
    FROM jsonb_array_elements_text(v_thresholds) AS t(v)
   WHERE v::numeric <= v_new_xp;
  v_new_level := GREATEST(v_new_level, 1);
  SELECT count(*) INTO v_prev_level
    FROM jsonb_array_elements_text(v_thresholds) AS t(v)
   WHERE v::numeric <= v_old_xp;
  v_prev_level := GREATEST(v_prev_level, 1);

  -- AQUI ESTA A CORRECAO: era UPDATE puro, que nao fazia nada quando o
  -- vendedor ainda nao tinha linha no agregado.
  INSERT INTO public.salesperson_xp (salesperson_id, total_xp, current_level, updated_at)
  VALUES (v_sale.salesperson_id, v_new_xp, v_new_level, now())
  ON CONFLICT (salesperson_id) DO UPDATE
    SET total_xp = EXCLUDED.total_xp,
        current_level = GREATEST(public.salesperson_xp.current_level, EXCLUDED.current_level),
        updated_at = now();

  IF NOT v_full_result THEN
    RETURN jsonb_build_object('awarded', true);
  END IF;

  RETURN jsonb_build_object(
    'awarded', true,
    'xp_awarded', v_xp,
    'leveled_up', v_new_level > v_prev_level,
    'new_level', v_new_level,
    'previous_level', v_prev_level,
    'total_xp', v_new_xp
  );
END;
$function$;

CREATE OR REPLACE FUNCTION private.progressive_goal_from_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_ganhas constant text[] := ARRAY['completed', 'won', 'closed'];
  v_inicio_mes constant timestamptz :=
    date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
  v_sale_id uuid;
  v_venda record;
  v_livro private.progressive_goal_sales%ROWTYPE;
  v_vendedor uuid;
  v_valor numeric := 0;
BEGIN
  BEGIN
    IF TG_OP = 'DELETE' THEN
      v_sale_id := OLD.id;
    ELSE
      v_sale_id := NEW.id;
    END IF;

    -- Le o estado ATUAL da linha: outro gatilho pode ter atualizado a venda
    -- depois da imagem em NEW (ex.: atribuicao automatica de vendedor).
    SELECT status, salesperson_id, amount, deleted_at, closed_at, eh_teste
      INTO v_venda
      FROM public.sales
     WHERE id = v_sale_id;

    IF FOUND AND v_venda.status = ANY (v_ganhas)
       AND v_venda.deleted_at IS NULL AND v_venda.salesperson_id IS NOT NULL
       AND NOT v_venda.eh_teste THEN
      v_vendedor := v_venda.salesperson_id;
      v_valor := GREATEST(v_venda.amount, 0);
    END IF;

    SELECT * INTO v_livro
      FROM private.progressive_goal_sales
     WHERE sale_id = v_sale_id
       FOR UPDATE;

    IF NOT FOUND THEN
      -- Sem retroativo: so entra venda que vira ganha agora e fechada no mes.
      IF v_vendedor IS NULL OR COALESCE(v_venda.closed_at, now()) < v_inicio_mes THEN
        RETURN NULL;
      END IF;
      IF TG_OP = 'UPDATE' THEN
        IF OLD.status = ANY (v_ganhas) AND OLD.salesperson_id IS NOT NULL AND NOT OLD.eh_teste THEN
          RETURN NULL;
        END IF;
      END IF;

      INSERT INTO private.progressive_goal_sales (sale_id, salesperson_id, amount)
      VALUES (v_sale_id, v_vendedor, v_valor);
      PERFORM private.progressive_goal_apply(v_vendedor, v_valor);
      RETURN NULL;
    END IF;

    IF v_vendedor = v_livro.salesperson_id THEN
      PERFORM private.progressive_goal_apply(v_vendedor, v_valor - v_livro.amount);
    ELSE
      PERFORM private.progressive_goal_apply(v_livro.salesperson_id, -v_livro.amount);
      IF v_vendedor IS NOT NULL THEN
        PERFORM private.progressive_goal_apply(v_vendedor, v_valor);
      END IF;
    END IF;

    UPDATE private.progressive_goal_sales
       SET salesperson_id = COALESCE(v_vendedor, salesperson_id),
           amount = v_valor
     WHERE sale_id = v_sale_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'meta progressiva nao atualizada para a venda %: % (%)',
      v_sale_id, SQLERRM, SQLSTATE;
  END;

  RETURN NULL;
END;
$function$;
DROP TRIGGER IF EXISTS trg_meta_progressiva_venda ON public.sales;
CREATE TRIGGER trg_meta_progressiva_venda
  AFTER INSERT OR DELETE OR UPDATE OF status, amount, salesperson_id, closer_id, client_id, client_name, deleted_at, eh_teste ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.progressive_goal_from_sale();

CREATE OR REPLACE FUNCTION public.indicadores_360_champions(p_chave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  -- Data de estreia (Q55): antes dela o dado nao e real e nao entra na conta.
  c_estreia constant date := DATE '2027-01-05';
  c_formalizado constant text[] := ARRAY['confirmed','preparing','shipped','delivered'];
  -- Endereco completo: o clique do diretor abre a tela daqui (o contrato recusa link sem https://).
  c_site constant text := 'https://promo-champions-v2-1.vercel.app';
  -- Etapas em que o pedido ainda espera algo. Entregue saiu da jornada e nao conta como parado.
  c_na_jornada constant text[] := ARRAY['confirmed','preparing','shipped'];
  v_hoje      date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_empresa   text;
  v_nome      text;
  v_itens     jsonb := '[]'::jsonb;
  v_inicio_mes date := date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo'))::date;
  v_fim_mes    date := (date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo')) + interval '1 month - 1 day')::date;
  v_faturado  numeric;
  v_n_pedidos int;
  v_meta      numeric;
  v_ticket    numeric;
  v_ticket_tipico numeric;
  v_rec       record;
BEGIN
  -- ---- 1. autenticacao da chave ----
  SELECT c.nome, c.empresa_id INTO v_nome, v_empresa
    FROM public.indicadores_360_chaves c
   WHERE c.chave_hash = encode(extensions.digest(p_chave, 'sha256'), 'hex')
     AND c.ativo
     AND (c.expira_em IS NULL OR c.expira_em > now())
   LIMIT 1;

  IF v_nome IS NULL THEN
    RAISE EXCEPTION 'chave invalida para indicadores-360' USING ERRCODE = '42501';
  END IF;

  -- ---- 2. P02.F3.I01 realizado contra a meta (mes corrente) ----
  SELECT count(*), COALESCE(sum(o.total), 0)
    INTO v_n_pedidos, v_faturado
    FROM public.vw_pedidos_reais o
   WHERE o.status = ANY (c_formalizado)
     AND (o.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;

  IF v_n_pedidos > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F3.I01',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_faturado,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
    );
  END IF;

  -- ---- 3. P02.F3.I03 ticket medio ----
  IF v_n_pedidos > 0 THEN
    v_ticket := round(v_faturado / v_n_pedidos, 2);
    SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY o.total)::numeric, 2)
      INTO v_ticket_tipico
      FROM public.vw_pedidos_reais o
     WHERE o.status = ANY (c_formalizado)
       AND (o.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F3.I03',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_ticket,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
    );
  END IF;

  -- ---- 4. P01.F2.I04 meta do mes ----
  SELECT sum(g.goal_amount) INTO v_meta
    FROM public.sales_goals g
   WHERE g.month = v_inicio_mes
     AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = g.salesperson_id AND s.eh_teste);
  IF v_hoje >= c_estreia AND v_meta IS NOT NULL AND v_meta > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F2.I04',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', v_inicio_mes, 'fim', v_fim_mes),
      'valor', v_meta,
      'unidade', 'BRL',
      'n_amostra', 1,
      'referencia_abrir', c_site || '/metas'
    );
  END IF;

  -- ---- 5. P01.F4.I02/I03 pedidos parados em cada etapa, agora ----
  -- Um item por etapa e um de total (sem a chave `etapa`): o painel nao soma as etapas sozinho.
  -- Etapa vazia vai com zero: sem o item, o painel seguiria mostrando o ultimo numero dela.
  -- `amostra` = pedidos formalizados desde a estreia; sem nenhum, nada vai (sem dado).
  FOR v_rec IN
    WITH base AS (
      SELECT o.status, o.total
        FROM public.vw_pedidos_reais o
       WHERE o.status = ANY (c_formalizado)
         AND (o.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= c_estreia
    )
    SELECT e.etapa,
           count(b.status) FILTER (WHERE b.status = e.etapa OR (e.etapa IS NULL AND b.status = ANY (c_na_jornada))) AS qtd,
           COALESCE(sum(b.total) FILTER (WHERE b.status = e.etapa OR (e.etapa IS NULL AND b.status = ANY (c_na_jornada))), 0) AS valor,
           count(*) AS amostra
      FROM unnest(c_na_jornada || NULL::text) AS e(etapa)
     CROSS JOIN base b
     GROUP BY e.etapa
  LOOP
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F4.I02',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL)
        || CASE WHEN v_rec.etapa IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('etapa', v_rec.etapa) END,
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', v_hoje),
      'valor', v_rec.qtd,
      'unidade', 'pedidos',
      'n_amostra', v_rec.amostra,
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
    );
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F4.I03',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL)
        || CASE WHEN v_rec.etapa IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('etapa', v_rec.etapa) END,
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', v_hoje),
      'valor', v_rec.valor,
      'unidade', 'BRL',
      'n_amostra', v_rec.amostra,
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
    );
  END LOOP;

  -- ---- 6. P02.F6.I01 desconto concedido ----
  SELECT count(*), COALESCE(sum(q.discount_amount), 0)
    INTO v_n_pedidos, v_faturado
    FROM public.quotes q
   WHERE q.eh_teste = false
     AND q.deleted_at IS NULL
     AND q.discount_amount IS NOT NULL AND q.discount_amount > 0
     AND (q.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n_pedidos > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F6.I01',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_faturado,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', c_site || '/orcamentos'
    );
  END IF;

  -- ---- 7. P02.F6.I06 comissao apurada ----
  SELECT count(*), COALESCE(sum(cm.commission_amount), 0)
    INTO v_n_pedidos, v_faturado
    FROM public.commissions cm
   WHERE cm.eh_teste = false
     AND (cm.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n_pedidos > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F6.I06',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_faturado,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', c_site || '/comissoes'
    );
  END IF;

  RETURN jsonb_build_object(
    'contrato_versao', '1',
    'fonte', 'champions',
    'gerado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'sinal_de_vida', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'data_de_estreia', to_char(c_estreia, 'YYYY-MM-DD'),
    'itens', v_itens,
    -- Nome de cada etapa para o filtro do painel; os mesmos rotulos de src/components/orders/orderHelpers.ts.
    'dimensoes', jsonb_build_array(
      jsonb_build_object('dimensao', 'etapa', 'chave', 'confirmed', 'rotulo', 'Confirmado'),
      jsonb_build_object('dimensao', 'etapa', 'chave', 'preparing', 'rotulo', 'Em preparação'),
      jsonb_build_object('dimensao', 'etapa', 'chave', 'shipped', 'rotulo', 'Enviado')
    )
  );
END;
$function$;

-- ------------------------------------------------------------------ 4. aviso a sistema externo
CREATE OR REPLACE FUNCTION public.enqueue_webhook_event(p_event text, p_source_table text, p_source_id uuid, p_payload jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_event IS NULL OR p_source_id IS NULL THEN
    RETURN false;
  END IF;

  -- Dado de teste nao sai para outro sistema.
  IF (p_source_table = 'sales' AND private.venda_e_de_teste(p_source_id))
     OR (p_source_table = 'quotes' AND EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = p_source_id AND q.eh_teste))
     OR (p_source_table = 'clients' AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = p_source_id AND c.eh_teste)) THEN
    RETURN false;
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.webhooks w
     WHERE w.is_active
       AND p_event = ANY (w.events)
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.webhook_outbox (event, source_table, source_id, payload)
  VALUES (
    p_event,
    p_source_table,
    p_source_id,
    jsonb_build_object('event', p_event, 'occurred_at', now()) || COALESCE(p_payload, '{}'::jsonb)
  )
  ON CONFLICT DO NOTHING;

  RETURN true;
END;
$function$;

DROP TRIGGER IF EXISTS trg_winloss_enqueue_from_sale ON public.sales;
CREATE TRIGGER trg_winloss_enqueue_from_sale
  AFTER INSERT OR UPDATE OF status ON public.sales
  FOR EACH ROW WHEN (NOT NEW.eh_teste) EXECUTE FUNCTION public.tg_winloss_enqueue_from_sale();

-- ------------------------------------------------------------------ 5. o que ja existe
CREATE TABLE IF NOT EXISTS private.marca_de_teste_aplicada (
  tabela     text NOT NULL,
  registro   uuid NOT NULL,
  marcado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tabela, registro)
);
COMMENT ON TABLE private.marca_de_teste_aplicada IS
  'Registros que a migration 20270347000000 marcou como teste. Serve para desfazer e para dizer aos outros sistemas o que receberam.';
ALTER TABLE private.marca_de_teste_aplicada ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.marca_de_teste_aplicada FROM PUBLIC, anon, authenticated;

DO $marca$
DECLARE
  v_gatilhos text[];
  v_g text;
BEGIN
  SELECT array_agg(format('ALTER TABLE public.%I %%s TRIGGER %I', c.relname, t.tgname))
    INTO v_gatilhos
    FROM pg_catalog.pg_trigger t
    JOIN pg_catalog.pg_class c ON c.oid = t.tgrelid
   WHERE c.oid IN ('public.quotes'::regclass, 'public.orders'::regclass, 'public.sales'::regclass, 'public.commissions'::regclass)
     AND NOT t.tgisinternal
     AND t.tgenabled = 'O';
  FOREACH v_g IN ARRAY v_gatilhos LOOP
    EXECUTE format(v_g, 'DISABLE');
  END LOOP;

  WITH m AS (
    UPDATE public.quotes q SET eh_teste = true
     WHERE NOT q.eh_teste AND private.orcamento_e_de_teste(q.client_id, q.created_by, q.client_name)
    RETURNING q.id)
  INSERT INTO private.marca_de_teste_aplicada (tabela, registro) SELECT 'quotes', id FROM m ON CONFLICT DO NOTHING;

  WITH m AS (
    UPDATE public.orders o SET eh_teste = true
     WHERE NOT o.eh_teste AND private.pedido_e_de_teste(o.id)
    RETURNING o.id)
  INSERT INTO private.marca_de_teste_aplicada (tabela, registro) SELECT 'orders', id FROM m ON CONFLICT DO NOTHING;

  WITH m AS (
    UPDATE public.sales s SET eh_teste = true
     WHERE NOT s.eh_teste
       AND (private.orcamento_e_de_teste(s.client_id, COALESCE(s.closer_id, s.salesperson_id), s.client_name)
            OR EXISTS (SELECT 1 FROM public.quotes q WHERE q.sale_id = s.id AND q.eh_teste))
    RETURNING s.id)
  INSERT INTO private.marca_de_teste_aplicada (tabela, registro) SELECT 'sales', id FROM m ON CONFLICT DO NOTHING;

  WITH m AS (
    UPDATE public.commissions c SET eh_teste = true
     WHERE NOT c.eh_teste
       AND (private.venda_e_de_teste(c.sale_id)
            OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = c.salesperson_id AND s.eh_teste))
    RETURNING c.id)
  INSERT INTO private.marca_de_teste_aplicada (tabela, registro) SELECT 'commissions', id FROM m ON CONFLICT DO NOTHING;

  FOREACH v_g IN ARRAY v_gatilhos LOOP
    EXECUTE format(v_g, 'ENABLE');
  END LOOP;
END;
$marca$;

CREATE INDEX IF NOT EXISTS idx_sales_reais ON public.sales (salesperson_id, created_at) WHERE NOT eh_teste;

REVOKE ALL ON FUNCTION private.venda_e_de_teste(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_sales_herda_marca_de_teste() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_commissions_de_teste() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_sales_marca_a_comissao() FROM PUBLIC, anon, authenticated;

COMMIT;
