-- pre-migration: SELECT (pg_get_functiondef('private.fn_notifica_admins(text, text, text, text, jsonb)'::regprocedure) NOT LIKE '%''financeiro''%')::int
-- Asserções da migration 20270352100000 (aviso de comissão chega ao administrador, e o estorno das outras acontece).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/aviso_de_comissao_paga_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b9520000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e9520000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.avisos(p_tipo text, n int) RETURNS int LANGUAGE sql AS $$
  SELECT count(*)::int FROM public.notifications WHERE type = p_tipo AND user_id = pg_temp.v(9) AND metadata->>'sale_id' = pg_temp.o(n)::text $$;

SELECT set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
INSERT INTO auth.users (id, email) VALUES (pg_temp.v(9), 'adm.comissao@teste.local');
DELETE FROM public.user_roles;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.v(9), 'admin');
INSERT INTO public.salespeople (id, name, email, is_active) SELECT pg_temp.v(n), 'V' || n, 'v' || n || '.comissao@teste.local', true FROM generate_series(1, 2) n;
ALTER TABLE public.quotes DISABLE TRIGGER USER; ALTER TABLE public.sales DISABLE TRIGGER USER; ALTER TABLE public.orders DISABLE TRIGGER USER; ALTER TABLE public.commissions DISABLE TRIGGER USER;
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) SELECT pg_temp.o(n), 'Empresa', 'Caneca', 1000, 'won', pg_temp.v(1) FROM generate_series(1, 2) n;
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, sale_id) SELECT pg_temp.o(n), 'Empresa', 't', 1000, 'approved', pg_temp.v(1), pg_temp.o(n) FROM generate_series(1, 2) n;
INSERT INTO public.orders (id, order_number, status, total, salesperson_id, quote_id) SELECT pg_temp.o(n), 'M-' || n, 'confirmed', 1000, pg_temp.v(1), pg_temp.o(n) FROM generate_series(1, 2) n;
INSERT INTO public.commissions (sale_id, salesperson_id, base_amount, percentage, commission_amount, status, pedido_id) VALUES
  (pg_temp.o(1), pg_temp.v(1), 1000, 5, 50, 'paid', pg_temp.o(1)), (pg_temp.o(1), pg_temp.v(2), 1000, 2, 20, 'pending', pg_temp.o(1)), (pg_temp.o(2), pg_temp.v(1), 1000, 5, 50, 'pending', pg_temp.o(2));
ALTER TABLE public.quotes ENABLE TRIGGER USER; ALTER TABLE public.sales ENABLE TRIGGER USER; ALTER TABLE public.orders ENABLE TRIGGER USER; ALTER TABLE public.commissions ENABLE TRIGGER USER;

-- 1. comissao ja paga avisa o administrador, e a outra e estornada
UPDATE public.orders SET status = 'cancelled' WHERE id = pg_temp.o(1);
SELECT pg_temp.exige((SELECT string_agg(status, ',' ORDER BY status) FROM public.commissions WHERE sale_id = pg_temp.o(1)) = 'cancelled,paid', 'a paga fica, a outra e estornada');
SELECT pg_temp.exige(pg_temp.avisos('comissao_paga_com_pedido_cancelado', 1) = 1, 'o administrador fica sabendo');
UPDATE public.sales SET status = 'cancelled', loss_reason = 'Desistiu da compra' WHERE id = pg_temp.o(1);
SELECT pg_temp.exige(pg_temp.avisos('comissao_paga_com_pedido_cancelado', 1) = 1, 'a venda do mesmo pedido nao repete o aviso');

-- 2. comissao parada sem compra nem nota: o aviso sai, e nao repete antes de 7 dias
SELECT pg_temp.exige(private.fn_alerta_comissao_sem_compra((SELECT id FROM public.commissions WHERE sale_id = pg_temp.o(2))) AND pg_temp.avisos('comissao_sem_compra_ou_nf', 2) = 1, 'aviso de comissao parada');
SELECT pg_temp.exige(NOT private.fn_alerta_comissao_sem_compra((SELECT id FROM public.commissions WHERE sale_id = pg_temp.o(2))) AND pg_temp.avisos('comissao_sem_compra_ou_nf', 2) = 1, 'sem repetir');
SELECT 'aviso_de_comissao_paga: OK' AS result;
ROLLBACK;
