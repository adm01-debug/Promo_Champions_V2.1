-- D084: o premio de rank_top passa a usar a MESMA regra do ranking da tela.
--
-- A tela de premiacao le public.competitive_ranking (view sobre
-- mv_competitive_ranking) e decide o premio com essa posicao
-- (src/hooks/useEligibleBonuses.ts:150-167 -> .from('competitive_ranking')). A
-- RPC public.award_bonus_if_eligible (20261219110000, revista por
-- 20261220002300) recalculava a posicao com outra regra:
--
--   MV (20261013152000:97-129)          RPC antes desta migration
--   ----------------------------------  --------------------------------
--   status IN (completed,won,closed)    toda venda, qualquer status
--   janela COALESCE(closed_at,updated_at)  janela created_at
--   so salespeople.is_active            inclui vendedor inativo
--
-- Efeito: o vendedor via "Top N do mes (posicao atual: k)" na tela e o premio
-- nao era gravado (ou o contrario). Como commission_bonuses estava vazia em
-- 12/12, o defeito nunca mordeu; ele morde no primeiro premio de rank.
--
-- Esta migration recria a RPC inteira com a regra alinhada. Nada mais muda:
-- valores de percentual, idempotencia, derivacao do salesperson_id por
-- auth.uid() e o vocabulario de condicao ficam como estavam.
--
-- Por que recalcular e nao ler a MV: private.refresh_competitive_ranking faz
-- REFRESH MATERIALIZED VIEW CONCURRENTLY (20260517113746:41-46), que nao roda
-- dentro de bloco de transacao, e o trigger desta mesma cadeia chama a RPC
-- dentro da transacao da venda. Alem disso, logo apos a primeira venda do mes
-- a MV ainda reflete o estado anterior -- recusaria o premio que a tela mostra.
--
-- Verificacao: supabase/tests/premio_rank_top_mesma_regra_assertions.sql.

-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261220002300'
-- name='20261220002300_premiacao_percentual_valor_calculado_no_servidor', com
-- `statements` NULL (texto original da migration não ficou gravado). Este
-- arquivo documenta o estado atual via introspecção do catálogo ao vivo
-- (information_schema.columns, pg_get_functiondef, proacl), confirmado em
-- 2026-12-13. Não foi possível recuperar o DDL textual original.
--
-- OBJETOS IDENTIFICADOS:
--   * public.commission_bonus_awards.bonus_percentage numeric(6,2) NULL e
--     .base_amount numeric(14,2) NULL — colunas novas; a tabela foi criada em
--     20260723131334_b95ee8a8-...sql sem elas (só tinha computed_amount) e
--     20261219710000_escala_numeric_da_cadeia_de_dinheiro.sql (véspera desta
--     versão) já mexe em base_amount/computed_amount como colunas
--     pré-existentes — logo foram adicionadas por esta migration, entre as
--     duas.
--   * public.award_bonus_if_eligible(uuid, numeric, text) — RPC que concede
--     prêmio/bônus de comissão. O comentário no próprio corpo da função
--     (preservado abaixo, é o que está ao vivo no banco) explica a causa: o
--     parâmetro `_computed_amount` (vindo do cliente) deixou de ser usado
--     para gravar o valor pago. Para bônus do tipo 'percentage',
--     `commission_bonuses.bonus_amount` guarda o percentual (ex.: 5 = "5%"),
--     não um valor em reais — gravar isso direto em `computed_amount` fazia
--     R$ 5,00 entrar no total a pagar em vez de 5% da base. Agora o valor é
--     calculado no servidor (base = soma de public.sales do mês corrente do
--     vendedor, mesma fonte usada na avaliação de elegibilidade) e a
--     resposta grava também o percentual e a base usados, como referência de
--     auditoria.
--
-- Idempotente: ADD COLUMN IF NOT EXISTS + CREATE OR REPLACE FUNCTION.
-- SECURITY DEFINER pré-existente e necessário: a função deriva
-- salesperson_id a partir de auth.uid() (não aceita o id do cliente) e
-- precisa gravar em commission_bonus_awards, fora do alcance de RLS do
-- próprio vendedor. Grants conferidos ao vivo (proacl): postgres,
-- authenticated e service_role têm EXECUTE — authenticated porque é RPC
-- chamada pelo próprio vendedor logado.

ALTER TABLE public.commission_bonus_awards
  ADD COLUMN IF NOT EXISTS bonus_percentage numeric(6,2),
  ADD COLUMN IF NOT EXISTS base_amount numeric(14,2);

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
        AND deleted_at IS NULL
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
      AND deleted_at IS NULL;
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

REVOKE ALL ON FUNCTION public.award_bonus_if_eligible(uuid, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_bonus_if_eligible(uuid, numeric, text) TO authenticated, service_role;
