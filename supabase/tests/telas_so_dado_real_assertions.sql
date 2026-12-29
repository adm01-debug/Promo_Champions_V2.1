-- pre-migration: SELECT (to_regprocedure('public.ve_demonstracao()') IS NOT NULL)::int
<<<<<<< HEAD
-- Asserções da migration 20270348000000 (telas só com dado real; chave "mostrar demonstração", só de leitura).
=======
-- Asserções da migration 20270348000000 (telas só com dado real; chave "mostrar demonstração").
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/telas_so_dado_real_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a5000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b5000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
<<<<<<< HEAD
  PERFORM set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
          set_config('request.jwt.claim.sub', COALESCE(pg_temp.u(n)::text, ''), true), set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'service_role' ELSE 'authenticated' END, true);
=======
  PERFORM set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text, true),
          set_config('request.jwt.claim.sub', pg_temp.u(n)::text, true), set_config('request.jwt.claim.role', 'authenticated', true);
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

-- 1: administrador; 2: gerente; 3: vendedora; 4: conta de teste
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'tela' || n || '@teste.local' FROM generate_series(1, 4) n;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'admin'), (pg_temp.u(2), 'manager'), (pg_temp.u(3), 'salesperson') ON CONFLICT DO NOTHING;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active, eh_teste) VALUES
  (pg_temp.v(3), 'Vendedora', 'tela3@teste.local', pg_temp.u(3), true, false), (pg_temp.v(4), 'Conta de Teste', 'tela4@teste.local', pg_temp.u(4), true, true);
INSERT INTO public.clients (id, name, eh_teste) VALUES ('c5000000-0000-4000-8000-000000000001', 'Cliente Tela', false), ('c5000000-0000-4000-8000-000000000002', 'Cliente Demo Tela', true);
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, client_id) VALUES
  ('e5000000-0000-4000-8000-000000000001', 'Cliente Tela', 'Caneca', 1000, 'completed', pg_temp.v(3), 'c5000000-0000-4000-8000-000000000001'),
  ('e5000000-0000-4000-8000-000000000002', 'Cliente Demo Tela', 'Caneca', 9000, 'completed', pg_temp.v(3), 'c5000000-0000-4000-8000-000000000002'),
<<<<<<< HEAD
  ('e5000000-0000-4000-8000-000000000003', 'Cliente Tela', 'Caneca', 70000, 'completed', pg_temp.v(4), NULL);
=======
  ('e5000000-0000-4000-8000-000000000003', 'Cliente Tela', 'Caneca', 7000, 'completed', pg_temp.v(4), NULL);
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, client_id) VALUES
  ('d5000000-0000-4000-8000-000000000001', 'Cliente Tela', 't', 10, 'draft', pg_temp.v(3), NULL), ('d5000000-0000-4000-8000-000000000002', 'Cliente Demo Tela', 't', 10, 'draft', pg_temp.v(3), 'c5000000-0000-4000-8000-000000000002');
INSERT INTO public.orders (id, order_number, status, total, quote_id, salesperson_id) VALUES
  ('d5000000-0000-4000-8000-000000000001', 'TELA-1', 'pending', 10, 'd5000000-0000-4000-8000-000000000001', pg_temp.v(3)), ('d5000000-0000-4000-8000-000000000002', 'TELA-2', 'pending', 10, 'd5000000-0000-4000-8000-000000000002', pg_temp.v(3));
REFRESH MATERIALIZED VIEW public.mv_competitive_ranking;
<<<<<<< HEAD
INSERT INTO public.cadences (id, name) VALUES ('f5100000-0000-4000-8000-000000000001', 'Cadencia tela');
INSERT INTO public.prospect_cadences (id, cadence_id, quote_id) SELECT ('f5000000-0000-4000-8000-00000000000' || n)::uuid, 'f5100000-0000-4000-8000-000000000001', ('d5000000-0000-4000-8000-00000000000' || n)::uuid FROM generate_series(1, 2) n;
=======
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
INSERT INTO public.sales_goals (salesperson_id, month, goal_amount) SELECT pg_temp.v(n), '2020-01-01', 100 FROM generate_series(3, 4) n;

-- o que cada pessoa ve: vendas, orcamentos, pedidos, clientes, vendedores e metas de teste
CREATE FUNCTION pg_temp.de_teste() RETURNS int[] LANGUAGE sql AS $$
  SELECT ARRAY[(SELECT count(*) FROM public.sales WHERE id::text LIKE 'e5000000-%' AND id::text NOT LIKE '%1'), (SELECT count(*) FROM public.quotes WHERE id::text LIKE 'd5000000-%2'),
    (SELECT count(*) FROM public.orders WHERE id::text LIKE 'd5000000-%2'), (SELECT count(*) FROM public.clients WHERE id::text LIKE 'c5000000-%2'),
    (SELECT count(*) FROM public.salespeople WHERE id = pg_temp.v(4)), (SELECT count(*) FROM public.sales_goals WHERE salesperson_id = pg_temp.v(4))]::int[] $$;
CREATE FUNCTION pg_temp.reais() RETURNS int[] LANGUAGE sql AS $$
  SELECT ARRAY[(SELECT count(*) FROM public.sales WHERE id::text LIKE 'e5000000-%1'), (SELECT count(*) FROM public.quotes WHERE id::text LIKE 'd5000000-%1'),
    (SELECT count(*) FROM public.orders WHERE id::text LIKE 'd5000000-%1')]::int[] $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

<<<<<<< HEAD
-- a tela pede a demonstracao pelo cabecalho; a leitura roda em transacao so de leitura
CREATE FUNCTION pg_temp.olha(liga boolean) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.headers', CASE WHEN liga THEN '{"x-demonstracao":"1"}' ELSE '{}' END, true) $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

-- administrador
SAVEPOINT leitura; SET LOCAL transaction_read_only = on; SET LOCAL ROLE authenticated;
SELECT pg_temp.entra(1), pg_temp.olha(false);
SELECT pg_temp.exige(pg_temp.de_teste() = ARRAY[0,0,0,0,0,0] AND pg_temp.reais() = ARRAY[1,1,1], 'administrador ve so o real por padrao');
SELECT pg_temp.exige((SELECT total_sales = 1000 FROM public.competitive_ranking WHERE id = pg_temp.v(3)), 'ranking so com o real');
SELECT pg_temp.exige((SELECT sum(deal_count) = 1 FROM public.get_client_purchase_heatmap() WHERE client_name LIKE 'Cliente%Tela'), 'relatorio com acesso do dono so com o real');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.prospect_cadences WHERE id::text LIKE 'f5000000-%'), 'cadencia de orcamento de teste nao aparece');
SELECT pg_temp.olha(true);
SELECT pg_temp.exige(public.ve_demonstracao() AND pg_temp.de_teste() = ARRAY[2,1,1,1,1,1] AND pg_temp.reais() = ARRAY[1,1,1], 'com a chave ligada ve tudo');
SELECT pg_temp.exige((SELECT total_sales = 10000 FROM public.competitive_ranking WHERE id = pg_temp.v(3)), 'ranking com a demonstracao');
SELECT pg_temp.exige((SELECT sum(deal_count) = 3 FROM public.get_client_purchase_heatmap() WHERE client_name LIKE 'Cliente%Tela'), 'relatorio com a demonstracao');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.prospect_cadences WHERE id::text LIKE 'f5000000-%'), 'cadencia com a demonstracao');
-- os outros, mandando o mesmo cabecalho
SELECT pg_temp.entra(2);
SELECT pg_temp.exige(NOT public.ve_demonstracao() AND pg_temp.de_teste() = ARRAY[0,0,0,0,0,0] AND pg_temp.reais() = ARRAY[1,1,1], 'gerente nao ve a demonstracao');
=======
SET LOCAL ROLE authenticated;
SELECT pg_temp.entra(1);
SELECT pg_temp.exige(pg_temp.de_teste() = ARRAY[0,0,0,0,0,0] AND pg_temp.reais() = ARRAY[1,1,1], 'administrador ve so o real por padrao');
SELECT pg_temp.exige((SELECT total_sales = 1000 FROM public.competitive_ranking WHERE id = pg_temp.v(3)), 'ranking so com o real');
SELECT pg_temp.exige((SELECT sum(deal_count) = 1 FROM public.get_client_purchase_heatmap() WHERE client_name LIKE 'Cliente%Tela'), 'relatorio com acesso do dono so com o real');
SELECT pg_temp.exige(public.demonstracao_definir(true), 'administrador liga a chave');
SELECT pg_temp.exige(public.ve_demonstracao() AND pg_temp.de_teste() = ARRAY[2,1,1,1,1,1] AND pg_temp.reais() = ARRAY[1,1,1], 'com a chave ligada ve tudo');
SELECT pg_temp.exige((SELECT total_sales = 10000 FROM public.competitive_ranking WHERE id = pg_temp.v(3)), 'ranking com a demonstracao');
SELECT pg_temp.exige((SELECT sum(deal_count) = 3 FROM public.get_client_purchase_heatmap() WHERE client_name LIKE 'Cliente%Tela'), 'relatorio com a demonstracao');
SELECT pg_temp.entra(2);
SELECT pg_temp.exige(NOT public.ve_demonstracao() AND pg_temp.de_teste() = ARRAY[0,0,0,0,0,0] AND pg_temp.reais() = ARRAY[1,1,1], 'a chave de um nao vale para o outro');
DO $$ BEGIN
  PERFORM public.demonstracao_definir(true);
  RAISE EXCEPTION 'falhou: gerente ligou a chave';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
SELECT pg_temp.entra(3);
SELECT pg_temp.exige(pg_temp.de_teste() = ARRAY[0,0,0,0,0,0] AND pg_temp.reais() = ARRAY[1,1,1], 'vendedora ve so o proprio dado real');
SELECT pg_temp.entra(4);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.salespeople WHERE id = pg_temp.v(4)), 'a conta de teste ve o proprio cadastro');
<<<<<<< HEAD
ROLLBACK TO SAVEPOINT leitura;

-- com a chave ligada, nada que o administrador faca grava numero de teste
SELECT pg_temp.entra(1), pg_temp.olha(true);
SELECT pg_temp.exige(NOT public.ve_demonstracao(), 'em gravacao a chave nao vale');
INSERT INTO public.race_seasons (id, name, start_date, end_date, status, role_type) VALUES
  ('a7500000-0000-4000-8000-000000000001', 'Corrida Tela', CURRENT_DATE - 5, CURRENT_DATE + 5, 'active', 'closer'),
  ('a7500000-0000-4000-8000-000000000002', 'Corrida vazia', '2001-01-01', '2001-01-02', 'active', 'sdr');
INSERT INTO public.race_cars (salesperson_id, car_number) VALUES (pg_temp.v(3), 93), (pg_temp.v(4), 94);
SELECT private.snapshot_race_daily('a7500000-0000-4000-8000-000000000001');
SELECT pg_temp.exige((SELECT max(total_sales) = 1000 FROM public.race_daily_snapshots WHERE season_id = 'a7500000-0000-4000-8000-000000000001' AND salesperson_id IN (pg_temp.v(3), pg_temp.v(4))), 'foto da corrida so com o real');
SELECT public.finalize_race_season('a7500000-0000-4000-8000-000000000001');
SELECT pg_temp.exige((SELECT s.status = 'finished' AND s.winner_id = pg_temp.v(3) FROM public.race_seasons s WHERE id = 'a7500000-0000-4000-8000-000000000001')
  AND (SELECT count(*) = 1 FROM public.race_events WHERE season_id = 'a7500000-0000-4000-8000-000000000001' AND event_type = 'monthly_champion' AND salesperson_id = pg_temp.v(3)), 'corrida encerra e grava o campeao de verdade');
SELECT public.finalize_race_season('a7500000-0000-4000-8000-000000000002');
SELECT pg_temp.exige((SELECT status = 'finished' AND winner_id IS NULL FROM public.race_seasons WHERE id = 'a7500000-0000-4000-8000-000000000002'), 'sem venda real, encerra sem campeao');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM private.sales_reais WHERE id::text LIKE 'e5000000-%'), 'premio e rotina leem so o real');

-- venda de teste: nem aviso, nem feed, nem medalha, nem aposta, nem batalha; a de verdade avisa
SELECT pg_temp.entra(NULL);
SELECT pg_temp.exige((SELECT count(DISTINCT metadata->>'sale_id') = 1 AND min(metadata->>'sale_id') = 'e5000000-0000-4000-8000-000000000001' FROM public.notifications WHERE type = 'sale_alert' AND metadata->>'sale_id' LIKE 'e5000000-%'), 'so a venda de verdade avisa os colegas');
INSERT INTO public.performance_bets (id, salesperson_id, bet_type, target_value, current_value, status, xp_wagered, xp_multiplier, created_at, starts_at, ends_at)
VALUES ('a7600000-0000-4000-8000-000000000001', pg_temp.v(3), 'revenue', 5000, 0, 'active', 100, 2, now() - interval '1 hour', now() - interval '1 hour', now() + interval '1 day');
UPDATE public.sales SET notes = 'mexeu' WHERE id = 'e5000000-0000-4000-8000-000000000002';
SELECT pg_temp.exige((SELECT status = 'active' AND current_value <= 1000 FROM public.performance_bets WHERE id = 'a7600000-0000-4000-8000-000000000001'), 'aposta so soma venda de verdade');

-- distribuicao: nunca a conta de teste, e venda de teste nao e distribuida
UPDATE public.salespeople SET is_active = false WHERE id <> pg_temp.v(4) AND id <> pg_temp.v(3);
UPDATE public.salespeople SET role = 'hybrid' WHERE id IN (pg_temp.v(3), pg_temp.v(4));
INSERT INTO public.clients (id, name) SELECT ('c5100000-0000-4000-8000-00000000000' || n)::uuid, 'Carteira ' || n FROM generate_series(1, 3) n;
SELECT pg_temp.entra(1);
SELECT pg_temp.exige((SELECT bool_and(r.assigned_to = pg_temp.v(3)) FROM (VALUES (1, 'round_robin'), (2, 'least_loaded'), (3, 'top_performer')) x(n, e),
  LATERAL public.route_unassigned_client_portfolio(('c5100000-0000-4000-8000-00000000000' || x.n)::uuid, x.e) r), 'carteira nunca vai para a conta de teste');
DO $$ BEGIN
  PERFORM public.route_unassigned_client_portfolio('c5000000-0000-4000-8000-000000000001', 'manual', 'b5000000-0000-4000-8000-000000000004');
  RAISE EXCEPTION 'falhou: carteira manual para conta de teste';
EXCEPTION WHEN invalid_parameter_value THEN NULL; END $$;
INSERT INTO public.lead_routing_rules (name, strategy, is_active, priority) VALUES ('Tela', 'round_robin', true, 1);
SELECT pg_temp.entra(NULL);
INSERT INTO public.sales (id, client_name, product_name, amount, status) VALUES ('e5100000-0000-4000-8000-000000000001', 'E2E Sem dono', 'x', 1, 'pending'), ('e5100000-0000-4000-8000-000000000002', 'Lead real', 'x', 1, 'pending');
SELECT pg_temp.exige((SELECT array_agg(COALESCE(right(salesperson_id::text, 1), '-') || eh_teste ORDER BY id) = ARRAY['-true', '3false'] FROM public.sales WHERE id::text LIKE 'e5100000-%'), 'lead real vai para vendedor de verdade; venda de teste fica sem dono e marcada');
=======

-- com a chave ligada, comissao, meta e premio seguem sem dado de teste
SELECT pg_temp.entra(1);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.commissions WHERE sale_id IN ('e5000000-0000-4000-8000-000000000002', 'e5000000-0000-4000-8000-000000000003')), 'chave ligada nao cria comissao');
RESET ROLE;
SELECT pg_temp.exige((SELECT count(*) = 1 FROM private.sales_reais WHERE id::text LIKE 'e5000000-%'), 'premio e rotina leem so o real, com a chave ligada');

-- quem perde o papel de administrador deixa de ver, mesmo com a chave gravada
DELETE FROM public.user_roles WHERE user_id = pg_temp.u(1) AND role = 'admin';
SELECT pg_temp.exige(NOT public.ve_demonstracao(), 'sem o papel, a chave nao vale');
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'admin') ON CONFLICT DO NOTHING;
SELECT pg_temp.exige(public.ve_demonstracao(), 'com o papel de volta, a chave gravada vale');
SELECT pg_temp.exige(NOT public.demonstracao_definir(false), 'administrador desliga');
SELECT pg_temp.exige(NOT public.ve_demonstracao(), 'desligada');
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)

-- resumo mensal separa as duas somas
SELECT pg_temp.exige((SELECT revenue >= 1000 AND demo_revenue >= 16000 AND demo_deals >= 2 FROM public.monthly_sales_summary WHERE month = to_char(now(), 'YYYY-MM')), 'resumo mensal separa a demonstracao');
SELECT 'telas_so_dado_real: OK' AS result;
ROLLBACK;
