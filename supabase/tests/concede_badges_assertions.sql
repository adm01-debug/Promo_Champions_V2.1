-- Concessao dos badges colecionaveis (migration 20270319000000).
--
-- Prova: cada unlock_condition grava o badge e o XP uma unica vez; nada anterior
-- ao marco 'badges.ativacao' conta; o cliente nao grava badge, nao retroage
-- atividade e nao inventa giro da roleta. Fixtures proprias, tudo dentro de
-- BEGIN/ROLLBACK: nada e gravado.
--
-- pre-migration: SELECT CASE WHEN to_regprocedure('private.conceder_badges(uuid,text,bigint)') IS NOT NULL THEN 1 ELSE 0 END

BEGIN;

CREATE OR REPLACE FUNCTION pg_temp.tem(p_sp uuid, p_nome text) RETURNS boolean AS $f$
  SELECT EXISTS (
    SELECT 1 FROM public.salesperson_badges sb
      JOIN public.collectible_badges cb ON cb.id = sb.badge_id
     WHERE sb.salesperson_id = p_sp AND cb.name = 'probe ' || p_nome
  );
$f$ LANGUAGE sql;

CREATE OR REPLACE FUNCTION pg_temp.conferir(p_ok boolean, p_caso text) RETURNS void AS $f$
BEGIN
  IF p_ok IS NOT TRUE THEN
    RAISE EXCEPTION 'FALHOU: %', p_caso;
  END IF;
END;
$f$ LANGUAGE plpgsql;

DO $t$
DECLARE
  v_novo uuid;
  v_antigo uuid;
  v_outro uuid;
  v_forja uuid;
  v_uid uuid := gen_random_uuid();
  v_venda uuid;
  v_feed uuid;
  v_desafio uuid;
  v_duelo uuid;
  v_liga_ouro uuid;
  v_liga_diamante uuid;
  v_mes timestamp := date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - interval '1 month';
BEGIN
  -- Upsert: o marco e dado, um banco montado so pelo schema.sql nao o tem.
  INSERT INTO public.app_config (key, value)
  VALUES ('badges.ativacao', to_jsonb(now() - interval '400 days'))
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

  INSERT INTO public.collectible_badges (name, unlock_condition, unlock_threshold, xp_reward)
  VALUES ('probe primeira', 'first_sale', 1, 50),
         ('probe mensal', 'monthly_sales', 2, 60),
         ('probe streak', 'streak_days', 3, 70),
         ('probe ativo', 'active_days', 4, 80),
         ('probe duelo', 'h2h_wins', 1, 10),
         ('probe liga', 'diamond_league', 1, 10),
         ('probe missao', 'daily_missions', 1, 10),
         ('probe roleta', 'wheel_prizes', 2, 10),
         ('probe reacao', 'feed_reactions', 1, 10),
         ('probe rei', 'monthly_rank_1', 1, 10),
         ('probe top', 'monthly_top_3', 1, 10);

  INSERT INTO public.salespeople (name) VALUES ('probe badges novo') RETURNING id INTO v_novo;
  INSERT INTO public.salespeople (name) VALUES ('probe badges antigo') RETURNING id INTO v_antigo;
  INSERT INTO public.salespeople (name) VALUES ('probe badges outro') RETURNING id INTO v_outro;

  -- Sem retroativo: venda anterior ao marco nao concede nada.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id, closed_at)
  VALUES ('probe', 'probe', 10, 'completed', v_antigo, now() - interval '500 days');
  PERFORM pg_temp.conferir(
    NOT EXISTS (SELECT 1 FROM public.salesperson_badges WHERE salesperson_id = v_antigo),
    'venda anterior ao marco nao concede');

  -- Venda nova de quem ja vendia antes nao e a primeira.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('probe', 'probe', 10, 'completed', v_antigo);
  PERFORM pg_temp.conferir(NOT pg_temp.tem(v_antigo, 'primeira'), 'veterano nao leva primeira venda');

  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('probe', 'probe', 10, 'pending', v_novo) RETURNING id INTO v_venda;
  PERFORM pg_temp.conferir(NOT pg_temp.tem(v_novo, 'primeira'), 'venda aberta nao concede');
  UPDATE public.sales SET status = 'completed' WHERE id = v_venda;
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'primeira'), 'primeira venda concede');
  PERFORM pg_temp.conferir(NOT pg_temp.tem(v_novo, 'mensal'), 'meta mensal ainda nao');
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('probe', 'probe', 10, 'completed', v_novo);
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'mensal'), 'duas vendas no mes concedem');
  PERFORM pg_temp.conferir(
    (SELECT count(*) = 1 AND sum(x.xp_amount) = 50
       FROM public.xp_history x
      WHERE x.salesperson_id = v_novo AND x.source_type = 'badge'
        AND x.description = 'Badge: probe primeira'),
    'XP do badge entra uma unica vez');

  -- Dias seguidos com atividade.
  INSERT INTO public.activities (salesperson_id, activity_type, outcome, created_at)
  VALUES (v_novo, 'call', 'connected', now() - interval '2 days'),
         (v_novo, 'call', 'connected', now() - interval '1 day');
  PERFORM pg_temp.conferir(NOT pg_temp.tem(v_novo, 'streak'), 'dois dias nao bastam');
  INSERT INTO public.activities (salesperson_id, activity_type, outcome)
  VALUES (v_novo, 'call', 'connected');
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'streak'), 'tres dias seguidos concedem');
  PERFORM pg_temp.conferir(NOT pg_temp.tem(v_novo, 'ativo'), 'limiar de quatro dias respeitado');

  -- O cliente nao escolhe a data da atividade, nem no insert nem depois.
  INSERT INTO auth.users (id, email) VALUES (v_uid, 'badges-forja@exemplo.test');
  INSERT INTO public.salespeople (name, auth_user_id)
  VALUES ('probe badges forja', v_uid) RETURNING id INTO v_forja;
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_uid, 'role', 'authenticated')::text, true);
  PERFORM set_config('role', 'authenticated', true);
  INSERT INTO public.activities (salesperson_id, activity_type, outcome, created_at)
  SELECT v_forja, 'call'::public.activity_type, 'connected'::public.activity_outcome,
         now() - make_interval(days => g)
    FROM generate_series(0, 4) AS g;
  UPDATE public.activities SET created_at = now() - interval '1 day'
   WHERE salesperson_id = v_forja;
  PERFORM set_config('role', 'none', true);
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM pg_temp.conferir(
    (SELECT count(*) = 5 AND min(created_at) = now()
       FROM public.activities WHERE salesperson_id = v_forja),
    'data da atividade do cliente e a do servidor');
  PERFORM pg_temp.conferir(
    NOT pg_temp.tem(v_forja, 'streak'), 'lote retroativo nao vira dias seguidos');

  -- Duelo vencido.
  INSERT INTO public.weekly_matchups (salesperson_a_id, salesperson_b_id, week_start)
  VALUES (v_novo, v_outro, CURRENT_DATE) RETURNING id INTO v_duelo;
  UPDATE public.weekly_matchups SET winner_id = v_novo, status = 'completed' WHERE id = v_duelo;
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'duelo'), 'duelo vencido concede');

  -- Liga: entrar direto em Diamante nao vale; subir vale.
  INSERT INTO public.leagues (name, tier) VALUES ('probe ouro', 3) ON CONFLICT (tier) DO NOTHING;
  INSERT INTO public.leagues (name, tier) VALUES ('probe diamante', 4) ON CONFLICT (tier) DO NOTHING;
  SELECT id INTO v_liga_ouro FROM public.leagues WHERE tier = 3;
  SELECT id INTO v_liga_diamante FROM public.leagues WHERE tier = 4;
  INSERT INTO public.league_members (salesperson_id, league_id) VALUES (v_outro, v_liga_diamante);
  PERFORM pg_temp.conferir(NOT pg_temp.tem(v_outro, 'liga'), 'inscricao direta nao concede');
  INSERT INTO public.league_members (salesperson_id, league_id) VALUES (v_novo, v_liga_ouro);
  UPDATE public.league_members SET league_id = v_liga_diamante WHERE salesperson_id = v_novo;
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'liga'), 'promocao para Diamante concede');

  -- Missao diaria concluida.
  INSERT INTO public.daily_challenges (title) VALUES ('probe') RETURNING id INTO v_desafio;
  INSERT INTO public.daily_challenge_progress (challenge_id, salesperson_id, completed_at)
  VALUES (v_desafio, v_novo, now());
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'missao'), 'missao concluida concede');

  -- Roleta: o cliente nao grava giro direto; o giro legitimo conta.
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    INSERT INTO public.prize_wheel_spins (salesperson_id, prize_type, prize_value, prize_label)
    VALUES (v_novo, 'xp', 1, 'forjado');
    RAISE EXCEPTION 'FALHOU: giro direto do cliente foi aceito';
  EXCEPTION WHEN insufficient_privilege THEN
    PERFORM set_config('role', 'none', true);
  END;
  INSERT INTO public.prize_wheel_spins (salesperson_id, prize_type, prize_value, prize_label)
  VALUES (v_novo, 'xp', 1, 'um');
  PERFORM pg_temp.conferir(NOT pg_temp.tem(v_novo, 'roleta'), 'um giro nao basta');
  INSERT INTO public.prize_wheel_spins (salesperson_id, prize_type, prize_value, prize_label)
  VALUES (v_novo, 'xp', 1, 'dois');
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'roleta'), 'dois giros concedem');

  -- Reacao no feed.
  INSERT INTO public.victory_feed (salesperson_id, title) VALUES (v_outro, 'probe')
  RETURNING id INTO v_feed;
  INSERT INTO public.feed_reactions (feed_item_id, salesperson_id) VALUES (v_feed, v_novo);
  PERFORM pg_temp.conferir(pg_temp.tem(v_novo, 'reacao'), 'reacao concede');

  -- Ranking do mes fechado: valor alto para a fixture ficar em primeiro.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id, closed_at)
  VALUES ('probe', 'probe', 9000000000, 'completed', v_outro,
          (v_mes + interval '10 days') AT TIME ZONE 'America/Sao_Paulo');
  PERFORM private.conceder_badges_ranking_mensal();
  PERFORM pg_temp.conferir(pg_temp.tem(v_outro, 'rei'), 'primeiro do mes concede');
  PERFORM pg_temp.conferir(pg_temp.tem(v_outro, 'top'), 'top 3 do mes concede');
  PERFORM pg_temp.conferir(
    private.conceder_badges_ranking_mensal() = 0, 'fechamento repetido nao concede de novo');

  -- Mes anterior ao marco nao e premiado.
  UPDATE public.app_config SET value = to_jsonb(now()) WHERE key = 'badges.ativacao';
  DELETE FROM public.salesperson_badges WHERE salesperson_id = v_outro;
  PERFORM pg_temp.conferir(
    private.conceder_badges_ranking_mensal() = 0, 'mes anterior ao marco nao conta');

  -- O cliente so le os badges: nao insere nem troca o badge ganho.
  PERFORM pg_temp.conferir(
    NOT has_table_privilege('authenticated', 'public.salesperson_badges', 'INSERT')
    AND NOT has_any_column_privilege('authenticated', 'public.salesperson_badges', 'UPDATE'),
    'cliente nao grava em salesperson_badges');

  -- Ninguem fora do banco chama a concessao.
  PERFORM pg_temp.conferir(
    NOT has_function_privilege('authenticated', 'private.conceder_badges(uuid,text,bigint)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'private.conceder_badges_ranking_mensal(date)', 'EXECUTE'),
    'concessao e interna');

  RAISE NOTICE 'OK: badges concedidos pelas 11 condicoes, sem retroativo';
END
$t$;

ROLLBACK;
