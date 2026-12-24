-- QA 04-PLANO.md, Etapa 008 (achado A-07): a elegibilidade de premiação era
-- decidida só no cliente (src/hooks/useEligibleBonuses.ts), e o servidor
-- aceitava a afirmação: award_bonus_if_eligible (20261027210000) nunca lia
-- trigger_condition, só validava auth.uid(), is_active, escopo e
-- idempotência (bonus_id, salesperson_id, period_month) — chamar a RPC
-- direto, com qualquer achieved=true forjado ou não, sempre concedia.
--
-- Esta migration move a avaliação de trigger_condition para dentro da RPC
-- (SECURITY DEFINER mantido, SET search_path mantido), replicando a mesma
-- lógica que já existe em useEligibleBonuses.ts (evaluateBonus) com dados
-- lidos direto do banco, não recebidos do cliente:
--   - milestone_amount: soma de sales.amount do mês corrente do vendedor
--     (mesma consulta sem filtro de status que o hook já usa).
--   - rank_top: posição do vendedor no mês corrente por soma de amount,
--     mesmo padrão RANK() OVER já usado nesta base (ver trigger de
--     notify_sale_completion, mesma migration 20261027210000:411-418).
--   - streak_days: sales_streaks.current_streak do vendedor.
--   - first_sale: contagem total de sales do vendedor >= 1.
--   - condição vazia ou com chave fora desse vocabulário: RECUSA (inverte o
--     padrão atual, que concedia). É o cerne desta etapa — ver 04-PLANO.md.
--
-- Não mexe na chave de idempotência nem no tipo de retorno (uuid) — só
-- adiciona, antes do INSERT, o cálculo de elegibilidade que faltava.
CREATE OR REPLACE FUNCTION public.award_bonus_if_eligible(
  _bonus_id uuid,
  _computed_amount numeric,
  _bonus_kind text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  -- Deriva salesperson_id do usuário autenticado (impossível forjar)
  SELECT id INTO _sp_id FROM public.salespeople WHERE auth_user_id = auth.uid() LIMIT 1;
  IF _sp_id IS NULL THEN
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
    WHERE salesperson_id = _sp_id AND created_at >= _period_start;
    _eligible := _mtd_revenue >= _milestone;

  ELSIF jsonb_typeof(_trigger->'rank_top') = 'number' THEN
    _rank_top := ((_trigger->>'rank_top')::numeric)::integer;
    SELECT pos INTO _rank
    FROM (
      SELECT salesperson_id, RANK() OVER (ORDER BY SUM(amount) DESC) AS pos
      FROM public.sales
      WHERE created_at >= _period_start
      GROUP BY salesperson_id
    ) ranked
    WHERE salesperson_id = _sp_id;
    _eligible := _rank IS NOT NULL AND _rank <= _rank_top;

  ELSIF jsonb_typeof(_trigger->'streak_days') = 'number' THEN
    _streak_days := ((_trigger->>'streak_days')::numeric)::integer;
    SELECT COALESCE(current_streak, 0) INTO _current_streak
    FROM public.sales_streaks WHERE salesperson_id = _sp_id;
    _eligible := COALESCE(_current_streak, 0) >= _streak_days;

  ELSIF (_trigger->'first_sale') = 'true'::jsonb THEN
    SELECT count(*) INTO _total_sales FROM public.sales WHERE salesperson_id = _sp_id;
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

  -- Valor/tipo vêm da regra no banco — o cliente não pode forjar o prêmio.
  INSERT INTO public.commission_bonus_awards (
    bonus_id, salesperson_id, period_month, computed_amount, bonus_kind, status
  ) VALUES (
    _bonus_id, _sp_id, _period, _bonus.bonus_amount, _bonus.bonus_kind, 'pending'
  )
  ON CONFLICT (bonus_id, salesperson_id, period_month) DO NOTHING
  RETURNING id INTO _new_id;

  RETURN _new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.award_bonus_if_eligible(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.award_bonus_if_eligible(uuid, numeric, text) TO authenticated;
