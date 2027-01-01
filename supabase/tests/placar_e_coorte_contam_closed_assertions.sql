-- pre-migration: SELECT (pg_get_functiondef('private.compute_cohort_retention(uuid,integer)'::regprocedure) LIKE '%deal_status%')::int
-- Asserções da migration 20270411000000 (coorte, batalha e aposta contam toda venda ganha:
-- 'completed', 'won' e 'closed').
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/placar_e_coorte_contam_closed_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;

INSERT INTO auth.users (id, email) VALUES ('a9400000-0000-4000-8000-000000000001', 'placar@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES ('a9400000-0000-4000-8000-000000000001', 'admin') ON CONFLICT DO NOTHING;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active, eh_teste)
VALUES ('b9400000-0000-4000-8000-000000000001', 'Vendedora Placar', 'placar@teste.local', 'a9400000-0000-4000-8000-000000000001', true, false);

-- duas batalhas e duas apostas em andamento, abertas antes das vendas
INSERT INTO public.sales_battles (id, title, metric, status, starts_at, ends_at) VALUES
  ('c9400000-0000-4000-8000-000000000001', 'Faturamento', 'revenue', 'active', now() - interval '1 hour', now() + interval '1 day'),
  ('c9400000-0000-4000-8000-000000000002', 'Negocios', 'deals', 'active', now() - interval '1 hour', now() + interval '1 day');
INSERT INTO public.battle_participants (battle_id, salesperson_id)
SELECT id, 'b9400000-0000-4000-8000-000000000001' FROM public.sales_battles WHERE id::text LIKE 'c9400000-%';
INSERT INTO public.performance_bets (id, salesperson_id, bet_type, target_value, current_value, status, xp_wagered, xp_multiplier, created_at, starts_at, ends_at)
SELECT ('d9400000-0000-4000-8000-00000000000' || n)::uuid, 'b9400000-0000-4000-8000-000000000001', tipo, 1000000, 0, 'active', 10, 2,
       now() - interval '1 hour', now() - interval '1 hour', now() + interval '1 day'
  FROM (VALUES (1, 'revenue'), (2, 'deals')) x(n, tipo);

-- ganhas nas três grafias (1700 em 3 vendas) e uma perdida, que não conta
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES
  ('e9400000-0000-4000-8000-000000000001', 'Coorte Closed', 'Caneca', 1000, 'closed', 'b9400000-0000-4000-8000-000000000001'),
  ('e9400000-0000-4000-8000-000000000002', 'Coorte Won', 'Caneca', 500, 'won', 'b9400000-0000-4000-8000-000000000001'),
  ('e9400000-0000-4000-8000-000000000003', 'Coorte Completed', 'Caneca', 200, 'completed', 'b9400000-0000-4000-8000-000000000001'),
  ('e9400000-0000-4000-8000-000000000004', 'Coorte Perdida', 'Caneca', 999, 'lost', 'b9400000-0000-4000-8000-000000000001');

SELECT pg_temp.exige((SELECT array_agg(p.current_score ORDER BY b.metric) = ARRAY[3, 1700]
    FROM public.battle_participants p JOIN public.sales_battles b ON b.id = p.battle_id
   WHERE p.salesperson_id = 'b9400000-0000-4000-8000-000000000001'), 'placar da batalha soma closed, won e completed');
-- em sales há três gatilhos que gravam aposta; sem os outros dois, sobra só handle_performance_update
ALTER TABLE public.sales DISABLE TRIGGER update_bets_on_sale;
ALTER TABLE public.sales DISABLE TRIGGER tr_sync_bets_sales;
UPDATE public.performance_bets SET current_value = 0 WHERE id::text LIKE 'd9400000-%';
UPDATE public.sales SET notes = 'recalcula' WHERE id = 'e9400000-0000-4000-8000-000000000001';
SELECT pg_temp.exige((SELECT array_agg(current_value ORDER BY bet_type) = ARRAY[3, 1700]::numeric[]
    FROM public.performance_bets WHERE id::text LIKE 'd9400000-%'), 'gatilho da aposta soma closed, won e completed');
ALTER TABLE public.sales ENABLE TRIGGER update_bets_on_sale;
ALTER TABLE public.sales ENABLE TRIGGER tr_sync_bets_sales;

UPDATE public.performance_bets SET current_value = 0 WHERE id::text LIKE 'd9400000-%';
SELECT private.update_performance_bet_progress();
SELECT pg_temp.exige((SELECT array_agg(current_value ORDER BY bet_type) = ARRAY[3, 1700]::numeric[]
    FROM public.performance_bets WHERE id::text LIKE 'd9400000-%'), 'rotina da aposta soma closed, won e completed');

-- relatório de coorte, chamado como a tela chama
INSERT INTO public.cohort_analyses (id, owner_id, name, period_type)
VALUES ('f9400000-0000-4000-8000-000000000001', 'a9400000-0000-4000-8000-000000000001', 'Coorte', 'month');
SELECT set_config('request.jwt.claims', '{"sub":"a9400000-0000-4000-8000-000000000001","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', 'a9400000-0000-4000-8000-000000000001', true),
       set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;
SELECT pg_temp.exige((SELECT sum(customers) = 3 FROM public.compute_cohort_retention('f9400000-0000-4000-8000-000000000001', 1)
   WHERE cohort_period = to_char(date_trunc('month', now()), 'YYYY-MM-DD') AND period_offset = 0), 'coorte conta o cliente de venda closed, won e completed');
RESET ROLE;

SELECT 'placar_e_coorte_contam_closed: OK' AS result;
ROLLBACK;
