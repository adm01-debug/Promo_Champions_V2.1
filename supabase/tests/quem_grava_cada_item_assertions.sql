-- pre-migration: SELECT (to_regprocedure('public.pedido_quem_grava(uuid)') IS NOT NULL)::int
-- Asserções da migration 20270358000000 (quem grava cada item do pedido).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/quem_grava_cada_item_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a9580000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e9580000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.g(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9580000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(pg_temp.u(n)::text, ''), true), set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '[' || p_codigo || ']%' THEN RAISE; END IF;
END $$;
CREATE FUNCTION pg_temp.item(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT id FROM public.order_items WHERE gifts_item_id = pg_temp.g(n) $$;
CREATE FUNCTION pg_temp.quem(n int) RETURNS text LANGUAGE sql AS $$
  SELECT private.item_quem_grava(i) || '|' || COALESCE(i.gravacao_externa::text, '-') FROM public.order_items i WHERE gifts_item_id = pg_temp.g(n) $$;
CREATE FUNCTION pg_temp.fila(n int) RETURNS jsonb LANGUAGE sql AS $$ SELECT payload FROM public.supply_outbox WHERE order_item_id = pg_temp.item(n) $$;
-- item do orcamento como o Gifts manda; g = gravacao_externa do item, p = a de cada gravacao
CREATE FUNCTION pg_temp.linha(n int, g jsonb, p jsonb) RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_build_object('gifts_item_id', pg_temp.g(n), 'product_name', 'Item ' || n, 'quantity', 10, 'unit_price', 5, 'subtotal', 50)
      || CASE WHEN g IS NULL THEN '{}' ELSE jsonb_build_object('gravacao_externa', g) END
      || jsonb_build_object('personalizations', COALESCE((SELECT jsonb_agg(jsonb_build_object('technique_name', 'Laser', 'location_name', 'Lado ' || k)
           || CASE WHEN v = 'null'::jsonb THEN '{}' ELSE jsonb_build_object('gravacao_externa', v) END) FROM jsonb_array_elements(p) WITH ORDINALITY x(v, k)), '[]')) $$;

-- 1 vendedora; 2 Compras; 3 outro vendedor; 4 administrador
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'u' || n || '@grava.local' FROM generate_series(1, 4) n;
DELETE FROM public.user_roles;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'salesperson'), (pg_temp.u(2), 'salesperson'), (pg_temp.u(3), 'salesperson'), (pg_temp.u(4), 'admin');
DELETE FROM public.salespeople WHERE auth_user_id::text LIKE 'a958%';
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) SELECT pg_temp.u(n), 'V' || n, 'u' || n || '@grava.local', pg_temp.u(n), true FROM unnest(ARRAY[1, 3]) n;
DELETE FROM public.alteracao_pedido_aprovador;
SELECT pg_temp.entra(NULL);
ALTER TABLE public.quotes DISABLE TRIGGER USER;
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, items) VALUES
  (pg_temp.o(1), 'Empresa', 't', 1000, 'approved', pg_temp.u(1), jsonb_build_array(
    pg_temp.linha(1, 'true', '[true]'), pg_temp.linha(2, 'false', '[false]'), pg_temp.linha(3, 'false', '[]'), pg_temp.linha(4, NULL, '[true, false]'),
    pg_temp.linha(5, NULL, '[true, true]'), pg_temp.linha(6, NULL, '[false, false]'), pg_temp.linha(7, NULL, '[true, null]'), pg_temp.linha(8, NULL, '[]'), pg_temp.linha(9, '"sim"', '[null]'))),
  (pg_temp.o(2), 'Empresa', 't', 1000, 'approved', pg_temp.u(1), jsonb_build_array(pg_temp.linha(10, 'true', '[true]'))),
  (pg_temp.o(3), 'Empresa', 't', 1000, 'approved', pg_temp.u(1), jsonb_build_array(pg_temp.linha(11, NULL, '[null]')));
ALTER TABLE public.quotes ENABLE TRIGGER USER;
INSERT INTO public.orders (id, order_number, status, total, salesperson_id, quote_id, credit_status) SELECT pg_temp.o(n), 'G-' || n, 'pending', 1000, pg_temp.u(1), pg_temp.o(n), 'nao_aplicavel' FROM generate_series(1, 3) n;
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, gifts_item_id)
SELECT pg_temp.o(CASE n WHEN 10 THEN 2 WHEN 11 THEN 3 ELSE 1 END), 'Item ' || n, 10, 5, pg_temp.g(n) FROM generate_series(1, 11) n;
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, eh_frete) VALUES (pg_temp.o(1), 'Frete', 1, 0, true);

-- 1. o que veio do orcamento chega ao item, e vazio nunca vira false
SELECT pg_temp.exige((SELECT string_agg(pg_temp.quem(n), ' ' ORDER BY n) FROM generate_series(1, 9) n)
  = 'fornecedor|true interna|false nenhuma|false misto|- fornecedor|true interna|false nao_informado|- nao_informado|- nao_informado|-', (SELECT string_agg(n || ':' || pg_temp.quem(n), ' ' ORDER BY n) FROM generate_series(1, 9) n));

-- 2. a fila do Supply leva a informacao: um campo quando e tudo igual, a lista quando e misto, nada quando nao se sabe
DELETE FROM public.supply_outbox WHERE order_id = pg_temp.o(1);
INSERT INTO public.supply_outbox (order_id, order_item_id, payload) SELECT pg_temp.o(1), pg_temp.item(n), '{}' FROM generate_series(1, 9) n;
SELECT pg_temp.exige((SELECT string_agg(COALESCE(pg_temp.fila(n)->>'gravacao_externa', '-') || CASE WHEN pg_temp.fila(n) ? 'gravacoes' THEN 'L' ELSE '' END, ' ' ORDER BY n) FROM generate_series(1, 9) n) = 'true false false -L true false - - -',
  (SELECT string_agg(n || ':' || pg_temp.fila(n)::text, ' ') FROM generate_series(1, 9) n));
SELECT pg_temp.exige(pg_temp.fila(4)->'gravacoes' = '[{"tecnica": "Laser", "local": "Lado 1", "gravacao_externa": true}, {"tecnica": "Laser", "local": "Lado 2", "gravacao_externa": false}]', 'misto diz qual e de quem: ' || (pg_temp.fila(4)->'gravacoes')::text);

-- 3. o pedido formalizado leva o campo; no misto e no nao informado, ele nao vai
SELECT pg_temp.exige((SELECT string_agg(COALESCE(x->>'gravacao_externa', '-'), ' ' ORDER BY x->>'nome') FROM jsonb_array_elements(private.pedido_formalizado_montar(pg_temp.o(1))->'dados'->'itens') x) = 'true false false - true false - - -', 'formalizado');

-- 4. confirmado com item nao informado avisa uma vez, sem travar: o administrador, ou Compras quando ha alguem
UPDATE public.orders SET status = 'confirmed' WHERE id IN (pg_temp.o(1), pg_temp.o(2));
SET CONSTRAINTS ALL IMMEDIATE;
INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo) VALUES ('compras', pg_temp.u(2), true);
UPDATE public.orders SET status = 'confirmed' WHERE id = pg_temp.o(3);
UPDATE public.orders SET status = 'pending' WHERE id = pg_temp.o(1);
UPDATE public.orders SET status = 'confirmed' WHERE id = pg_temp.o(1);
SELECT pg_temp.exige((SELECT string_agg(right(user_id::text, 1) || '>' || right(metadata->>'order_id', 1), ' ' ORDER BY metadata->>'order_id') FROM public.notifications WHERE type = 'quem_grava_a_conferir') = '4>1 2>3',
  'quem foi avisado: ' || (SELECT string_agg(right(user_id::text, 1) || '>' || right(metadata->>'order_id', 1), ' ') FROM public.notifications WHERE type = 'quem_grava_a_conferir'));
SELECT pg_temp.exige((SELECT count(*) = 3 FROM public.orders WHERE id IN (pg_temp.o(1), pg_temp.o(2), pg_temp.o(3)) AND status = 'confirmed'), 'os pedidos seguem');

-- 5. quem ve e quem define
SELECT pg_temp.entra(3);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.pedido_quem_grava(pg_temp.o(1))), 'outro vendedor nao ve');
SELECT pg_temp.recusa($$SELECT public.pedido_item_definir_gravacao(pg_temp.item(7), true)$$, 'ITEM_NAO_ENCONTRADO');
SELECT pg_temp.entra(1);
SELECT pg_temp.exige((SELECT count(*) = 9 AND bool_and(pode_definir) FROM public.pedido_quem_grava(pg_temp.o(1))), 'a vendedora ve os nove itens, sem o frete');
SELECT pg_temp.recusa($$SELECT public.pedido_item_definir_gravacao(pg_temp.item(7), NULL)$$, 'ESCOLHA_QUEM_GRAVA');
SELECT pg_temp.exige(public.pedido_item_definir_gravacao(pg_temp.item(7), true) = 'definido' AND pg_temp.quem(7) = 'fornecedor|true' AND pg_temp.fila(7)->>'gravacao_externa' = 'true', 'define com o pedido ja confirmado, e a fila de Compras acompanha');
SELECT pg_temp.exige((SELECT gravacao_definida_por = pg_temp.u(1) AND gravacao_definida_em IS NOT NULL FROM public.order_items WHERE id = pg_temp.item(7)) AND (SELECT gravacao_definida_por IS NULL FROM public.order_items WHERE id = pg_temp.item(1)), 'registra quem definiu');
SELECT pg_temp.entra(2);
SELECT pg_temp.exige(public.pedido_item_definir_gravacao(pg_temp.item(4), false) = 'definido' AND pg_temp.quem(4) = 'interna|false' AND NOT pg_temp.fila(4) ? 'gravacoes' AND pg_temp.fila(4)->>'gravacao_externa' = 'false', 'Compras define, e a lista antiga sai da fila');

-- 6. o que ja saiu para Compras fica registrado e pede aviso; item comprado nao muda mais, os outros sim
SELECT pg_temp.entra(NULL);
UPDATE public.supply_outbox SET status = 'delivered' WHERE order_item_id = pg_temp.item(8);
INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em) VALUES (pg_temp.g(99), 'compra.emitida', 'teste', '{}', '{}', now());
INSERT INTO public.pedido_fato (evento_id, order_id, order_item_id, tipo, etapa, titulo, ocorrido_em) VALUES (pg_temp.g(99), pg_temp.o(1), pg_temp.item(1), 'compra.emitida', 'compra_emitida', 'x', now());
SELECT pg_temp.entra(2);
SELECT pg_temp.exige(public.pedido_item_definir_gravacao(pg_temp.item(8), false) = 'avisar_compras' AND NOT pg_temp.fila(8) ? 'gravacao_externa', 'o que ja saiu nao muda sozinho');
SELECT pg_temp.recusa($$SELECT public.pedido_item_definir_gravacao(pg_temp.item(1), false)$$, 'JA_COMPRADO');
SELECT pg_temp.exige((SELECT string_agg(q.pode_definir::text, ',' ORDER BY i.product_name) FROM public.pedido_quem_grava(pg_temp.o(1)) q JOIN public.order_items i ON i.id = q.item_id WHERE i.gifts_item_id IN (pg_temp.g(1), pg_temp.g(2))) = 'false,true', 'so o item comprado trava');

-- 7. ninguem logado muda direto na tabela
SELECT pg_temp.entra(4);
SET LOCAL ROLE authenticated;
UPDATE public.order_items SET gravacao_externa = true, gravacao_definida_por = NULL WHERE gifts_item_id = pg_temp.g(2);
RESET ROLE;
SELECT pg_temp.exige(pg_temp.quem(2) = 'interna|false' AND COALESCE(current_setting('champions.quem_grava', true), '') = '', 'so pela funcao');
SELECT 'quem_grava_cada_item: OK' AS result;
ROLLBACK;
