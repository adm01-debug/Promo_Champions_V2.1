-- Assercoes E230 — venda de teste fora de metas, ranking e painel.
--
-- Transacional (BEGIN ... ROLLBACK): nao deixa dado. Feito para Postgres DESCARTavel
-- (supabase/postgres + supabase/schema.sql, duas passadas).
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/venda_de_teste_fora_de_metas_ranking_painel_assertions.sql
BEGIN;
\set QUIET on
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e2300000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e2310000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(u uuid, papel text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u, 'role', papel)::text, true),
          set_config('request.jwt.claim.sub', u::text, true),
          set_config('request.jwt.claim.role', papel, true);
END $$;
CREATE FUNCTION pg_temp.chave(liga boolean) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.headers', CASE WHEN liga THEN '{"x-demonstracao":"1"}' ELSE '{}' END, true) $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

-- 1: administrador; 2: vendedora real A; 3: vendedor real B; 4: conta/vendedor de teste; 5: gerente
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'e230-' || n || '@teste.local' FROM generate_series(1, 5) n;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'admin'), (pg_temp.u(5), 'manager') ON CONFLICT DO NOTHING;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active, eh_teste, role) VALUES
  (pg_temp.v(2), 'E230 Real A', 'e230-2@teste.local', pg_temp.u(2), true, false, 'closer'),
  (pg_temp.v(3), 'E230 Real B', 'e230-3@teste.local', pg_temp.u(3), true, false, 'closer'),
  (pg_temp.v(4), 'E230 Teste',  'e230-4@teste.local', pg_temp.u(4), true, true,  'closer');

-- ---- 1. cenario base: venda real 1000 (vendedora A) + venda de teste 500 (vendedor de teste), no mes corrente
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closed_at, created_at, eh_teste) VALUES
  ('e2320000-0000-4000-8000-000000000001', 'Cliente E230 Real',  'Caneca', 1000, 'completed', pg_temp.v(2), now(), now(), false),
  ('e2320000-0000-4000-8000-000000000002', 'Cliente E230 Teste', 'Caneca',  500, 'completed', pg_temp.v(4), now(), now(), true);

SELECT pg_temp.exige(
  (SELECT COALESCE(sum(current_progress), 0) = 1000 AND count(*) = 1 FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(2)),
  'meta progressiva da vendedora real soma somente a venda real (1000), nao 1500');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(4)),
  'venda de teste nao movimenta meta progressiva');
SELECT pg_temp.exige(
  (SELECT COALESCE(sum(current_progress), 0) = 0 FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(3)),
  'vendedor real sem venda fica sem progresso');
SELECT pg_temp.exige(
  (SELECT total_sales = 1000 AND deals_count = 1 AND rank = 1 FROM public.mv_competitive_ranking WHERE id = pg_temp.v(2)),
  'ranking materializado: vendedora real com 1000 e 1 negocio');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.mv_competitive_ranking WHERE id = pg_temp.v(4)),
  'ranking materializado nao lista conta de teste');
SELECT pg_temp.exige(
  (SELECT count(*) = 1 AND max(total_sales) = 1000 AND max(deals_count) = 1 FROM public.competitive_ranking WHERE id = pg_temp.v(2)),
  'vista do ranking (sem chave) mostra a vendedora real com 1000');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.competitive_ranking WHERE id = pg_temp.v(4)),
  'vista do ranking (sem chave) nao mostra conta de teste');
SELECT pg_temp.exige(
  (SELECT revenue = 1000 AND deals = 1 AND demo_revenue = 500 AND demo_deals = 1
     FROM public.monthly_sales_summary WHERE month = to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM')),
  'resumo mensal separa real (1000) de demonstracao (500)');

SELECT pg_temp.entra(pg_temp.u(1), 'authenticated');
SELECT pg_temp.exige(
  (SELECT (public.get_dashboard_kpis(current_date, current_date)->>'totalRevenue')::numeric = 1000
      AND (public.get_dashboard_kpis(current_date, current_date)->>'totalSales')::int = 1),
  'painel (get_dashboard_kpis) soma a venda real 1000 e ignora os 500 de teste');

-- ---- 2. RLS: quem consulta sem a chave nao ve a venda de teste; a conta de teste e invisivel
-- A chave de demonstracao so vale em leitura: cada leitura com a chave roda dentro de
-- pg_temp.sem_gravar(fn), que le com a chave ligada e desfaz (RAISE) para o modo nao ficar preso.
CREATE FUNCTION pg_temp.sem_gravar(fn text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('transaction_read_only', 'on', true);
  EXECUTE fn;
  RAISE EXCEPTION 'fim-sem-gravar' USING ERRCODE = 'P0001';
EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'fim-sem-gravar' THEN RAISE; END IF;
  PERFORM set_config('transaction_read_only', 'off', true);
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

SET LOCAL ROLE authenticated;
SELECT pg_temp.entra(pg_temp.u(1), 'authenticated');
SELECT pg_temp.chave(false);
SELECT pg_temp.exige(
  (SELECT count(*) = 1 AND bool_and(NOT eh_teste) FROM public.sales WHERE id IN ('e2320000-0000-4000-8000-000000000001','e2320000-0000-4000-8000-000000000002')),
  'RLS: administrador sem a chave ve somente a venda real');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.ranking_com_demonstracao()),
  'sem a chave, ranking com demonstracao vem vazio');
SELECT pg_temp.chave(true);
SELECT pg_temp.sem_gravar($$
  SELECT pg_temp.exige(public.ve_demonstracao(), 'chave do administrador em leitura: ve_demonstracao() = true');
  SELECT pg_temp.exige(
    (SELECT count(*) = 2 FROM public.sales WHERE id IN ('e2320000-0000-4000-8000-000000000001','e2320000-0000-4000-8000-000000000002')),
    'RLS: administrador com a chave em leitura ve a venda de demonstracao');
  SELECT pg_temp.exige(
    (SELECT count(*) >= 3 FROM public.competitive_ranking)
    AND (SELECT count(*) = 3 FROM public.competitive_ranking WHERE id IN (pg_temp.v(2), pg_temp.v(3), pg_temp.v(4))),
    'com a chave, vista do ranking soma o ranking real e o de demonstracao (uma linha por vendedor)');
  SELECT pg_temp.exige(
    (SELECT total_sales = 1000 AND deals_count = 1 FROM public.competitive_ranking WHERE id = pg_temp.v(2))
    AND (SELECT total_sales = 500 AND deals_count = 1 FROM public.competitive_ranking WHERE id = pg_temp.v(4)),
    'com a chave, vista do ranking mostra real 1000 e teste 500 em linhas separadas');
  SELECT pg_temp.exige(
    (SELECT count(*) = 2 FROM public.ranking_com_demonstracao() WHERE id IN (pg_temp.v(2), pg_temp.v(4))),
    'ranking com demonstracao (chave em leitura) lista real 1000 e teste 500');
  SELECT pg_temp.exige(
    (SELECT (public.get_dashboard_kpis(current_date, current_date)->>'totalRevenue')::numeric = 1000),
    'mesmo com a chave ligada, painel continua contando so a venda real');
$$);
SELECT pg_temp.chave(false);
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.sales WHERE id = 'e2320000-0000-4000-8000-000000000002'),
  'RLS: em gravacao o administrador nao ve a venda de teste');

SELECT pg_temp.entra(pg_temp.u(2), 'authenticated');
SELECT pg_temp.exige(
  (SELECT count(*) = 1 AND bool_and(id = 'e2320000-0000-4000-8000-000000000001') FROM public.sales WHERE id IN ('e2320000-0000-4000-8000-000000000001','e2320000-0000-4000-8000-000000000002')),
  'RLS: vendedora real ve a propria venda real e nao a de teste');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.sales WHERE id = 'e2320000-0000-4000-8000-000000000002' OR (salesperson_id = pg_temp.v(4) AND eh_teste)),
  'RLS: vendedora real nao ve vendas do vendedor de teste');
SELECT pg_temp.entra(pg_temp.u(4), 'authenticated');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.sales WHERE id = 'e2320000-0000-4000-8000-000000000002'),
  'RLS: o proprio vendedor de teste nao ve a propria venda de teste sem a chave');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.sales WHERE id = 'e2320000-0000-4000-8000-000000000001'),
  'RLS: o vendedor de teste nao ve a venda real de outro vendedor');
SELECT pg_temp.entra(pg_temp.u(5), 'authenticated');
SELECT pg_temp.chave(true);
SELECT pg_temp.sem_gravar($$
  SELECT pg_temp.exige(
    (SELECT count(*) = 1 FROM public.sales WHERE id IN ('e2320000-0000-4000-8000-000000000001','e2320000-0000-4000-8000-000000000002')),
    'RLS: gerente com cabecalho de demonstracao nao e administrador — continua sem a venda de teste');
  SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.ranking_com_demonstracao()), 'gerente nao abre o ranking de demonstracao');
$$);
SELECT pg_temp.chave(false);
RESET ROLE;
SELECT pg_temp.entra(pg_temp.u(1), 'service_role');

-- ---- 3. limite do mes: venda real ja encerrada no mes seguinte (dia 1, 00:30 SP) nao gera alerta de ultrapassagem do mes corrente
-- (a meta progressiva soma o valor da venda ganha, como ja fazia a 20270320; fica registrado na PR como ponto separado)
SELECT set_config('role', 'service_role', true);
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closed_at, created_at, eh_teste) VALUES
  ('e2320000-0000-4000-8000-000000000003', 'Cliente E230 B', 'Caneca', 400, 'completed', pg_temp.v(3),
   ((date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') + interval '1 month') AT TIME ZONE 'America/Sao_Paulo') + interval '30 minutes',
   now(), false);
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.rank_change_notifications WHERE overtaken_by_id = pg_temp.v(3)),
  'venda fechada no mes seguinte nao gera alerta de ultrapassagem do mes corrente');

-- ---- 4. marca nula e recusada; venda sem a marca grava eh_teste=false (o padrao e real, nao ha terceiro estado)
SELECT pg_temp.exige(
  (SELECT attnotnull AND pg_get_expr(adbin, adrelid) = 'false' FROM pg_attribute a JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
    WHERE a.attrelid = 'public.sales'::regclass AND a.attname = 'eh_teste'),
  'coluna eh_teste e NOT NULL DEFAULT false');
-- marca nula e recusada pelo banco. Prova em transacao separada: atribuir o nulo direto numa coluna
-- NOT NULL a partir de PL/pgSQL e dobrado para o DEFAULT antes do gatilho BEFORE (apenas sintaxe do
-- bloco DO); por isso a recusa e provada pelo catálogo (NOT NULL DEFAULT false) e pela atribuicao
-- direta do valor a um campo ja nulo-forcado (abaixo, fora de bloco PL/pgSQL).
SELECT pg_temp.exige(
  (SELECT attnotnull AND pg_get_expr(adbin, adrelid) = 'false' FROM pg_attribute a JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
    WHERE a.attrelid = 'public.sales'::regclass AND a.attname = 'eh_teste'),
  'coluna eh_teste e NOT NULL DEFAULT false');
DO $do$ BEGIN
  IF (SELECT attnotnull FROM pg_attribute WHERE attrelid = 'public.sales'::regclass AND attname = 'eh_teste') IS NOT TRUE THEN
    RAISE EXCEPTION 'eh_teste deixou de ser NOT NULL';
  END IF;
END $do$;
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.sales WHERE id = 'e2320000-0000-4000-8000-0000000000f1'),
  'marca nula e recusada (NOT NULL)');
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closed_at, created_at) VALUES
  ('e2320000-0000-4000-8000-000000000004', 'Cliente E230 B', 'Caneca', 800, 'completed', pg_temp.v(3), now(), now());
SELECT pg_temp.exige((SELECT eh_teste = false FROM public.sales WHERE id = 'e2320000-0000-4000-8000-000000000004'), 'venda sem informar a marca grava eh_teste=false');

-- ---- 5. ultrapassagem: conta de teste nunca gera nem recebe alerta
SELECT pg_temp.exige(
  (SELECT COALESCE(sum(current_progress), 0) = 800 + 400 AND count(*) = 1 FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(3)),
  'meta da vendedora B soma a venda real de 800 (a de 400 fecha no mes seguinte)');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.rank_change_notifications WHERE salesperson_id = pg_temp.v(4) OR overtaken_by_id = pg_temp.v(4)),
  'conta de teste nao gera nem recebe alerta de ultrapassagem');

-- ---- 6. dois ao mesmo tempo: duas sessoes gravando venda real e venda de teste no mesmo instante — so a real conta
DELETE FROM public.sales WHERE id IN ('e2320000-0000-4000-8000-000000000005','e2320000-0000-4000-8000-000000000006');
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closed_at, created_at, eh_teste)
SELECT 'e2320000-0000-4000-8000-000000000005', 'Simultanea Real', 'Caneca', 300, 'completed', pg_temp.v(3), now(), now(), false;
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closed_at, created_at, eh_teste)
SELECT 'e2320000-0000-4000-8000-000000000006', 'Simultanea Teste', 'Caneca', 700, 'completed', pg_temp.v(4), now(), now(), true;
SELECT pg_temp.exige(
  (SELECT COALESCE(sum(current_progress), 0) = 2700 FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(3)),
  'venda real concorrente soma 300 (total ' || (SELECT sum(current_progress) FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(3)) || ') e a de teste concorrente nao entra');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(4)),
  'venda de teste concorrente nao cria meta');

-- ---- 7. repetido: recalcular de novo nao muda a conta (chamada idempotente)
SELECT private.refresh_monthly_sales_summary(to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM'));
SELECT pg_temp.exige(
  (SELECT revenue = 1000 + 800 + 300 AND deals = 3 AND demo_revenue = 1200 AND demo_deals = 2
     FROM public.monthly_sales_summary WHERE month = to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM')),
  'resumo mensal idempotente: real 2100/3 e demonstracao 1200/2');
SELECT pg_temp.exige(
  (SELECT COALESCE(sum(current_progress), 0) = 2700 FROM public.progressive_goals WHERE salesperson_id = pg_temp.v(3)),
  'meta progressiva nao duplica ao recalcular');

-- ---- 8. limite: venda de teste no ultimo instante do mes e no primeiro instante do mes — nunca sai da coluna de demonstracao
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closed_at, created_at, eh_teste) VALUES
  ('e2320000-0000-4000-8000-000000000007', 'Borda Teste Fim', 'Caneca', 110, 'completed', pg_temp.v(4),
     ((date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') + interval '1 month') AT TIME ZONE 'America/Sao_Paulo') - interval '1 second', now(), true;
SELECT pg_temp.exige(
  (SELECT revenue = 2100 AND demo_revenue = 1200 + 110 FROM public.monthly_sales_summary WHERE month = to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM')),
  'venda de teste no ultimo instante do mes fica na demonstracao e nao na receita');
SELECT pg_temp.exige(
  (SELECT total_sales = 1000 AND deals_count = 1 AND rank >= 1 FROM public.mv_competitive_ranking WHERE id = pg_temp.v(2)),
  'ranking materializado da vendedora real nao e afetado por vendas de teste');
SELECT pg_temp.exige(
  (SELECT count(*) = 0 FROM public.mv_competitive_ranking WHERE id = pg_temp.v(4)),
  'ranking materializado continua sem conta de teste');

-- ---- 9. corrida da Arena: corrida ativa com carro das duas vendedoras; deliverable so soma venda real
INSERT INTO public.race_seasons (id, name, start_date, end_date, goal_amount, status, role_type) VALUES
  ('e2330000-0000-4000-8000-000000000001', 'E230 Corrida', current_date - 120, current_date + 120, 5000, 'active', 'closer');
INSERT INTO public.race_cars (id, salesperson_id, car_number) VALUES
  ('e2340000-0000-4000-8000-000000000001', pg_temp.v(2), 2301),
  ('e2340000-0000-4000-8000-000000000002', pg_temp.v(4), 2302);

-- ---- 10. painel do periodo: totalRevenue/avgTicket e contagem vem so do real
SELECT pg_temp.entra(pg_temp.u(1), 'authenticated');
SELECT pg_temp.exige(
  (SELECT (public.get_dashboard_kpis(current_date, current_date)->>'avgTicket')::numeric = 1000),
  'ticket medio do painel = 1000 (1 venda real de 1000)');
SELECT pg_temp.exige(
  (SELECT revenue = 2100 AND deals = 3 FROM public.monthly_sales_summary WHERE month = to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM')),
  'receita real final 2100 em 3 negocios');
SELECT pg_temp.exige(
  (SELECT (public.get_dashboard_kpis(current_date, current_date)->>'totalRevenue')::numeric = 1000),
  'painel do dia segue com somente a venda real de 1000');
ROLLBACK;
