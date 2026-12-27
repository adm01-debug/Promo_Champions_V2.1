-- pre-migration: SELECT (to_regprocedure('public.pedido_cancelamento_solicitar(uuid, text, text)') IS NOT NULL)::int
-- Asserções da migration 20270353000000 (cancelar pedido passa por aprovação).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/cancelamento_de_pedido_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a8100000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e8100000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.i(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d8100000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
          set_config('request.jwt.claim.sub', CASE WHEN n IS NULL THEN '' ELSE pg_temp.u(n)::text END, true),
          set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'service_role' ELSE 'authenticated' END, true);
END $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '[' || p_codigo || ']%' THEN RAISE; END IF;
END $$;
-- o cancelamento que vale no pedido; na mesma transacao a hora e uma so
CREATE FUNCTION pg_temp.c(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT id FROM private.pedido_cancelamento WHERE order_id = pg_temp.o(n) ORDER BY solicitado_em DESC, (status IN ('recusado', 'desistido')) LIMIT 1 $$;
CREATE FUNCTION pg_temp.sit(n int) RETURNS text LANGUAGE sql AS $$ SELECT status || '|' || material_comprado || '|' || COALESCE(destino_do_sinal, '-') || '|' || COALESCE(fase, '-') FROM private.pedido_cancelamento WHERE id = pg_temp.c(n) $$;
CREATE FUNCTION pg_temp.pede(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT public.pedido_cancelamento_solicitar(pg_temp.o(n), 'cliente mudou de ideia', 'pode cancelar, por favor') $$;
-- quem recebeu aviso de cancelamento do pedido, por numero de conta
CREATE FUNCTION pg_temp.avisados(n int, p_titulo text) RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg(right(user_id::text, 1), ',' ORDER BY user_id), '') FROM public.notifications
   WHERE type = 'cancelamento_pedido' AND metadata->>'order_id' = pg_temp.o(n)::text AND title LIKE p_titulo AND user_id::text LIKE 'a8100000%' $$;

-- 1 vendedora; 2 coordenador comercial; 3 compras; 4 direcao; 5 administrador; 6 outro vendedor; 7 direcao sem e-mail confirmado
INSERT INTO auth.users (id, email, email_confirmed_at) SELECT pg_temp.u(n), 'u' || n || '@cancela.local', CASE WHEN n <> 7 THEN now() END FROM generate_series(1, 7) n;
UPDATE auth.users SET raw_app_meta_data = '{"dp_colaborador_id": "dp-direcao"}' WHERE id = pg_temp.u(4);
DELETE FROM public.user_roles;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'salesperson'), (pg_temp.u(2), 'coordenador_comercial'), (pg_temp.u(3), 'salesperson'),
  (pg_temp.u(4), 'salesperson'), (pg_temp.u(5), 'admin'), (pg_temp.u(6), 'salesperson'), (pg_temp.u(7), 'salesperson');
DELETE FROM public.salespeople WHERE auth_user_id::text LIKE 'a8100000%';
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) SELECT ('b8100000-0000-4000-8000-00000000000' || n)::uuid, 'V' || n, 'u' || n || '@cancela.local', pg_temp.u(n), true FROM unnest(ARRAY[1, 6]) n;
DELETE FROM public.alteracao_pedido_aprovador;
INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo) VALUES ('compras', pg_temp.u(3), true);

-- pedidos: 1 pendente, nada saiu; 2 confirmado, ninguem sabe da compra; 3 com compra emitida; 4 despachado;
-- 5 pendente, mas Compras ja recebeu; 6 confirmado, para a corrida com o aviso de compra; 7 material conferido
SELECT pg_temp.entra(NULL);
ALTER TABLE public.quotes DISABLE TRIGGER USER; ALTER TABLE public.sales DISABLE TRIGGER USER; ALTER TABLE public.orders DISABLE TRIGGER USER; ALTER TABLE public.order_items DISABLE TRIGGER USER;
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES
  (pg_temp.o(3), 'Empresa', 'Caneca', 1000, 'won', 'b8100000-0000-4000-8000-000000000001');
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, sale_id) VALUES (pg_temp.o(3), 'Empresa', 't', 1000, 'approved', 'b8100000-0000-4000-8000-000000000001', pg_temp.o(3));
INSERT INTO public.orders (id, order_number, status, total, salesperson_id, quote_id, credit_status, etapa, singu_empresa_id)
SELECT pg_temp.o(n), 'C-' || n, (ARRAY['pending', 'confirmed', 'preparing', 'shipped', 'pending', 'confirmed', 'preparing'])[n], 1000,
       'b8100000-0000-4000-8000-000000000001', CASE WHEN n = 3 THEN pg_temp.o(3) END, 'nao_aplicavel',
       CASE n WHEN 3 THEN 'compra_emitida' WHEN 7 THEN 'material_aprovado' END, CASE WHEN n = 3 THEN 'emp-1' END FROM generate_series(1, 7) n;
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price, eh_frete) VALUES
  (pg_temp.i(1), pg_temp.o(3), 'Caneca', 10, 50, false), (pg_temp.i(2), pg_temp.o(3), 'Caneta', 10, 50, false), (pg_temp.i(3), pg_temp.o(3), 'Frete', 1, 0, true),
  (pg_temp.i(4), pg_temp.o(1), 'Caneca', 10, 100, false), (pg_temp.i(5), pg_temp.o(5), 'Caneca', 10, 100, false);
ALTER TABLE public.quotes ENABLE TRIGGER USER; ALTER TABLE public.sales ENABLE TRIGGER USER; ALTER TABLE public.orders ENABLE TRIGGER USER; ALTER TABLE public.order_items ENABLE TRIGGER USER;
INSERT INTO public.commissions (sale_id, salesperson_id, base_amount, percentage, commission_amount, status, pedido_id) VALUES (pg_temp.o(3), 'b8100000-0000-4000-8000-000000000001', 1000, 5, 50, 'pending', pg_temp.o(3));
INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em) SELECT ('f8100000-0000-4000-8000-00000000000' || n)::uuid, 'compra.emitida', 'supply', '{}', '{}', now() FROM unnest(ARRAY[3, 6, 7]) n;
INSERT INTO public.pedido_fato (evento_id, order_id, tipo, etapa, titulo, ocorrido_em) VALUES
  ('f8100000-0000-4000-8000-000000000003', pg_temp.o(3), 'compra.emitida', 'compra_emitida', 'Compra emitida', now()),
  ('f8100000-0000-4000-8000-000000000007', pg_temp.o(7), 'triagem.ok', 'material_aprovado', 'Material conferido', now());
INSERT INTO public.alteracao_pedido (id, order_id, itens, valor_anterior, valor_novo, motivo, solicitado_por) VALUES (pg_temp.o(3), pg_temp.o(3), '[]', 10, 10, 'cor', pg_temp.u(1));
INSERT INTO public.pedido_envio_parcial (order_id, itens, motivo, solicitado_por) VALUES (pg_temp.o(3), '[{"item_id": "x", "quantidade": 1}]', 'pressa', pg_temp.u(1));
INSERT INTO public.supply_outbox (order_id, order_item_id, payload, status) VALUES (pg_temp.o(3), pg_temp.i(1), '{}', 'delivered'), (pg_temp.o(3), pg_temp.i(2), '{}', 'pending'), (pg_temp.o(5), pg_temp.i(5), '{}', 'delivered');
INSERT INTO public.sales_outbox (order_id, payload, status) VALUES (pg_temp.o(3), '{}', 'pending');
INSERT INTO public.credit_outbox (order_id, payload, status) VALUES (pg_temp.o(3), '{}', 'pending');

-- 1. direcao: so administrador cadastra
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa($$SELECT public.pedido_direcao_definir('u2@cancela.local', true)$$, 'SO_ADMINISTRADOR');
SELECT pg_temp.recusa($$SELECT * FROM public.pedido_direcao_listar()$$, 'SO_ADMINISTRADOR');
SELECT pg_temp.entra(5);
SELECT pg_temp.recusa($$SELECT public.pedido_direcao_definir('sem arroba', true)$$, 'EMAIL_INVALIDO');

-- 2. quem pode pedir, e o que precisa dizer
SELECT pg_temp.entra(6);
SELECT pg_temp.recusa($$SELECT pg_temp.pede(1)$$, 'PEDIDO_NAO_ENCONTRADO');
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_solicitar(pg_temp.o(9), 'cliente mudou', 'pode cancelar')$$, 'PEDIDO_NAO_ENCONTRADO');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_solicitar(pg_temp.o(1), E' \n\u00a0 ', 'pode cancelar')$$, 'MOTIVO_OBRIGATORIO');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_solicitar(pg_temp.o(1), 'cliente mudou', E' \n ')$$, 'MENSAGEM_OBRIGATORIA');
SELECT pg_temp.recusa($$SELECT pg_temp.pede(4)$$, 'JA_DESPACHADO');

-- 3. o que se sabe da compra decide para onde vai
SELECT pg_temp.pede(n) FROM unnest(ARRAY[1, 2, 5, 6, 7]) n;
SELECT pg_temp.exige((SELECT string_agg(pg_temp.sit(n), ' ' ORDER BY n) FROM unnest(ARRAY[1, 2, 5, 6, 7]) n)
  = 'aguardando_decisao|nao|-|- aguardando_compras|nao_confirmado|-|- aguardando_compras|nao_confirmado|-|- aguardando_compras|nao_confirmado|-|- aguardando_decisao|sim|-|-', 'alcadas: ' || (SELECT string_agg(pg_temp.sit(n), ' ' ORDER BY n) FROM unnest(ARRAY[1, 2, 5, 6, 7]) n));
SELECT pg_temp.exige(pg_temp.avisados(1, '%sua decisao%') = '2,5', 'antes da compra chama a gestao: ' || pg_temp.avisados(1, '%'));
SELECT pg_temp.exige(pg_temp.avisados(2, '%ja foi comprado%') = '3' AND pg_temp.avisados(2, '%') = '3', 'sem saber da compra chama so Compras');
SELECT pg_temp.exige(pg_temp.avisados(7, '%falta quem decida%') = '5' AND pg_temp.avisados(7, '%') = '5', 'sem direcao cadastrada o administrador fica sabendo');
SELECT pg_temp.recusa($$SELECT pg_temp.pede(1)$$, 'JA_EXISTE_ABERTO');

-- 4. Compras responde; mais ninguem
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_responder_compra(pg_temp.c(2), false)$$, 'SO_COMPRAS');
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_responder_compra(pg_temp.c(2), false)$$, 'SO_COMPRAS');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(2), true)$$, 'FALTA_COMPRAS');
SELECT pg_temp.entra(3);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_responder_compra(pg_temp.c(2), NULL)$$, 'RESPOSTA_INVALIDA');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_responder_compra(pg_temp.c(1), false)$$, 'JA_RESPONDIDO');
SELECT public.pedido_cancelamento_responder_compra(pg_temp.c(2), true, 'ordem 77'), public.pedido_cancelamento_responder_compra(pg_temp.c(6), false);
SELECT pg_temp.exige(pg_temp.sit(2) = 'aguardando_decisao|sim|-|-' AND pg_temp.sit(6) = 'aguardando_decisao|nao|-|-', 'resposta de Compras');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_responder_compra(pg_temp.c(2), false)$$, 'JA_RESPONDIDO');

-- 5. antes da compra, a gestao decide, e nao quem pediu
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(1), true)$$, 'NAO_ENCONTRADO');
SELECT pg_temp.entra(4);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(1), true)$$, 'NAO_ENCONTRADO');
SELECT pg_temp.entra(5);
SELECT public.pedido_direcao_definir(' U4@Cancela.local ', true), public.pedido_direcao_definir('u7@cancela.local', true), public.pedido_direcao_definir('ainda.nao@cancela.local', true);
SELECT pg_temp.exige((SELECT string_agg(email || ' ' || tem_conta, ', ' ORDER BY email) FROM public.pedido_direcao_listar() WHERE email LIKE '%@cancela.local')
  = 'ainda.nao@cancela.local false, u4@cancela.local true, u7@cancela.local false', 'lista da direcao');
SELECT pg_temp.entra(4);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(1), true)$$, 'SO_A_GESTAO');
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(1), NULL)$$, 'DECISAO_INVALIDA');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(1), false, '  ')$$, 'MOTIVO_OBRIGATORIO');
SELECT pg_temp.exige(public.pedido_cancelamento_decidir(pg_temp.c(1), false, 'cliente voltou atras') = 'recusado' AND pg_temp.avisados(1, '%recusado%') = '1', 'recusa avisa quem pediu');
SELECT pg_temp.exige((SELECT status = 'pending' FROM public.orders WHERE id = pg_temp.o(1)), 'recusado: o pedido continua');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(1), true)$$, 'JA_DECIDIDO');
SELECT pg_temp.pede(1);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(1), true)$$, 'NAO_DECIDE_O_PROPRIO');
SELECT pg_temp.entra(5);
SELECT pg_temp.exige(public.pedido_cancelamento_decidir(pg_temp.c(1), true) = 'aprovado' AND pg_temp.sit(1) = 'aprovado|nao|devolver|arte', 'aprovado antes da compra: ' || pg_temp.sit(1));
SELECT pg_temp.exige((SELECT status = 'cancelled' AND cancellation_reason = 'cliente mudou de ideia' FROM public.orders WHERE id = pg_temp.o(1)), 'pedido cancelado com o motivo');
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(dados->>'destino_do_sinal' = 'devolver' AND dados->>'material_comprado' = 'nao' AND NOT dados ? 'aprovado_por_dp_colaborador_id' AND NOT ids ? 'singu_empresa_id')
  FROM public.outbox WHERE tipo = 'pedido.cancelado' AND ids->>'champions_pedido_id' = pg_temp.o(1)::text), 'aviso de devolucao');
SELECT pg_temp.recusa($$SELECT pg_temp.pede(1)$$, 'JA_CANCELADO');

-- 6. a compra apareceu entre a resposta e a decisao: passa para a direcao, e nada e cancelado
INSERT INTO public.pedido_fato (evento_id, order_id, tipo, etapa, titulo, ocorrido_em) VALUES ('f8100000-0000-4000-8000-000000000006', pg_temp.o(6), 'compra.emitida', 'compra_emitida', 'Compra emitida', now());
SELECT pg_temp.exige(public.pedido_cancelamento_decidir(pg_temp.c(6), true) = 'passou_para_a_direcao' AND pg_temp.sit(6) = 'aguardando_decisao|sim|-|-'
  AND (SELECT status = 'confirmed' FROM public.orders WHERE id = pg_temp.o(6)) AND pg_temp.avisados(6, '%direcao decide%') = '4', 'aviso de compra tardio muda a alcada');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(6), true)$$, 'SO_A_DIRECAO');
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(6), false, 'nao')$$, 'SO_A_DIRECAO');

-- 7. depois da compra, a direcao aprova: o sinal vira credito e tudo o que dependia do pedido para
SELECT pg_temp.entra(1);
SELECT pg_temp.pede(3);
SELECT pg_temp.entra(7);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(3), true)$$, 'NAO_ENCONTRADO');
SELECT pg_temp.entra(4);
SELECT pg_temp.exige((SELECT posso_decidir AND NOT posso_responder_compra AND NOT posso_desistir FROM public.pedido_cancelamento_listar(pg_temp.o(3))), 'a tela da direcao sabe o que pode');
SELECT pg_temp.exige(public.pedido_cancelamento_decidir(pg_temp.c(3), true, 'autorizado') = 'aprovado' AND pg_temp.sit(3) = 'aprovado|sim|credito_cliente|compra', 'direcao aprova: ' || pg_temp.sit(3));
SELECT pg_temp.exige((SELECT status = 'cancelled' FROM public.orders WHERE id = pg_temp.o(3)), 'pedido confirmado cancelado pela aprovacao');
SELECT pg_temp.exige((SELECT status = 'cancelled' AND loss_reason = 'Desistiu da compra' FROM public.sales WHERE id = pg_temp.o(3)), 'a venda sai de ganha');
SELECT pg_temp.exige((SELECT status = 'cancelled' FROM public.commissions WHERE sale_id = pg_temp.o(3)), 'comissao estornada');
SELECT pg_temp.exige((SELECT status = 'cancelada' FROM public.alteracao_pedido WHERE id = pg_temp.o(3)) AND (SELECT status = 'cancelado' FROM public.pedido_envio_parcial WHERE order_id = pg_temp.o(3)), 'alteracao e envio parcial encerrados');
SELECT pg_temp.exige((SELECT array_agg(status ORDER BY order_item_id) = ARRAY['delivered', 'dead'] FROM public.supply_outbox WHERE order_id = pg_temp.o(3))
  AND (SELECT status = 'dead' FROM public.sales_outbox WHERE order_id = pg_temp.o(3)) AND (SELECT status = 'dead' FROM public.credit_outbox WHERE order_id = pg_temp.o(3)), 'o que nao saiu nao sai mais, e o que saiu fica');
SELECT pg_temp.exige((SELECT count(*) = 2 AND count(DISTINCT ids->>'champions_item_id') = 2 AND count(DISTINCT chave_unica) = 2
    AND bool_and(ids->>'champions_cancelamento_id' = pg_temp.c(3)::text AND ids->>'singu_empresa_id' = 'emp-1' AND dados->>'destino_do_sinal' = 'credito_cliente' AND dados->>'material_comprado' = 'sim'
                 AND dados->>'aprovado_por_dp_colaborador_id' = 'dp-direcao' AND dados ? 'custo_incorrido' AND dados->'custo_incorrido' = 'null'::jsonb AND dados->>'pedido_numero' = 'C-3' AND dados->>'fase_em_que_cancelou' = 'compra')
  FROM public.outbox WHERE tipo = 'pedido.cancelado' AND ids->>'champions_pedido_id' = pg_temp.o(3)::text), 'um aviso por item, sem o frete, com custo nulo');
SELECT pg_temp.exige(pg_temp.avisados(3, 'Cancelamento aprovado') = '1', 'quem pediu fica sabendo');

-- 8. despachado enquanto esperava: aprovar nao passa, recusar passa
SELECT pg_temp.entra(NULL);
UPDATE public.orders SET status = 'shipped' WHERE id = pg_temp.o(7);
SELECT pg_temp.entra(4);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_decidir(pg_temp.c(7), true)$$, 'JA_DESPACHADO');
SELECT pg_temp.exige(public.pedido_cancelamento_decidir(pg_temp.c(7), false, 'ja saiu') = 'recusado', 'recusa depois do despacho');

-- 9. desistir: quem pediu ou a gestao, so antes da decisao
SELECT pg_temp.entra(6);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_desistir(pg_temp.c(2))$$, 'NAO_DESISTE');
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa($$SELECT public.pedido_cancelamento_desistir(pg_temp.c(3))$$, 'NAO_DESISTE');
SELECT public.pedido_cancelamento_desistir(pg_temp.c(2));
SELECT pg_temp.exige(pg_temp.sit(2) LIKE 'desistido|%' AND (SELECT status = 'confirmed' FROM public.orders WHERE id = pg_temp.o(2)), 'desistiu, pedido segue');

-- 10. ninguem logado cancela pedido confirmado direto; o pendente continua como era
SELECT pg_temp.entra(5);
SET LOCAL ROLE authenticated;
SELECT pg_temp.recusa($$UPDATE public.orders SET status = 'cancelled' WHERE id = pg_temp.o(2)$$, 'CANCELA_COM_APROVACAO');
RESET ROLE;
SELECT pg_temp.exige((SELECT status = 'confirmed' FROM public.orders WHERE id = pg_temp.o(2)) AND COALESCE(current_setting('champions.alteracao_pedido', true), '') = '', 'a permissao da aprovacao nao sobra');

-- 11. quem ve o que: a vendedora, os dela; outro vendedor, nada; sem pedido, so o que esta aberto
SELECT pg_temp.entra(1);
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.pedido_cancelamento_listar(pg_temp.o(1))) AND (SELECT string_agg(numero, ',' ORDER BY numero) = 'C-5,C-6' FROM public.pedido_cancelamento_listar() WHERE numero LIKE 'C-_'), 'a vendedora ve os dela');
SELECT pg_temp.entra(6);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.pedido_cancelamento_listar(pg_temp.o(1))) AND (SELECT count(*) = 0 FROM public.pedido_cancelamento_listar()), 'outro vendedor nao ve');

SELECT pg_temp.exige(NOT has_table_privilege('authenticated', 'private.pedido_cancelamento', 'SELECT, INSERT, UPDATE, DELETE')
  AND NOT has_table_privilege('authenticated', 'private.pedido_direcao', 'SELECT, INSERT, UPDATE, DELETE')
  AND NOT has_function_privilege('anon', 'public.pedido_cancelamento_decidir(uuid, boolean, text)', 'EXECUTE'), 'nada disso se le ou grava por fora');
SELECT 'cancelamento_de_pedido: OK' AS result;
ROLLBACK;
