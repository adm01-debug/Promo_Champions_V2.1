-- Giros da roleta voltam a ter fonte (20270397000000): venda ganha a partir de
-- R$ 5.000, sequencia de 7 dias e vencedor de batalha, cada um uma vez so.
-- pre-migration: SELECT count(*) FROM pg_trigger WHERE tgname = 'tr_premia_vencedor_batalha' AND tgrelid = 'public.sales_battles'::regclass
-- Comportamental, dentro de BEGIN/ROLLBACK: nao suja o banco.

\set ON_ERROR_STOP on

BEGIN;

SELECT pg_advisory_xact_lock(hashtext('supabase/tests/giros_da_roleta_assertions.sql'));

CREATE FUNCTION pg_temp.giros(p uuid) RETURNS int LANGUAGE sql AS
  $$ SELECT COALESCE((SELECT spins_count FROM public.available_spins WHERE salesperson_id = p), 0) $$;

CREATE FUNCTION pg_temp.confere(p_nome text, p_veio int, p_esperado int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF p_veio IS DISTINCT FROM p_esperado THEN
    RAISE EXCEPTION '%: esperava %, veio %', p_nome, p_esperado, p_veio;
  END IF;
END
$$;

-- award_sale_xp exige papel; sem 'sub' o auth.uid() segue nulo e o teste pode marcar eh_teste.
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true);

DO $t$
DECLARE
  v_venda  uuid;   -- vendedor das vendas
  v_seq    uuid;   -- vendedor da sequencia
  v_vence  uuid;   -- vencedor das batalhas
  u_admin  uuid := gen_random_uuid();
  v_id     uuid;
  v_b1     uuid;
  v_b2     uuid;
BEGIN
  -- v_seq e um administrador: serve para provar o credito sob o papel do app.
  INSERT INTO auth.users (id, email) VALUES (u_admin, 'giros-b@teste.local');
  INSERT INTO public.salespeople (name) VALUES ('teste-giros-a') RETURNING id INTO v_venda;
  INSERT INTO public.salespeople (name, email, auth_user_id)
  VALUES ('teste-giros-b', 'giros-b@teste.local', u_admin) RETURNING id INTO v_seq;
  INSERT INTO public.salespeople (name) VALUES ('teste-giros-c') RETURNING id INTO v_vence;
  INSERT INTO public.user_roles (user_id, role) VALUES (u_admin, 'admin') ON CONFLICT DO NOTHING;

  -- VENDA ------------------------------------------------------------------
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('teste-giros', 'teste-giros', 4999.99, 'pending', v_venda) RETURNING id INTO v_id;
  UPDATE public.sales SET status = 'completed' WHERE id = v_id;
  PERFORM pg_temp.confere('venda_abaixo_de_5000', pg_temp.giros(v_venda), 0);

  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('teste-giros', 'teste-giros', 5000, 'pending', v_venda) RETURNING id INTO v_id;
  UPDATE public.sales SET status = 'completed' WHERE id = v_id;
  PERFORM pg_temp.confere('venda_de_5000', pg_temp.giros(v_venda), 1);

  -- Editar, reabrir e fechar de novo nao credita outra vez.
  UPDATE public.sales SET notes = 'x' WHERE id = v_id;
  UPDATE public.sales SET status = 'closed' WHERE id = v_id;
  UPDATE public.sales SET status = 'negotiation' WHERE id = v_id;
  UPDATE public.sales SET status = 'completed' WHERE id = v_id;
  UPDATE public.sales SET status = 'negotiation' WHERE id = v_id;
  UPDATE public.sales SET status = 'won' WHERE id = v_id;
  PERFORM pg_temp.confere('venda_reaberta_e_fechada', pg_temp.giros(v_venda), 1);

  -- Outra venda credita de novo.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('teste-giros', 'teste-giros', 8000, 'pending', v_venda) RETURNING id INTO v_id;
  UPDATE public.sales SET status = 'won' WHERE id = v_id;
  PERFORM pg_temp.confere('segunda_venda', pg_temp.giros(v_venda), 2);

  -- Venda de teste nao credita.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id, eh_teste)
  VALUES ('teste-giros', 'teste-giros', 9000, 'pending', v_venda, true) RETURNING id INTO v_id;
  UPDATE public.sales SET status = 'completed' WHERE id = v_id;
  PERFORM pg_temp.confere('venda_de_teste', pg_temp.giros(v_venda), 2);

  -- Venda que ja nasce ganha (conversao de orcamento) tambem credita, uma vez.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('teste-giros', 'teste-giros', 7000, 'won', v_venda) RETURNING id INTO v_id;
  PERFORM pg_temp.confere('venda_nascida_ganha', pg_temp.giros(v_venda), 3);
  UPDATE public.sales SET status = 'negotiation' WHERE id = v_id;
  UPDATE public.sales SET status = 'won' WHERE id = v_id;
  PERFORM pg_temp.confere('venda_nascida_ganha_reaberta', pg_temp.giros(v_venda), 3);

  -- Nascida ganha abaixo do piso ou de teste nao credita.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('teste-giros', 'teste-giros', 4999.99, 'won', v_venda);
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id, eh_teste)
  VALUES ('teste-giros', 'teste-giros', 9000, 'won', v_venda, true);
  PERFORM pg_temp.confere('nascida_ganha_fora_da_regra', pg_temp.giros(v_venda), 3);

  -- SEQUENCIA --------------------------------------------------------------
  INSERT INTO public.sales_streaks (salesperson_id, current_streak, longest_streak, last_sale_date)
  VALUES (v_seq, 5, 5, CURRENT_DATE - 1);
  INSERT INTO public.activities (salesperson_id, activity_type, outcome) VALUES (v_seq, 'call', 'connected');
  PERFORM pg_temp.confere('sexto_dia', pg_temp.giros(v_seq), 0);

  UPDATE public.sales_streaks SET last_sale_date = CURRENT_DATE - 1 WHERE salesperson_id = v_seq;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.activities (salesperson_id, activity_type, outcome) VALUES (v_seq, 'call', 'connected');
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  PERFORM pg_temp.confere('setimo_dia', pg_temp.giros(v_seq), 1);

  INSERT INTO public.activities (salesperson_id, activity_type, outcome) VALUES (v_seq, 'call', 'connected');
  PERFORM pg_temp.confere('segunda_atividade_do_dia', pg_temp.giros(v_seq), 1);

  -- Voltar a sequencia e repetir o mesmo marco no mesmo dia nao credita.
  UPDATE public.sales_streaks SET current_streak = 6, last_sale_date = CURRENT_DATE - 1
   WHERE salesperson_id = v_seq;
  INSERT INTO public.activities (salesperson_id, activity_type, outcome) VALUES (v_seq, 'call', 'connected');
  PERFORM pg_temp.confere('marco_repetido', pg_temp.giros(v_seq), 1);

  -- BATALHA ----------------------------------------------------------------
  INSERT INTO public.sales_battles (title, ends_at, xp_reward)
  VALUES ('teste-giros-1', now() + interval '1 day', 250) RETURNING id INTO v_b1;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.sales_battles SET status = 'completed', winner_id = v_vence WHERE id = v_b1;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  PERFORM pg_temp.confere('giros_da_batalha', pg_temp.giros(v_vence), 2);
  PERFORM pg_temp.confere('xp_da_batalha',
    (SELECT total_xp FROM public.salesperson_xp WHERE salesperson_id = v_vence), 250);

  -- Editar, reabrir, concluir de novo ou trocar o vencedor nao credita outra vez.
  UPDATE public.sales_battles SET title = 'teste-giros-1b' WHERE id = v_b1;
  UPDATE public.sales_battles SET status = 'active', winner_id = NULL WHERE id = v_b1;
  UPDATE public.sales_battles SET status = 'completed', winner_id = v_seq WHERE id = v_b1;
  PERFORM pg_temp.confere('batalha_refeita_giros', pg_temp.giros(v_vence), 2);
  PERFORM pg_temp.confere('batalha_refeita_outro_vencedor', pg_temp.giros(v_seq), 1);
  PERFORM pg_temp.confere('batalha_refeita_xp',
    (SELECT count(*)::int FROM public.xp_history WHERE source_type = 'battle' AND source_id = v_b1::text), 1);

  -- Vencedor apontado depois da conclusao.
  INSERT INTO public.sales_battles (title, ends_at, xp_reward)
  VALUES ('teste-giros-2', now() + interval '1 day', 100) RETURNING id INTO v_b2;
  UPDATE public.sales_battles SET status = 'completed' WHERE id = v_b2;
  PERFORM pg_temp.confere('batalha_sem_vencedor', pg_temp.giros(v_vence), 2);
  UPDATE public.sales_battles SET winner_id = v_vence WHERE id = v_b2;
  PERFORM pg_temp.confere('vencedor_apontado_depois', pg_temp.giros(v_vence), 4);
  PERFORM pg_temp.confere('xp_do_vencedor',
    (SELECT total_xp FROM public.salesperson_xp WHERE salesperson_id = v_vence), 350);

  -- O mural continua com um aviso so por batalha.
  PERFORM pg_temp.confere('aviso_da_batalha',
    (SELECT count(*)::int FROM public.victory_feed WHERE metadata ->> 'battle_id' = v_b1::text), 1);

  -- PORTAS -----------------------------------------------------------------
  IF has_function_privilege('authenticated', 'private.creditar_giro(uuid, text, text, integer)', 'EXECUTE')
     OR has_function_privilege('service_role', 'private.creditar_giro(uuid, text, text, integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'creditar_giro_executavel_fora_do_banco';
  END IF;
  IF has_function_privilege('authenticated', 'private.premiar_vencedor_da_batalha()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'private.premiar_venda_criada_como_ganha()', 'EXECUTE') THEN
    RAISE EXCEPTION 'gatilho_de_premio_executavel_por_usuario';
  END IF;
  IF has_table_privilege('authenticated', 'private.giros_creditados', 'SELECT, INSERT, UPDATE, DELETE')
     OR has_table_privilege('anon', 'private.giros_creditados', 'SELECT, INSERT, UPDATE, DELETE') THEN
    RAISE EXCEPTION 'giros_creditados_aberta_para_usuario';
  END IF;
END
$t$;

ROLLBACK;
