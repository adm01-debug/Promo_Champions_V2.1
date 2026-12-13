-- Etapa 074 — Separar valor e percentual no total de premiações (achado A-139)
--
-- Problema: `commission_bonuses.bonus_amount` significa duas coisas — valor em
-- reais quando `bonus_kind = 'fixed'` e percentual quando `'percentage'`. A RPC
-- `award_bonus_if_eligible` copiava esse número cru para
-- `commission_bonus_awards.computed_amount`, então um bônus de "5%" virava
-- R$ 5,00 no total a pagar, e a tela somava tudo junto
-- (`AdminAuditoriaPremiacoes.tsx`).
--
-- Correção no servidor: o valor em reais passa a ser calculado aqui, a partir do
-- percentual da regra e da receita do mês corrente do vendedor. A linha passa a
-- guardar `bonus_percentage` e `base_amount` como referência auditável.
--
-- Registros antigos NÃO são convertidos: eles têm percentual na coluna de valor
-- e a conversão exige base histórica, que só o dono pode validar. A tela de
-- auditoria marca esses registros como legado e os deixa fora da soma (ver
-- `src/lib/awardTotals.ts`).
--
-- Inclui também o filtro `deleted_at IS NULL` nas leituras de `sales`: a
-- avaliação do servidor precisa ignorar venda excluída, igual à avaliação do
-- cliente (etapa 070).

ALTER TABLE public.commission_bonus_awards
  ADD COLUMN IF NOT EXISTS bonus_percentage numeric(6,2),
  ADD COLUMN IF NOT EXISTS base_amount numeric(14,2);

COMMENT ON COLUMN public.commission_bonus_awards.bonus_percentage IS
  'Percentual da regra no momento da concessão; NULL para bônus de valor fixo e para registros anteriores à etapa 074.';
COMMENT ON COLUMN public.commission_bonus_awards.base_amount IS
  'Base usada no cálculo do percentual (receita do mês do vendedor); NULL para bônus fixo e para registros anteriores à etapa 074.';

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
  _base_amount numeric;
  _pct numeric;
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
    WHERE salesperson_id = _sp_id AND created_at >= _period_start
      AND deleted_at IS NULL;
    _eligible := _mtd_revenue >= _milestone;

  ELSIF jsonb_typeof(_trigger->'rank_top') = 'number' THEN
    _rank_top := ((_trigger->>'rank_top')::numeric)::integer;
    SELECT pos INTO _rank
    FROM (
      SELECT salesperson_id, RANK() OVER (ORDER BY SUM(amount) DESC) AS pos
      FROM public.sales
      WHERE created_at >= _period_start AND deleted_at IS NULL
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
    SELECT count(*) INTO _total_sales FROM public.sales
    WHERE salesperson_id = _sp_id AND deleted_at IS NULL;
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
  -- Percentual NÃO é valor: `commission_bonuses.bonus_amount` guarda 5 para
  -- "5%", e gravar isso em `computed_amount` fazia R$ 5,00 entrar no total a
  -- pagar. A linha guarda o valor em reais e preserva percentual + base como
  -- referência. Base = receita do mês corrente do vendedor, mesma fonte da
  -- avaliação acima (sem filtro de status, com deleted_at IS NULL).
  IF _bonus_kind = 'percentage' THEN
    SELECT COALESCE(SUM(amount), 0) INTO _base_amount
    FROM public.sales
    WHERE salesperson_id = _sp_id AND created_at >= _period_start
      AND deleted_at IS NULL;
    _pct := COALESCE(_bonus.bonus_amount, 0);
    _computed_amount := round(_base_amount * _pct / 100.0, 2);
  ELSE
    _pct := NULL;
    _base_amount := NULL;
    _computed_amount := COALESCE(_bonus.bonus_amount, 0);
  END IF;

  INSERT INTO public.commission_bonus_awards (
    bonus_id, salesperson_id, period_month, computed_amount, bonus_kind, status,
    bonus_percentage, base_amount
  ) VALUES (
    _bonus_id, _sp_id, _period, _computed_amount, _bonus_kind, 'pending',
    _pct, _base_amount
  )
  ON CONFLICT (bonus_id, salesperson_id, period_month) DO NOTHING
  RETURNING id INTO _new_id;

  RETURN _new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.award_bonus_if_eligible(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.award_bonus_if_eligible(uuid, numeric, text) TO authenticated;
