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
SET session_replication_role = replica;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- A base de teste pode ja ter venda de outro vendedor no mes, o que desloca o
-- rank. A visao do teste e public + uma camada onde sales/salespeople mostram
-- so os 5 sinteticos desta prova (ROLLBACK desfaz os dados; este schema nao).
CREATE SCHEMA IF NOT EXISTS d084;
GRANT USAGE ON SCHEMA d084 TO authenticated;
CREATE OR REPLACE VIEW d084.sales AS SELECT * FROM public.sales WHERE client_name LIKE 'D084 %';
CREATE OR REPLACE VIEW d084.salespeople AS SELECT * FROM public.salespeople WHERE email LIKE 'd084-%@exemplo.test';
GRANT SELECT, INSERT, UPDATE, DELETE ON d084.sales, d084.salespeople TO authenticated;
SET search_path = d084, public, extensions;

BEGIN;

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
  u_d uuid := gen_random_uuid(); sp_d uuid := gen_random_uuid();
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
  -- A: R$ 900 ganhos neste mes -> 1o
  -- C: R$ 800 criados neste mes mas AINDA NAO FECHADOS (status pending) -> 0
  -- D: R$ 700 criados no mes passado e fechados AGORA -> conta neste mes
  -- E: inativo, R$ 5000 criados este mes -> nao entra no ranking
  -- Com bonus de Top 2: A e D conquistam; C nao (no maximo 3o, e sem venda ganha).
  INSERT INTO auth.users (id, email) VALUES
    (u_a, 'd084-a@exemplo.test'), (u_c, 'd084-c@exemplo.test'), (u_d, 'd084-d@exemplo.test')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES
    (sp_a, 'D084 Vendedor A', 'd084-a@exemplo.test', u_a, true),
    (sp_b, 'D084 Vendedor B', 'd084-b@exemplo.test', u_b, true),
    (sp_c, 'D084 Vendedor C', 'd084-c@exemplo.test', u_c, true),
    (sp_d, 'D084 Vendedor D', 'd084-d@exemplo.test', u_d, true),
    (sp_e, 'D084 Vendedor Inativo', 'd084-e@exemplo.test', NULL, false)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.sales (salesperson_id, client_name, product_name, amount, status, created_at, closed_at) VALUES
    (sp_a, 'D084 Cliente A', 'Produto', 900, 'completed', v_antes, v_base + interval '3 days'),
    (sp_b, 'D084 Cliente B', 'Produto', 600, 'completed', v_antes, v_base + interval '4 days'),
    (sp_c, 'D084 Cliente C', 'Produto', 800, 'pending',   v_antes, NULL),
    (sp_d, 'D084 Cliente D', 'Produto', 700, 'won',       v_base - interval '20 days', v_base + interval '1 day'),
    (sp_e, 'D084 Cliente E', 'Produto', 5000, 'completed', v_antes, v_base + interval '4 days');

  INSERT INTO public.commission_bonuses
    (id, name, bonus_type, bonus_kind, bonus_amount, trigger_condition, is_active)
  VALUES
    (v_bonus_id, 'D084 Top 2 do mes', 'ranking', 'fixed', 100, '{"rank_top": 2}'::jsonb, true);

  PERFORM pg_temp.assumir(u_a);
  PERFORM public.award_bonus_if_eligible(v_bonus_id, 0, 'fixed');
  PERFORM pg_temp.voltar();

  PERFORM pg_temp.assumir(u_b);
  PERFORM public.award_bonus_if_eligible(v_bonus_id, 0, 'fixed');
  PERFORM pg_temp.voltar();

  PERFORM pg_temp.assumir(u_c);
  PERFORM public.award_bonus_if_eligible(v_bonus_id, 0, 'fixed');
  PERFORM pg_temp.voltar();

  PERFORM pg_temp.assumir(u_d);
  PERFORM public.award_bonus_if_eligible(v_bonus_id, 0, 'fixed');
  PERFORM pg_temp.voltar();

  SELECT count(*) INTO v_awards FROM public.commission_bonus_awards WHERE bonus_id = v_bonus_id;

  IF NOT EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_a
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): venda ganha no mes (A, R$ 900) nao conquistou o Top 2';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_d
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): venda de mes anterior fechada agora (D, R$ 700) nao entrou no ranking do mes';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_c
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): venda nao fechada (C, R$ 800 pending) contou para o ranking';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_e
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): vendedor inativo (E) entrou no ranking';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.commission_bonus_awards
     WHERE bonus_id = v_bonus_id AND salesperson_id = sp_b
  ) THEN
    RAISE EXCEPTION 'FAIL(D084.2): B (R$ 600) nao e Top 2 e ganhou premio';
  END IF;

  IF v_awards <> 2 THEN
    RAISE EXCEPTION 'FAIL(D084.2): esperava 2 premios (A e D), veio %', v_awards;
  END IF;
END;
$bloco$;

ROLLBACK;