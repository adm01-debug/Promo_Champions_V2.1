-- pre-migration: SELECT (to_regprocedure('public.admin_marca_de_teste_definir(uuid, boolean, text)') IS NOT NULL)::int
-- Asserções da migration 20270350000000 (o administrador corrige a marca de teste de um cliente).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/administrador_corrige_marca_de_teste_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a5000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b5000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.c(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('c5000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.s(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e5000000-0000-4000-8000-00000000000' || n)::uuid $$;
-- n nulo = o servico (sem usuario)
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
          set_config('request.jwt.claim.sub', CASE WHEN n IS NULL THEN '' ELSE pg_temp.u(n)::text END, true),
          set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'service_role' ELSE 'authenticated' END, true);
END $$;
CREATE FUNCTION pg_temp.recusa(p_cliente uuid, p_teste boolean, p_motivo text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM public.admin_marca_de_teste_definir(p_cliente, p_teste, p_motivo);
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '[' || p_codigo || ']%' THEN RAISE; END IF;
END $$;

INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'u' || n || '.marca@teste.local' FROM generate_series(1, 3) n;
DELETE FROM public.user_roles WHERE user_id IN (SELECT pg_temp.u(n) FROM generate_series(1, 3) n);
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'admin'), (pg_temp.u(2), 'manager'), (pg_temp.u(3), 'salesperson');
DELETE FROM public.salespeople WHERE auth_user_id IN (SELECT pg_temp.u(n) FROM generate_series(1, 3) n);
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active, eh_teste, commission_rate) VALUES
  (pg_temp.v(1), 'Vendedora', 'v1.marca@teste.local', pg_temp.u(3), true, false, 4),
  (pg_temp.v(2), 'Conta de Teste', 'v2.marca@teste.local', NULL, true, true, 4);
INSERT INTO public.clients (id, name, email, eh_teste) VALUES
  (pg_temp.c(1), 'Marcado por engano', 'compras@empresa-um.com.br', true),
  (pg_temp.c(2), 'De teste mesmo', 'b@empresademo2.com', true),
  (pg_temp.c(3), 'De verdade', 'compras@empresa-tres.com.br', false);
SELECT pg_temp.entra(NULL);

-- vendas: 1 ganha com comissao antiga bloqueada, a 10% (a regra de hoje daria 4%); 2 ganha sem comissao; 3 aberta; 4 da conta de teste;
-- 5 sem cliente no registro, so pelo orcamento; 6 de outro cliente de teste; 7 com a comissao cancelada. Pedido de cliente novo nasce
-- esperando o credito do Financeiro: 1 e 2 sao os que ficaram sem envio.
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, client_id) VALUES
  (pg_temp.s(1), 'Marcado', 'Caneca', 1000, 'completed', pg_temp.v(1), pg_temp.c(1)),
  (pg_temp.s(2), 'Marcado', 'Caneca', 2000, 'completed', pg_temp.v(1), pg_temp.c(1)),
  (pg_temp.s(3), 'Marcado', 'Caneca', 3000, 'pending', pg_temp.v(1), pg_temp.c(1)),
  (pg_temp.s(4), 'Marcado', 'Caneca', 4000, 'completed', pg_temp.v(2), pg_temp.c(1)),
  (pg_temp.s(5), 'Marcado', 'Caneca', 500, 'pending', pg_temp.v(1), NULL),
  (pg_temp.s(6), 'Outro', 'Caneca', 600, 'completed', pg_temp.v(1), pg_temp.c(2)),
  (pg_temp.s(7), 'Marcado', 'Caneca', 700, 'completed', pg_temp.v(1), pg_temp.c(1));
UPDATE public.sales SET eh_teste = true WHERE id = pg_temp.s(5);
ALTER TABLE public.commissions DISABLE TRIGGER trg_commissions_de_teste;
INSERT INTO public.commissions (sale_id, salesperson_id, base_amount, percentage, commission_amount, status, eh_teste) VALUES
  (pg_temp.s(1), pg_temp.v(1), 1000, 10, 100, 'pending', true),
  (pg_temp.s(7), pg_temp.v(1), 700, 10, 70, 'cancelled', true),
  (pg_temp.s(4), pg_temp.v(2), 4000, 4, 160, 'pending', true),
  (pg_temp.s(6), pg_temp.v(1), 600, 4, 24, 'pending', true);
ALTER TABLE public.commissions ENABLE TRIGGER trg_commissions_de_teste;
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, client_id, sale_id) VALUES
  (pg_temp.s(1), 'Marcado', 't', 1000, 'draft', pg_temp.v(1), pg_temp.c(1), pg_temp.s(5)),
  (pg_temp.s(2), 'Marcado', 't', 10, 'draft', pg_temp.v(1), pg_temp.c(1), NULL),
  (pg_temp.s(4), 'Marcado', 't', 4000, 'draft', pg_temp.v(2), pg_temp.c(1), NULL),
  (pg_temp.s(6), 'Outro', 't', 600, 'draft', pg_temp.v(1), pg_temp.c(2), NULL);
INSERT INTO public.orders (id, order_number, status, total, client_id, quote_id, salesperson_id, credit_status) VALUES
  (pg_temp.s(1), 'M-1', 'pending', 1000, pg_temp.c(1), pg_temp.s(1), pg_temp.v(1), 'nao_aplicavel'),
  (pg_temp.s(2), 'M-2', 'pending', 10, NULL, pg_temp.s(2), pg_temp.v(1), 'nao_aplicavel'),
  (pg_temp.s(4), 'M-4', 'pending', 4000, pg_temp.c(1), pg_temp.s(4), pg_temp.v(2), 'nao_aplicavel'),
  (pg_temp.s(6), 'M-6', 'pending', 600, pg_temp.c(2), pg_temp.s(6), pg_temp.v(1), 'nao_aplicavel');
SELECT pg_temp.exige((SELECT bool_and(eh_teste) FROM public.orders WHERE order_number LIKE 'M-_'), 'todo pedido nasce de teste');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.credit_outbox WHERE order_id = pg_temp.s(1)), 'pedido de teste nao foi ao Financeiro');

-- 1. so o administrador, com motivo
SELECT pg_temp.entra(NULL);
SELECT pg_temp.recusa(pg_temp.c(1), false, 'Cliente real, conferido', 'NOT_AUTHENTICATED');
SELECT pg_temp.entra(n), pg_temp.recusa(pg_temp.c(1), false, 'Cliente real, conferido', 'SO_ADMINISTRADOR') FROM generate_series(2, 3) n;
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['admin_marca_de_teste_clientes', 'admin_marca_de_teste_historico'] LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I()', f);
      RAISE EXCEPTION 'falhou: % abriu para quem nao e administrador', f;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
END $$;
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa(pg_temp.c(1), false, E' \n\u00a0 engano \t ', 'MOTIVO_INVALIDO');
SELECT pg_temp.recusa(pg_temp.c(1), false, repeat('x', 501), 'MOTIVO_INVALIDO');
SELECT pg_temp.recusa(pg_temp.c(1), NULL, 'Cliente real, conferido', 'MARCA_INVALIDA');
SELECT pg_temp.recusa(pg_temp.c(9), false, 'Cliente real, conferido', 'CLIENTE_NAO_ENCONTRADO');
SELECT pg_temp.recusa(pg_temp.c(3), false, 'Cliente real, conferido', 'SEM_MUDANCA');
SELECT pg_temp.recusa(pg_temp.c(3), true, 'Quero esconder a venda dele', 'NAO_FOI_TIRADA');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM private.marca_de_teste_historico WHERE client_id IN (pg_temp.c(1), pg_temp.c(3))), 'recusa nao deixa registro');

-- 2. a tela diz antes o que vai mudar
CREATE TEMP TABLE previa AS SELECT * FROM public.admin_marca_de_teste_clientes() WHERE client_id IN (pg_temp.c(1), pg_temp.c(3));
SELECT pg_temp.exige((SELECT count(*) = 1 FROM previa), 'so cliente marcado aparece');
SELECT pg_temp.exige((SELECT (orcamentos, pedidos, vendas, comissoes, valor_comissoes, vendas_sem_comissao, continuam_de_teste) = (2::bigint, 2::bigint, 5::bigint, 1::bigint, 100::numeric, 1::bigint, 3::bigint) FROM previa), 'previa confere');

-- 3. pelo proprio usuario, como a tela faz: nem o administrador muda a marca direto na tabela
SET LOCAL ROLE authenticated;
UPDATE public.sales SET eh_teste = false WHERE id = pg_temp.s(1);
RESET ROLE;
SELECT pg_temp.exige((SELECT eh_teste FROM public.sales WHERE id = pg_temp.s(1)), 'gravacao direta nao tira a marca');

SET LOCAL ROLE authenticated;
CREATE TEMP TABLE efeito AS SELECT public.admin_marca_de_teste_definir(pg_temp.c(1), false, E'  Cliente real, conferido com o vendedor \n') AS j;
RESET ROLE;
SELECT pg_temp.exige((SELECT j = '{"orcamentos":2,"pedidos":2,"vendas":5,"comissoes":1,"comissoes_novas":1,"valor_comissoes":180.00,"continuam_de_teste":3,"pedidos_sem_envio":2}'::jsonb FROM efeito), 'efeito: ' || (SELECT j::text FROM efeito));
SELECT pg_temp.exige((SELECT NOT eh_teste FROM public.clients WHERE id = pg_temp.c(1)), 'cliente sem a marca');
SELECT pg_temp.exige((SELECT array_agg(eh_teste ORDER BY id) = ARRAY[false, false, false, true, false, true, false] FROM public.sales WHERE id IN (SELECT pg_temp.s(n) FROM generate_series(1, 7) n)), 'vendas dele saem; a da conta de teste e a do outro cliente ficam');
SELECT pg_temp.exige((SELECT array_agg(eh_teste ORDER BY id) = ARRAY[false, false, true, true] FROM public.quotes WHERE id IN (SELECT pg_temp.s(n) FROM generate_series(1, 6) n)), 'orcamentos');
SELECT pg_temp.exige((SELECT array_agg(eh_teste ORDER BY order_number) = ARRAY[false, false, true, true] FROM public.orders WHERE order_number LIKE 'M-_'), 'pedidos');

-- 4. comissao: a antiga libera com o mesmo valor, a que faltava nasce, e nenhuma e aprovada sozinha
SELECT pg_temp.exige((SELECT jsonb_agg(jsonb_build_array(right(sale_id::text, 1), commission_amount, status, eh_teste) ORDER BY sale_id) = '[["1", 100.00, "pending", false], ["2", 80.00, "pending", false], ["4", 160.00, "pending", true], ["6", 24.00, "pending", true], ["7", 70.00, "cancelled", false]]'::jsonb
  FROM public.commissions WHERE sale_id IN (SELECT pg_temp.s(n) FROM generate_series(1, 7) n)), 'comissoes');
SELECT pg_temp.exige((SELECT percentage = 10 AND base_amount = 1000 AND rule_id IS NULL AND NOT needs_review FROM public.commissions WHERE sale_id = pg_temp.s(1)), 'comissao antiga nao e recalculada');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.credit_outbox WHERE order_id IN (SELECT pg_temp.s(n) FROM generate_series(1, 6) n))
  AND (SELECT count(*) = 0 FROM public.sales_outbox WHERE order_id IN (SELECT pg_temp.s(n) FROM generate_series(1, 6) n)), 'tirar a marca nao envia pedido a outro setor');

-- 5. o registro guarda quem, quando, por que e o efeito; a permissao da correcao nao sobra
SELECT pg_temp.exige((SELECT count(*) = 0 FROM private.marca_de_teste_correcao), 'permissao da correcao some ao terminar');
SELECT pg_temp.exige((SELECT (nome, de_teste, motivo, feito_por, pode_devolver) = ('Marcado por engano', false, 'Cliente real, conferido com o vendedor', 'u1.marca@teste.local', true) AND efeito = (SELECT j FROM efeito)
  FROM public.admin_marca_de_teste_historico() WHERE client_id = pg_temp.c(1)), 'historico');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.admin_marca_de_teste_clientes() WHERE client_id = pg_temp.c(1)), 'sai da lista de marcados');
SELECT pg_temp.recusa(pg_temp.c(1), false, 'Cliente real, conferido', 'SEM_MUDANCA');
SET LOCAL ROLE authenticated;
UPDATE public.sales SET eh_teste = true WHERE id = pg_temp.s(1);
RESET ROLE;
SELECT pg_temp.exige((SELECT NOT eh_teste FROM public.sales WHERE id = pg_temp.s(1)), 'depois da correcao ninguem escolhe a marca');

-- 6. desfazer: volta tudo ao estado de teste, e a comissao que nasceu fica bloqueada
CREATE TEMP TABLE volta AS SELECT public.admin_marca_de_teste_definir(pg_temp.c(1), true, 'Era de teste mesmo, corrigido') AS j;
SELECT pg_temp.exige((SELECT j @> '{"orcamentos":2,"pedidos":2,"vendas":5,"comissoes":2,"comissoes_novas":0,"valor_comissoes":180.00,"continuam_de_teste":0,"pedidos_sem_envio":0}'::jsonb FROM volta), 'volta: ' || (SELECT j::text FROM volta));
SELECT pg_temp.exige((SELECT bool_and(eh_teste) FROM public.commissions WHERE sale_id IN (SELECT pg_temp.s(n) FROM generate_series(1, 6) n)), 'comissoes bloqueadas de novo');
SELECT pg_temp.exige((SELECT commission_amount = 100 FROM public.commissions WHERE sale_id = pg_temp.s(1)), 'ida e volta nao mudam o valor');
SELECT pg_temp.exige((SELECT bool_and(eh_teste) FROM public.sales WHERE id IN (SELECT pg_temp.s(n) FROM generate_series(1, 7) n)), 'vendas de teste de novo');
SELECT pg_temp.exige((SELECT count(*) = 2 AND count(*) FILTER (WHERE pode_devolver) = 0 FROM public.admin_marca_de_teste_historico() WHERE client_id = pg_temp.c(1)), 'as duas mudancas ficam no historico');

-- 7. com comissao aprovada, nao se devolve a marca; com pedido enviado, tambem nao
SELECT public.admin_marca_de_teste_definir(pg_temp.c(1), false, 'Cliente real, conferido de novo');
SAVEPOINT aberto;
UPDATE private.marca_de_teste_historico SET feito_em = now() - interval '1 hour' WHERE client_id = pg_temp.c(1);
SELECT pg_temp.entra(NULL);
UPDATE public.commissions SET status = 'approved', approved_at = now() WHERE sale_id = pg_temp.s(1);
SELECT pg_temp.exige((SELECT status = 'approved' FROM public.commissions WHERE sale_id = pg_temp.s(1)), 'comissao liberada pode ser aprovada');
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa(pg_temp.c(1), true, 'Era de teste mesmo, corrigido', 'COMISSAO_FECHADA');
ROLLBACK TO aberto;
UPDATE private.marca_de_teste_historico SET feito_em = now() - interval '1 hour' WHERE client_id = pg_temp.c(1);
-- cada fila sozinha impede: credito, venda e compra
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price) VALUES (pg_temp.s(1), pg_temp.s(1), 'Caneca', 1, 1000);
SAVEPOINT fila;
INSERT INTO public.credit_outbox (order_id, payload) VALUES (pg_temp.s(1), '{}');
SELECT pg_temp.recusa(pg_temp.c(1), true, 'Era de teste mesmo, corrigido', 'PEDIDO_ENVIADO');
ROLLBACK TO fila;
INSERT INTO public.sales_outbox (order_id, payload) VALUES (pg_temp.s(1), '{}');
SELECT pg_temp.recusa(pg_temp.c(1), true, 'Era de teste mesmo, corrigido', 'PEDIDO_ENVIADO');
ROLLBACK TO fila;
INSERT INTO public.supply_outbox (order_id, order_item_id, payload) VALUES (pg_temp.s(1), pg_temp.s(1), '{}');
SELECT pg_temp.recusa(pg_temp.c(1), true, 'Era de teste mesmo, corrigido', 'PEDIDO_ENVIADO');
ROLLBACK TO aberto;
UPDATE private.marca_de_teste_historico SET feito_em = now() - interval '1 hour' WHERE client_id = pg_temp.c(1);
-- aviso anterior a correcao, ou de pedido de outro cliente, nao impede; posterior impede
INSERT INTO public.outbox (tipo, origem, ids, chave_unica, ocorrido_em) VALUES
  ('champions.pedido.status', 'promo_champions', jsonb_build_object('champions_pedido_id', pg_temp.s(1)), 'marca:antes', now() - interval '2 hours'),
  ('champions.pedido.status', 'promo_champions', jsonb_build_object('champions_pedido_id', pg_temp.s(6)), 'marca:outro', now());
SAVEPOINT avisado;
SELECT public.admin_marca_de_teste_definir(pg_temp.c(1), true, 'Era de teste mesmo, corrigido');
ROLLBACK TO avisado;
INSERT INTO public.outbox (tipo, origem, ids, chave_unica, ocorrido_em) VALUES
  ('pedido.formalizado', 'promo_champions', jsonb_build_object('champions_pedido_id', pg_temp.s(1)), 'marca:depois', now());
SELECT pg_temp.recusa(pg_temp.c(1), true, 'Era de teste mesmo, corrigido', 'PEDIDO_ENVIADO');

-- 8. ninguem le nem grava o registro por fora
SELECT pg_temp.exige(NOT has_table_privilege('authenticated', 'private.marca_de_teste_historico', 'SELECT, INSERT, UPDATE, DELETE')
  AND NOT has_table_privilege('authenticated', 'private.marca_de_teste_correcao', 'SELECT, INSERT, UPDATE, DELETE')
  AND NOT has_function_privilege('anon', 'public.admin_marca_de_teste_definir(uuid, boolean, text)', 'EXECUTE'), 'registro fechado');
SELECT 'administrador_corrige_marca_de_teste: OK' AS result;
ROLLBACK;
