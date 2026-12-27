-- pre-migration: SELECT (to_regprocedure('private.pedido_e_de_teste(uuid)') IS NOT NULL)::int
-- Asserções da migration 20270346000000 (vendedor de verdade nas filas; pedido de teste não sai).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/vendedor_e_pedido_de_teste_assertions.sql
BEGIN;
SET CONSTRAINTS public.trg_publica_pedido_formalizado IMMEDIATE;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b3000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.p(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d3000000-0000-4000-8000-00000000000' || n)::uuid $$;

INSERT INTO auth.users (id, email) SELECT ('a3000000-0000-4000-8000-00000000000' || n)::uuid, 'vend' || n || '.fila@teste.local' FROM generate_series(1, 2) n;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active, eh_teste) VALUES
  (pg_temp.v(1), 'Vendedora Um', 'vend1.fila@teste.local', 'a3000000-0000-4000-8000-000000000001', true, false),
  (pg_temp.v(2), 'Vendedor Dois', 'vend2.fila@teste.local', 'a3000000-0000-4000-8000-000000000002', true, false),
  (pg_temp.v(3), 'Conta de Teste', 'robo.fila@teste.local', NULL, true, true);
INSERT INTO auth.users (id, email) VALUES ('a3000000-0000-4000-8000-000000000009', 'gerente.fila@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES ('a3000000-0000-4000-8000-000000000009', 'manager') ON CONFLICT DO NOTHING;
INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em) VALUES (pg_temp.v(1), 'dp-um', gen_random_uuid(), now());

-- 1 e 2: vendedores de verdade; 3: conta de teste; 4: sem vendedor, com o prefixo dos testes; 5: cliente de teste
INSERT INTO public.clients (id, name, eh_teste) VALUES ('c3000000-0000-4000-8000-000000000005', 'Cliente marcado', true);
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, client_id) VALUES
  (pg_temp.p(1), 'Empresa A', 't', 10, 'draft', pg_temp.v(1), NULL), (pg_temp.p(2), 'Empresa B', 't', 10, 'draft', pg_temp.v(2), NULL),
  (pg_temp.p(3), 'Empresa C', 't', 10, 'draft', pg_temp.v(3), NULL), (pg_temp.p(4), 'E2E Validation', 't', 10, 'draft', NULL, NULL),
  (pg_temp.p(5), 'Empresa E', 't', 10, 'draft', pg_temp.v(1), 'c3000000-0000-4000-8000-000000000005');
SELECT pg_temp.exige((SELECT array_agg(eh_teste ORDER BY id) = ARRAY[false, false, true, true, true] FROM public.quotes WHERE id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n)), 'orcamento herda a marca');
INSERT INTO public.orders (id, order_number, status, total, quote_id, salesperson_id, client_id, credit_status)
SELECT q.id, 'FILA-' || right(q.id::text, 1), 'pending', 10, q.id, q.created_by, q.client_id, 'aguardando_credito'
  FROM public.quotes q WHERE q.id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n);
SELECT pg_temp.exige((SELECT array_agg(eh_teste ORDER BY id) = ARRAY[false, false, true, true, true] FROM public.orders WHERE id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n)), 'pedido herda a marca');

SELECT pg_temp.exige(NOT private.orcamento_e_de_teste(NULL, pg_temp.v(1), 'E2E Comercio Ltda'), 'nome do cliente nao marca pedido de vendedor de verdade');

-- credito: cada pedido com o proprio vendedor, e so os de verdade
UPDATE public.orders SET credit_status = 'aguardando_credito' WHERE id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n);
SELECT pg_temp.exige((SELECT array_agg(x.payload->>'vendedor_email' || '|' || COALESCE(x.payload->>'dp_colaborador_id', 'sem dp') ORDER BY x.order_id)
    = ARRAY['vend1.fila@teste.local|dp-um', 'vend2.fila@teste.local|sem dp'] FROM public.credit_outbox x WHERE x.order_id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n)), 'credito leva o vendedor do pedido');
-- venda e compra
UPDATE public.orders SET credit_status = 'aprovado', status = 'confirmed' WHERE id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n);
SELECT pg_temp.exige((SELECT array_agg(x.payload->>'vendedor_email' ORDER BY x.order_id) = ARRAY['vend1.fila@teste.local', 'vend2.fila@teste.local']
    FROM public.sales_outbox x WHERE x.order_id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n)), 'venda leva o vendedor do pedido');
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price) SELECT pg_temp.p(n), 'Caneca', 1, 10 FROM generate_series(1, 5) n;
SELECT pg_temp.exige((SELECT array_agg(right(x.order_id::text, 1) ORDER BY x.order_id) = ARRAY['1', '2'] AND min(x.payload->>'dp_colaborador_id') = 'dp-um'
    FROM public.supply_outbox x WHERE x.order_id IN (SELECT pg_temp.p(n) FROM generate_series(1, 5) n)), 'compra so de pedido de verdade');
-- o que ficou retido aparece para a gestao, uma vez por pedido; o da conta de teste (3) nao avisa
SELECT pg_temp.exige((SELECT array_agg(right(n.metadata->>'order_id', 1) ORDER BY n.metadata->>'order_id') = ARRAY['4', '5']
    FROM public.notifications n WHERE n.type = 'pedido_de_teste' AND n.user_id = 'a3000000-0000-4000-8000-000000000009'), 'pedido retido aparece para a gestao');
-- barramento
SELECT pg_temp.exige((SELECT array_agg(DISTINCT right(b.ids->>'champions_pedido_id', 1) ORDER BY right(b.ids->>'champions_pedido_id', 1)) = ARRAY['1', '2']
    FROM public.outbox b WHERE b.ids->>'champions_pedido_id' LIKE 'd3000000-%'), 'barramento so de pedido de verdade');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.evento_publicacao_falha f WHERE f.ids->>'champions_pedido_id' IN (pg_temp.p(3)::text, pg_temp.p(4)::text, pg_temp.p(5)::text)), 'teste nao vira pendencia');

-- pedido antigo, sem a marca, tambem nao sai
ALTER TABLE public.orders DISABLE TRIGGER trg_orders_herda_marca_de_teste;
INSERT INTO public.orders (id, order_number, status, total, salesperson_id) VALUES (pg_temp.p(6), 'FILA-6', 'pending', 10, pg_temp.v(3));
ALTER TABLE public.orders ENABLE TRIGGER trg_orders_herda_marca_de_teste;
SELECT pg_temp.exige((SELECT NOT eh_teste FROM public.orders WHERE id = pg_temp.p(6)) AND private.pedido_e_de_teste(pg_temp.p(6)), 'pedido antigo e reconhecido pelo vendedor');

-- a marca que veio do vendedor acompanha a troca de vendedor; a posta de outro jeito fica
UPDATE public.quotes SET created_by = pg_temp.v(2) WHERE id = pg_temp.p(3);
UPDATE public.orders SET salesperson_id = pg_temp.v(2) WHERE id = pg_temp.p(3);
SELECT pg_temp.exige((SELECT NOT q.eh_teste AND NOT o.eh_teste FROM public.quotes q JOIN public.orders o ON o.quote_id = q.id WHERE q.id = pg_temp.p(3)), 'passou para vendedor de verdade: deixa de ser teste');
UPDATE public.orders SET salesperson_id = pg_temp.v(3) WHERE id = pg_temp.p(3);
SELECT pg_temp.exige((SELECT eh_teste FROM public.orders WHERE id = pg_temp.p(3)), 'voltou para a conta de teste: volta a marca');
UPDATE public.orders SET eh_teste = true WHERE id = pg_temp.p(2);
UPDATE public.orders SET salesperson_id = pg_temp.v(1) WHERE id = pg_temp.p(2);
SELECT pg_temp.exige((SELECT eh_teste FROM public.orders WHERE id = pg_temp.p(2)), 'marca posta pelo sistema fica na troca de vendedor');

-- quem esta logado nao escolhe a marca
SELECT set_config('request.jwt.claims', '{"sub":"a3000000-0000-4000-8000-000000000001","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', 'a3000000-0000-4000-8000-000000000001', true), set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;
UPDATE public.quotes SET eh_teste = true WHERE id = pg_temp.p(1);
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, eh_teste) VALUES (pg_temp.p(7), 'Empresa G', 't', 10, 'draft', pg_temp.v(1), true);
SELECT pg_temp.exige((SELECT count(*) = 2 AND NOT bool_or(eh_teste) FROM public.quotes WHERE id IN (pg_temp.p(1), pg_temp.p(7))), 'vendedor nao marca o proprio orcamento como teste');
RESET ROLE;
SELECT 'vendedor_e_pedido_de_teste: OK' AS result;
ROLLBACK;
