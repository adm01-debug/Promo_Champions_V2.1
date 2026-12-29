-- pre-migration: SELECT (prosecdef)::int FROM pg_proc WHERE oid = 'public.auto_create_sale_followup()'::regprocedure
-- Asserções da migration 20270359000000 (retorno de pós-venda em toda venda ganha).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/retorno_de_pos_venda_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b9590000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.s(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e9590000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.agenda(n int) RETURNS int LANGUAGE sql AS $$ SELECT count(*)::int FROM public.agenda_events WHERE sale_id = pg_temp.s(n) $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

INSERT INTO auth.users (id, email) VALUES (pg_temp.v(9), 'gestor.pos@teste.local');
DELETE FROM public.user_roles;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.v(9), 'admin');
INSERT INTO public.salespeople (id, name, email, is_active) VALUES (pg_temp.v(1), 'Vendedora', 'pos@teste.local', true);
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
-- 1 quadro; 2 orcamento aprovado; 3 concluida; 4 sem vendedor; 5 perdida; 6 de teste
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, eh_teste)
SELECT pg_temp.s(n), 'Empresa', 'Caneca', 100, 'negotiation', CASE WHEN n <> 4 THEN pg_temp.v(1) END, n = 6 FROM generate_series(1, 6) n;

-- o gestor arrasta o cartao da vendedora: o compromisso e dela
SELECT set_config('request.jwt.claims', json_build_object('sub', pg_temp.v(9), 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', pg_temp.v(9)::text, true), set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;
UPDATE public.sales SET status = 'won' WHERE id = pg_temp.s(1);
RESET ROLE;
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(salesperson_id = pg_temp.v(1) AND event_type = 'follow_up' AND status = 'pending' AND scheduled_at::date = (now() + interval '7 days')::date AND title = 'Follow-up Pós-Venda: Caneca')
  FROM public.agenda_events WHERE sale_id = pg_temp.s(1)), 'venda concluida no quadro cria o retorno em 7 dias');

SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
UPDATE public.sales SET status = 'closed' WHERE id = pg_temp.s(2);
UPDATE public.sales SET status = 'completed' WHERE id = pg_temp.s(3);
-- o mural de vitorias exige vendedor; aqui interessa so a agenda
ALTER TABLE public.sales DISABLE TRIGGER tr_victory_sale;
ALTER TABLE public.sales DISABLE TRIGGER tr_notify_sale_victory;
UPDATE public.sales SET status = 'won' WHERE id IN (pg_temp.s(4), pg_temp.s(6));
ALTER TABLE public.sales ENABLE TRIGGER tr_victory_sale;
ALTER TABLE public.sales ENABLE TRIGGER tr_notify_sale_victory;
UPDATE public.sales SET status = 'cancelled', loss_reason = 'Preço alto' WHERE id = pg_temp.s(5);
SELECT pg_temp.exige((SELECT string_agg(pg_temp.agenda(n)::text, '' ORDER BY n) FROM generate_series(1, 6) n) = '111000', 'um por venda ganha: ' || (SELECT string_agg(pg_temp.agenda(n)::text, '' ORDER BY n) FROM generate_series(1, 6) n));
SELECT pg_temp.exige((SELECT status = 'won' FROM public.sales WHERE id = pg_temp.s(4)), 'venda sem vendedor fecha assim mesmo');

-- ganha que vira concluida, ou reaberta e ganha de novo, nao repete; com o primeiro ja feito, nasce outro
UPDATE public.sales SET status = 'completed' WHERE id = pg_temp.s(1);
UPDATE public.sales SET status = 'negotiation' WHERE id = pg_temp.s(2);
UPDATE public.sales SET status = 'won' WHERE id = pg_temp.s(2);
SELECT pg_temp.exige(pg_temp.agenda(1) = 1 AND pg_temp.agenda(2) = 1, 'sem repetir');
UPDATE public.agenda_events SET status = 'completed' WHERE sale_id = pg_temp.s(2);
UPDATE public.sales SET status = 'negotiation' WHERE id = pg_temp.s(2);
UPDATE public.sales SET status = 'won' WHERE id = pg_temp.s(2);
SELECT pg_temp.exige(pg_temp.agenda(2) = 2, 'venda nova, retorno novo');
SELECT 'retorno_de_pos_venda: OK' AS result;
ROLLBACK;
