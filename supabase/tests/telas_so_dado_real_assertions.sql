-- pre-migration: SELECT (to_regprocedure('public.ve_demonstracao()') IS NOT NULL)::int
-- Asserções da migration 20270348000000 (telas só com dado real; chave "mostrar demonstração").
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
  PERFORM set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text, true),
          set_config('request.jwt.claim.sub', pg_temp.u(n)::text, true), set_config('request.jwt.claim.role', 'authenticated', true);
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
  ('e5000000-0000-4000-8000-000000000003', 'Cliente Tela', 'Caneca', 7000, 'completed', pg_temp.v(4), NULL);
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, client_id) VALUES
  ('d5000000-0000-4000-8000-000000000001', 'Cliente Tela', 't', 10, 'draft', pg_temp.v(3), NULL), ('d5000000-0000-4000-8000-000000000002', 'Cliente Demo Tela', 't', 10, 'draft', pg_temp.v(3), 'c5000000-0000-4000-8000-000000000002');
INSERT INTO public.orders (id, order_number, status, total, quote_id, salesperson_id) VALUES
  ('d5000000-0000-4000-8000-000000000001', 'TELA-1', 'pending', 10, 'd5000000-0000-4000-8000-000000000001', pg_temp.v(3)), ('d5000000-0000-4000-8000-000000000002', 'TELA-2', 'pending', 10, 'd5000000-0000-4000-8000-000000000002', pg_temp.v(3));
REFRESH MATERIALIZED VIEW public.mv_competitive_ranking;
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
SELECT pg_temp.entra(3);
SELECT pg_temp.exige(pg_temp.de_teste() = ARRAY[0,0,0,0,0,0] AND pg_temp.reais() = ARRAY[1,1,1], 'vendedora ve so o proprio dado real');
SELECT pg_temp.entra(4);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.salespeople WHERE id = pg_temp.v(4)), 'a conta de teste ve o proprio cadastro');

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

-- resumo mensal separa as duas somas
SELECT pg_temp.exige((SELECT revenue >= 1000 AND demo_revenue >= 16000 AND demo_deals >= 2 FROM public.monthly_sales_summary WHERE month = to_char(now(), 'YYYY-MM')), 'resumo mensal separa a demonstracao');
SELECT 'telas_so_dado_real: OK' AS result;
ROLLBACK;
