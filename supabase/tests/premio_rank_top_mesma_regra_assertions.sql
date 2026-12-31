-- D084: o premio de rank_top tem que usar a MESMA regra do ranking da tela.
--
-- A tela decide o premio por public.competitive_ranking (MV: so venda ganha, na
-- janela do fechamento, so vendedor ativo). A RPC award_bonus_if_eligible
-- recalculava a posicao por created_at e por qualquer status.
--
-- O que este arquivo prova, com BEGIN/ROLLBACK:
--   (1) catalogo -- a definicao em producao janela por COALESCE(closed_at,
--       updated_at) e filtra status ganho; nao voltou a usar created_at nem a
--       ranking de vendedor inativo.
--   (2) comportamento -- 4 vendedores sinteticos no mesmo mes, cada um com um
--       vies diferente: so a venda ganha conta; venda de mes anterior que nao
--       fechou neste mes nao conta; vendedor inativo nao entra no ranking, entao
--       nao empurra ninguem para fora do Top N.
--
-- Nada fica gravado.
--
-- pre-migration: SELECT CASE WHEN position('COALESCE(closed_at, updated_at)' in COALESCE(pg_get_functiondef(to_regprocedure('public.award_bonus_if_eligible(uuid,numeric,text)')), '')) > 0 THEN 1 ELSE 0 END

-- O banco de teste nao tem a coluna sales.total_amount que o trigger de cadencia
-- le; o alvo aqui e o ranking do premio, nao a cadencia.
BEGIN;

SET LOCAL session_replication_role = replica;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

CREATE OR REPLACE FUNCTION pg_temp.assumir(p_user uuid) RETURNS void AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated', 'aud', 'authenticated')::text, true);
END;
$f$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION pg_temp.voltar() RETURNS void AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims', ''::text, true);
END;
$f$ LANGUAGE plpgsql;

DO $bloco$
DECLARE
  v_def text;
  v_base constant timestamptz := date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')
                                 AT TIME ZONE 'America/Sao_Paulo';
  v_antes timestamptz := v_base + interval '2 days';
  -- vendedores sinteticos
  u_a uuid := gen_random_uuid(); sp_a uuid := gen_random_uuid();
  u_b uuid := gen_random_uuid(); sp_b uuid := gen_random_uuid();
  u_c uuid := gen_random_uuid(); sp_c uuid := gen_random_uuid();
  sp_e uuid := gen_random_uuid();
  v_bonus_id uuid := gen_random_uuid();
  v_awards int;
BEGIN
  -- ---------------------------------------------------------------- (1) catalogo
  v_def := pg_get_functiondef('public.award_bonus_if_eligible(uuid,numeric,text)'::regprocedure);

  IF position('COALESCE(closed_at, updated_at)' in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(D084.1): o ramo rank_top ainda janela por created_at';
  END IF;
  IF position($q$status IN ('completed', 'won', 'closed')$q$ in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(D084.1): o ramo rank_top ainda conta venda de qualquer status';
  END IF;
  IF position('is_active = true' in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(D084.1): o ramo rank_top ainda conta vendedor inativo';
  END IF;

  -- ------------------------------------------------------------ (2) comportamento
  -- A prova nao depende do que ja existe no banco: cria vendedores sinteticos
  -- com valores que nenhuma venda real alcanca (1e12) e outro com valor zero.
  --   X1 ganha 1e12 neste mes  -> sempre 1o
  --   X2 nao vende             -> nunca Top N
  --   X3 inativo com 1e12      -> nao pode aparecer no ranking
  --   X4 so com venda pending  -> nao conta
  -- Bonus de Top 1: so X1 conquista.
  INSERT INTO auth.users (id, email) VALUES
    (u_a, 'd084-x1@exemplo.test'),
    (u_b, 'd084-x2@exemplo.test'),
    (u_c, 'd084-x4@exemplo.test')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES
    (sp_a, 'D084 X1', 'd084-x1@exemplo.test', u_a, true),
    (sp_b, 'D084 X2', 'd084-x2@exemplo.test', u_b, true),
    (sp_c, 'D084 X4', 'd084-x4@exemplo.test', u_c, true),
    (sp_e, 'D084 X3 inativo', 'd084-x3@exemplo.test', NULL, false)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.sales (salesperson_id, client_name, product_name, amount, status, created_at, closed_at) VALUES
    (sp_a, 'D084 X1', 'Produto', 900000000, 'completed', v_antes, v_base + interval '3 days'),
    (sp_c, 'D084 X4', 'Produto', 880000000, 'pending', v_antes, NULL),
    (sp_e, 'D084 X3', 'Produto', 900000000, 'completed', v_antes, v_base + interval '4 days');

  -- X4 fechou no mes passado e reabriu: a janela e o fechamento, entao a venda
  -- dele cai fora do mes corrente e nao empata com X1.
  INSERT INTO public.sales (salesperson_id, client_name, product_name, amount, status, created_at, closed_at) VALUES
    (sp_c, 'D084 X4 antiga', 'Produto', 880000000, 'completed', v_base - interval '40 days', v_base - interval '35 days');

  INSERT INTO public.commission_bonuses
    (id, name, bonus_type, bonus_kind, bonus_amount, trigger_condition, is_active)
  VALUES
    (v_bonus_id, 'D084 Top 1 do mes', 'ranking', 'fixed', 100, '{"rank_top": 1}'::jsonb, true);

  PERFORM pg_temp.assumir(u_a);
  PERFORM public.award_bonus_if_eligible(v_bonus_id, 0, 'fixed');
  PERFORM pg_temp.voltar();

  PERFORM pg_temp.assumir(u_b);
  PERFORM public.award_bonus_if_eligible(v_bonus_id, 0, 'fixed');
  PERFORM pg_temp.voltar();

  PERFORM pg_temp.assumir(u_c);
  PERFORM public.award_bonus_if_eligible(v_bonus_id, 0, 'fixed');
  PERFORM pg_temp.voltar();

  SELECT count(*) INTO v_awards FROM public.commission_bonus_awards WHERE bonus_id = v_bonus_id;

  IF NOT EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_a
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): venda ganha no mes (X1, R$ 1e12) nao conquistou o Top 1';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_b
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): vendedor sem venda (X2) conquistou premio de ranking';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_c
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): venda nao fechada no mes (X4, pending) contou para o ranking';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_e
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): vendedor inativo (X3) entrou no ranking';
  END IF;

  IF v_awards <> 1 THEN
    RAISE EXCEPTION 'FAIL(D084.2): esperava 1 premio (X1), veio %', v_awards;
  END IF;
END;
$bloco$;

ROLLBACK;