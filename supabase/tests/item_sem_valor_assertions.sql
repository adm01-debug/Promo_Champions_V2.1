-- pre-migration: SELECT (to_regprocedure('public.orcamento_confirmar_itens(text, jsonb)') IS NOT NULL)::int
-- Asserções da migration 20270368000000 (item sem valor, ou não confirmado, não vira pedido).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/item_sem_valor_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a9610000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.q(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9610000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.g(n int) RETURNS text LANGUAGE sql AS $$ SELECT 'c9610000-0000-4000-8000-' || lpad(n::text, 12, '0') $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(pg_temp.u(n)::text, ''), true), set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE p_codigo || '%' THEN RAISE; END IF;
END $$;
-- situacao do orcamento | itens esperando | pedidos | situacao da venda
CREATE FUNCTION pg_temp.ve(n int) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', q.status, COALESCE(jsonb_array_length(q.aprovacao_em_espera->'itens')::text, '-'), (SELECT count(*) FROM public.orders o WHERE o.quote_id = q.id), (SELECT s.status FROM public.sales s WHERE s.id = q.sale_id))
    FROM public.quotes q WHERE q.id = pg_temp.q(n) $$;
CREATE FUNCTION pg_temp.confirma(n int, VARIADIC itens int[]) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', r->>'resultado', r->>'itens_a_confirmar', r->>'pedido_criado') FROM (SELECT public.orcamento_confirmar_itens('gifts-v' || n,
    (SELECT jsonb_agg(jsonb_build_object('gifts_item_id', pg_temp.g(i), 'valor_situacao', 'confirmado')) FROM unnest(itens) i)) r) x $$;
CREATE FUNCTION pg_temp.avisos(n int) RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg(right(user_id::text, 1), ',' ORDER BY user_id), '') FROM public.notifications WHERE type = 'orcamento_aguarda_valor' AND metadata->>'quote_id' = pg_temp.q(n)::text $$;

-- 1. a regra de um item, inclusive o zero disfarcado
SELECT pg_temp.exige((SELECT string_agg(COALESCE(private.item_a_confirmar(x), '-'), ' ' ORDER BY n) FROM (VALUES
  (1, '{"unit_price": 10}'::jsonb), (2, '{"unit_price": 10, "valor_situacao": "confirmado"}'), (3, '{"unit_price": 10, "valor_situacao": "a_confirmar"}'), (4, '{"unit_price": 10, "valor_situacao": "a_confirmar", "a_confirmar_motivo": "custo_subiu"}'),
  (5, '{"unit_price": 0}'), (6, '{}'), (7, '{"unit_price": null}'), (8, '{"unit_price": 0, "valor_situacao": "confirmado"}'), (9, '{"unit_price": 0, "cortesia": true}'), (10, '{"unit_price": 0, "cortesia": true, "cortesia_motivo": "  "}'),
  (11, '{"unit_price": 0, "cortesia": "true", "cortesia_motivo": "brinde do ano"}'), (12, '{"unit_price": 0, "cortesia": true, "cortesia_motivo": "brinde do ano"}'), (13, '{"unit_price": 0, "valor_situacao": "a_confirmar", "cortesia": true, "cortesia_motivo": "brinde do ano"}'),
  (14, '{"unit_price": 0, "gifts_tipo": "frete"}'), (15, '{"unit_price": 10, "valor_situacao": "outra"}'), (16, '{"unit_price": -5}'), (17, '{"unit_price": "abc"}'), (18, '{"unit_price": 0.00}')) v(n, x))
  = '- - falta_confirmar custo_subiu sem_valor sem_valor sem_valor sem_valor sem_valor sem_valor sem_valor - sem_valor - falta_confirmar sem_valor sem_valor sem_valor', 'regra do item');

-- 1 vendedora; 2 Compras; 3 administrador
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'u' || n || '@valor.local' FROM generate_series(1, 3) n;
DELETE FROM public.user_roles;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'salesperson'), (pg_temp.u(2), 'salesperson'), (pg_temp.u(3), 'admin');
DELETE FROM public.salespeople WHERE auth_user_id::text LIKE 'a961%';
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES (pg_temp.u(1), 'Vendedora', 'u1@valor.local', pg_temp.u(1), true);
DELETE FROM public.alteracao_pedido_aprovador;
INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo) VALUES ('compras', pg_temp.u(2), true);
SELECT pg_temp.entra(NULL);
CREATE FUNCTION pg_temp.item(i int, preco numeric, extra jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_build_object('gifts_item_id', pg_temp.g(i), 'product_name', 'Item ' || i, 'quantity', 100, 'unit_price', preco, 'subtotal', 100 * preco) || extra $$;
-- 1 dois itens esperando; 2 tudo certo, com cortesia e frete; 3 custo subiu; 4 sem valor; 5 feito no Champions, com item zerado; 6 igual ao 1
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) SELECT pg_temp.q(n), 'Empresa', 'Canecas', 1000, 'proposal', pg_temp.u(1) FROM generate_series(1, 6) n;
INSERT INTO public.quotes (id, client_name, title, quote_number, total_value, status, created_by, sale_id, external_quote_id, items)
SELECT pg_temp.q(n), 'Empresa', 't', 'V-' || n, 1000, 'draft', pg_temp.u(1), pg_temp.q(n), CASE WHEN n <> 5 THEN 'gifts-v' || n END, CASE n
    WHEN 2 THEN jsonb_build_array(pg_temp.item(21, 10), pg_temp.item(22, 0, '{"cortesia": true, "cortesia_motivo": "brinde do ano"}'), pg_temp.item(23, 0, '{"gifts_tipo": "frete"}'))
    WHEN 3 THEN jsonb_build_array(pg_temp.item(31, 10, '{"valor_situacao": "a_confirmar", "a_confirmar_motivo": "custo_subiu", "a_confirmar_texto": "reveja"}'))
    WHEN 4 THEN jsonb_build_array(pg_temp.item(41, 10), pg_temp.item(42, 0, '{"valor_situacao": "a_confirmar", "a_confirmar_motivo": "sem_valor"}'))
    WHEN 5 THEN NULL
    ELSE jsonb_build_array(pg_temp.item(n * 10 + 1, 5, '{"valor_situacao": "a_confirmar"}'), pg_temp.item(n * 10 + 2, 5, '{"valor_situacao": "a_confirmar"}')) END FROM generate_series(1, 6) n;
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price, gifts_item_id)
SELECT q.id, x->>'product_name', (x->>'quantity')::int, (x->>'unit_price')::numeric, (x->>'subtotal')::numeric, (x->>'gifts_item_id')::uuid
  FROM public.quotes q, jsonb_array_elements(CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]' END) x WHERE q.id::text LIKE 'd961%'
UNION ALL SELECT pg_temp.q(5), 'Item 51', 10, 0, 0, NULL;
UPDATE public.quotes SET status = 'sent', sent_at = now() - interval '1 day' WHERE id::text LIKE 'd961%';
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email, uploaded_by) SELECT pg_temp.q(n), pg_temp.q(n), 'fuxico', 'compras@empresa.com.br', NULL FROM generate_series(1, 6) n;

-- 2. o cliente aprovou: com item esperando o pedido nao nasce, e nada mais anda
SELECT pg_temp.entra(1);
CREATE TEMP TABLE resposta (n int, r jsonb);
GRANT ALL ON resposta TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;
SET LOCAL ROLE authenticated;
INSERT INTO resposta SELECT n, public.register_quote_client_approval(pg_temp.q(n), pg_temp.q(n)) FROM generate_series(1, 6) n;
INSERT INTO resposta SELECT 11, public.register_quote_client_approval(pg_temp.q(1), pg_temp.q(1));
RESET ROLE;
SELECT pg_temp.exige((SELECT string_agg(r->>'status', ' ' ORDER BY n) FROM resposta) = 'aguardando_valor approved aguardando_valor aguardando_valor aguardando_valor aguardando_valor aguardando_valor', 'resposta da tela');
SELECT pg_temp.exige((SELECT (r->>'idempotent')::boolean FROM resposta WHERE n = 11), 'registrar de novo nao muda');
SELECT pg_temp.exige((SELECT string_agg(pg_temp.ve(n), ' ' ORDER BY n) FROM generate_series(1, 6) n)
  = 'sent|2|0|proposal approved|-|1|closed sent|1|0|proposal sent|1|0|proposal sent|1|0|proposal sent|2|0|proposal', (SELECT string_agg(pg_temp.ve(n), ' ' ORDER BY n) FROM generate_series(1, 6) n));
SELECT pg_temp.exige((SELECT bool_and(approved_at IS NULL AND approval_evidence_id = id) FROM public.quotes WHERE id IN (pg_temp.q(1), pg_temp.q(3), pg_temp.q(4))), 'sem data de aprovacao, com a prova guardada');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.commissions WHERE sale_id IN (pg_temp.q(1), pg_temp.q(3), pg_temp.q(4), pg_temp.q(5))), 'sem comissao');
SELECT pg_temp.exige(pg_temp.avisos(1) = '1,2' AND pg_temp.avisos(2) = '' AND pg_temp.avisos(3) = '1' AND pg_temp.avisos(4) = '1,2', 'quem recebe: ' || concat_ws(' ', pg_temp.avisos(1), pg_temp.avisos(3), pg_temp.avisos(4)));
SELECT pg_temp.exige((SELECT string_agg(i.cortesia::text || i.eh_frete::text, ' ' ORDER BY i.product_name) FROM public.order_items i JOIN public.orders o ON o.id = i.order_id WHERE o.quote_id = pg_temp.q(2)) = 'falsefalse truefalse falsetrue', 'cortesia e frete chegam ao pedido');

-- 3. a rotina de vencimento nao derruba; quem esta logado nao mexe na espera
SELECT pg_temp.entra(NULL);
UPDATE public.quotes SET status = 'expired' WHERE id = pg_temp.q(1);
SELECT pg_temp.entra(1);
UPDATE public.quotes SET aprovacao_em_espera = NULL WHERE id = pg_temp.q(1);
SELECT pg_temp.exige(pg_temp.ve(1) = 'sent|2|0|proposal', 'segue esperando: ' || pg_temp.ve(1));

-- 4. a confirmacao: sem preco, item a item, e o pedido nasce uma vez
SELECT pg_temp.entra(NULL);
SELECT pg_temp.recusa($$SELECT public.orcamento_confirmar_itens('gifts-v1', jsonb_build_array(jsonb_build_object('gifts_item_id', pg_temp.g(11), 'valor_situacao', 'confirmado', 'unit_price', 9)))$$, 'itens_invalidos');
SELECT pg_temp.recusa($$SELECT public.orcamento_confirmar_itens('gifts-v1', '[]')$$, 'itens_invalidos');
SELECT pg_temp.recusa($$SELECT public.orcamento_confirmar_itens('gifts-v1', '[{"gifts_item_id": "x", "valor_situacao": "a_confirmar"}]')$$, 'itens_invalidos');
SELECT pg_temp.exige(public.orcamento_confirmar_itens('nao-existe', '[{"gifts_item_id": "x", "valor_situacao": "confirmado"}]')->>'resultado' = 'orcamento_nao_encontrado', 'orcamento que nao chegou');
SELECT pg_temp.exige(pg_temp.confirma(1, 99) = 'ok|2|false', 'item desconhecido nao confirma nada');
SELECT pg_temp.exige(pg_temp.confirma(1, 11) = 'ok|1|false', 'falta um');
SELECT pg_temp.exige(pg_temp.ve(1) LIKE 'sent|%|0|proposal', 'com um faltando nao nasce: ' || pg_temp.ve(1));
SELECT pg_temp.exige(pg_temp.confirma(1, 12) = 'ok|0|true', 'com o ultimo, nasce');
SELECT pg_temp.exige(pg_temp.ve(1) = 'approved|-|1|closed' AND (SELECT approved_at IS NOT NULL AND approved_by = pg_temp.u(1) FROM public.quotes WHERE id = pg_temp.q(1)), 'aprovacao completa, no nome de quem registrou: ' || pg_temp.ve(1));
SELECT pg_temp.exige(pg_temp.confirma(1, 11, 12) = 'ok|0|false', 'repetido');
SELECT pg_temp.exige(pg_temp.ve(1) = 'approved|-|1|closed', 'repetido nao cria outro');
SELECT pg_temp.exige(pg_temp.confirma(4, 42) = 'ok|1|false', 'sem preco nao ha o que confirmar');
SELECT pg_temp.exige(pg_temp.ve(4) LIKE 'sent|%|0|proposal', 'item zerado continua esperando: ' || pg_temp.ve(4));

-- 5. o orcamento completo volta com tudo confirmado e o mesmo valor: confere e anda. Com outro valor, o cliente aprova de novo
UPDATE public.quotes SET items = jsonb_build_array(pg_temp.item(61, 5), pg_temp.item(62, 5)), total_value = 1000, status = 'sent' WHERE id = pg_temp.q(6);
SELECT pg_temp.exige((SELECT concat_ws('|', r->>'itens_a_confirmar', r->>'pedido_criado') = '0|true' FROM public.orcamento_confirmar_itens('gifts-v6', NULL) r), 'so conferir tambem libera');
UPDATE public.quotes SET items = jsonb_build_array(pg_temp.item(41, 10), pg_temp.item(42, 3)), total_value = 1300, status = 'sent' WHERE id = pg_temp.q(4);
SELECT pg_temp.exige(pg_temp.ve(4) = 'sent|-|0|proposal' AND (SELECT approval_evidence_id IS NULL FROM public.quotes WHERE id = pg_temp.q(4)), 'aprovacao de outro valor nao vale: ' || pg_temp.ve(4));
SELECT pg_temp.exige(public.orcamento_confirmar_itens('gifts-v4', NULL)->>'pedido_criado' = 'false' AND (SELECT count(*) = 1 FROM public.notifications WHERE type = 'orcamento_valor_mudou' AND user_id = pg_temp.u(1) AND metadata->>'quote_id' = pg_temp.q(4)::text), 'e o vendedor fica sabendo');
UPDATE public.quotes SET status = 'draft' WHERE id = pg_temp.q(3);
SELECT pg_temp.exige(pg_temp.ve(3) LIKE 'draft|-|0|%', 'reaberto nao espera mais: ' || pg_temp.ve(3));

-- 6. cortesia: quem vende nao marca, a gestao marca
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa($$UPDATE public.quotes SET items = '[{"product_name": "Item 51", "unit_price": 0, "cortesia": true, "cortesia_motivo": "brinde do ano"}]' WHERE id = pg_temp.q(5)$$, '[CORTESIA_SO_GESTAO]');
UPDATE public.quotes SET description = 'o resto continua editavel', items = '[{"product_name": "Item 51", "unit_price": 0}]' WHERE id = pg_temp.q(5);
SELECT pg_temp.entra(3);
UPDATE public.quotes SET items = '[{"product_name": "Item 51", "unit_price": 0, "cortesia": true, "cortesia_motivo": "brinde do ano"}]' WHERE id = pg_temp.q(5);
SELECT pg_temp.entra(1);
UPDATE public.quotes SET items = items || '[{"product_name": "Item 52", "unit_price": 7}]' WHERE id = pg_temp.q(5);
SELECT pg_temp.exige((SELECT private.orcamento_itens_a_confirmar(o) = '[]' FROM public.quotes o WHERE id = pg_temp.q(5)), 'cortesia da gestao fica quando o vendedor mexe no resto');

-- 6b. confirmar o valor: quem vende nao marca, nao tira a marca, nao troca o item e nao muda o preco do que espera; a gestao confirma
SELECT pg_temp.entra(NULL);
INSERT INTO public.quotes (id, client_name, title, quote_number, total_value, status, sent_at, created_by, external_quote_id, items)
SELECT pg_temp.q(n), 'Empresa', 't', 'V-' || n, 1000, 'sent', now() - interval '1 day', pg_temp.u(1), 'gifts-v' || n,
       CASE n WHEN 7 THEN jsonb_build_array(pg_temp.item(71, 10, '{"valor_situacao": "a_confirmar", "a_confirmar_motivo": "custo_subiu"}'), pg_temp.item(72, 10), pg_temp.item(73, 0, '{"gifts_tipo": "frete"}'))
              ELSE jsonb_build_array(pg_temp.item(81, 10), pg_temp.item(82, 0)) END FROM generate_series(7, 8) n;
SELECT pg_temp.entra(1);
SET LOCAL ROLE authenticated;
SELECT pg_temp.recusa(format('UPDATE public.quotes SET items = %s WHERE id = pg_temp.q(%s)', x.novo, x.n), '[CONFIRMACAO_SO_GESTAO]') FROM (VALUES
  (7, $$jsonb_set(items, '{0,valor_situacao}', '"confirmado"')$$), (7, $$jsonb_set(items, '{0,a_confirmar_motivo}', '"falta_confirmar"')$$), (7, $$items #- '{0,valor_situacao}'$$), (7, $$items #- '{0,a_confirmar_motivo}'$$),
  (7, $$items - 0$$), (7, $$NULL$$), (7, $$'{}'$$), (7, $$jsonb_set(items, '{0,gifts_item_id}', '"outro"')$$), (7, $$jsonb_set(items, '{0,gifts_tipo}', '"frete"', true)$$), (7, $$jsonb_set(items, '{1,valor_situacao}', '"confirmado"', true)$$),
  (8, $$jsonb_set(items, '{1,unit_price}', '0.01')$$), (8, $$jsonb_set(items, '{1,gifts_tipo}', '"frete"', true)$$), (8, $$items - 1$$), (5, $$'[{"product_name": "Item 51", "unit_price": 0, "gifts_tipo": "frete"}]'$$)) x(n, novo);
SELECT pg_temp.recusa($$UPDATE public.quotes SET external_quote_id = NULL WHERE id = pg_temp.q(8)$$, '[CONFIRMACAO_SO_GESTAO]');
SELECT pg_temp.recusa($$INSERT INTO public.quotes (client_name, title, total_value, status, created_by, items) VALUES ('Empresa', 't', 1000, 'draft', pg_temp.u(1), '[{"product_name": "x", "unit_price": 5, "valor_situacao": "confirmado"}]')$$, '[CONFIRMACAO_SO_GESTAO]');
UPDATE public.quotes SET description = 'nota do vendedor', items = jsonb_set(items, '{1,quantity}', '120') WHERE id = pg_temp.q(7);
RESET ROLE;
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.quotes q WHERE q.id IN (pg_temp.q(7), pg_temp.q(8)) AND jsonb_array_length(private.orcamento_itens_a_confirmar(q)) = 1), 'continuam esperando, e o resto do orcamento e editavel');
SELECT pg_temp.entra(3);
UPDATE public.quotes SET items = jsonb_set(items, '{0,valor_situacao}', '"confirmado"') #- '{0,a_confirmar_motivo}' WHERE id = pg_temp.q(7);
SELECT pg_temp.exige((SELECT private.orcamento_itens_a_confirmar(q) = '[]' FROM public.quotes q WHERE q.id = pg_temp.q(7)), 'a gestao confirma');

-- 6c. enquanto espera, a aprovacao vale so para o que o cliente viu. 1 linha trocada; 2 quantidade e preco com o mesmo total; 3 desconto; 4 nada muda
SELECT pg_temp.entra(NULL);
CREATE FUNCTION pg_temp.k(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9610000-0000-4000-8000-00000000010' || n)::uuid $$;
CREATE FUNCTION pg_temp.vk(n int) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', q.status, (q.aprovacao_em_espera IS NOT NULL)::text, (SELECT string_agg(i.product_name || 'x' || i.quantity || '@' || i.unit_price::int, ',' ORDER BY i.product_name) FROM public.order_items i JOIN public.orders o ON o.id = i.order_id WHERE o.quote_id = q.id))
    FROM public.quotes q WHERE q.id = pg_temp.k(n) $$;
INSERT INTO public.quotes (id, client_name, title, quote_number, total_value, subtotal, status, sent_at, created_by, external_quote_id, items)
SELECT pg_temp.k(n), 'Empresa', 't', 'K-' || n, 1000, 1000, 'sent', now() - interval '1 day', pg_temp.u(1), 'gifts-k' || n,
       jsonb_build_array(pg_temp.item(100 + n, 5), pg_temp.item(110 + n, 5, '{"valor_situacao": "a_confirmar"}')) FROM generate_series(1, 4) n;
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price, gifts_item_id)
SELECT q.id, x->>'product_name', (x->>'quantity')::int, (x->>'unit_price')::numeric, (x->>'subtotal')::numeric, (x->>'gifts_item_id')::uuid FROM public.quotes q, jsonb_array_elements(q.items) x WHERE q.external_quote_id LIKE 'gifts-k%';
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email, uploaded_by, message_id) SELECT pg_temp.k(n), pg_temp.k(n), 'fuxico', 'compras@empresa.com.br', NULL, '<k' || n || '@empresa>' FROM generate_series(1, 4) n;
SELECT pg_temp.entra(1);
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;
SET LOCAL ROLE authenticated;
DO $$ BEGIN PERFORM public.register_quote_client_approval(pg_temp.k(n), pg_temp.k(n)) FROM generate_series(1, 4) n; END $$;
UPDATE public.quote_items SET product_name = 'Chaveiro', unit_price = 0.01 WHERE quote_id = pg_temp.k(1) AND product_name = 'Item 101';
UPDATE public.quote_items SET quantity = 50, unit_price = 10 WHERE quote_id = pg_temp.k(2) AND product_name = 'Item 102';
UPDATE public.quotes SET discount_percent = 5 WHERE id = pg_temp.k(3);
UPDATE public.quotes SET description = 'nota', provas_superadas = ARRAY[pg_temp.k(1)] WHERE id = pg_temp.k(4);
RESET ROLE;
SELECT pg_temp.exige((SELECT bool_and(aprovacao_em_espera IS NOT NULL AND provas_superadas = '{}') FROM public.quotes WHERE external_quote_id LIKE 'gifts-k%'), 'ainda esperam, e ninguem escreve nas provas');
SET LOCAL ROLE authenticated;
SELECT pg_temp.exige(public.register_quote_client_approval(pg_temp.k(1), pg_temp.k(1))->>'status' = 'aprovar_de_novo', 'registrar de novo o que mudou: a tela pede outra aprovacao');
RESET ROLE;
SELECT pg_temp.entra(NULL);
SELECT pg_temp.exige((SELECT string_agg((public.orcamento_confirmar_itens('gifts-k' || n, jsonb_build_array(jsonb_build_object('gifts_item_id', pg_temp.g(110 + n), 'valor_situacao', 'confirmado'))))->>'pedido_criado', ' ' ORDER BY n) FROM generate_series(1, 4) n) = 'false false false true', 'so o que nao mudou vira pedido');
SELECT pg_temp.exige((SELECT string_agg(pg_temp.vk(n), ' ' ORDER BY n) FROM generate_series(1, 4) n) = 'sent|false sent|false sent|false approved|false|Item 104x100@5,Item 114x100@5', (SELECT string_agg(pg_temp.vk(n), ' ' ORDER BY n) FROM generate_series(1, 4) n));
SELECT pg_temp.exige((SELECT count(*) = 3 FROM public.notifications WHERE type = 'orcamento_valor_mudou' AND user_id = pg_temp.u(1) AND metadata->>'quote_id' IN (SELECT id::text FROM public.quotes WHERE external_quote_id LIKE 'gifts-k%')), 'o vendedor fica sabendo, uma vez de cada');
-- a prova antiga nao aprova o que mudou; a nova aprova
SELECT pg_temp.entra(1);
SET LOCAL ROLE authenticated;
SELECT pg_temp.recusa($$SELECT public.register_quote_client_approval(pg_temp.k(2), pg_temp.k(2))$$, '[PROVA_DE_OUTRA_VERSAO]');
SELECT pg_temp.recusa($$UPDATE public.quotes SET status = 'approved', approval_evidence_id = pg_temp.k(2), provas_superadas = '{}' WHERE id = pg_temp.k(2)$$, '[PROVA_DE_OUTRA_VERSAO]');
RESET ROLE;
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email, uploaded_by, message_id) VALUES (pg_temp.k(6), pg_temp.k(2), 'fuxico', 'compras@empresa.com.br', NULL, '<k6@empresa>');
SET LOCAL ROLE authenticated;
SELECT pg_temp.exige(public.register_quote_client_approval(pg_temp.k(2), pg_temp.k(6))->>'status' = 'approved', 'aprovado de novo pelo cliente');
RESET ROLE;
SELECT pg_temp.exige(pg_temp.vk(2) = 'approved|false|Item 102x50@10,Item 112x100@5', 'nasce com o que ele aprovou agora: ' || pg_temp.vk(2));

-- 6d. feito aqui: a gestao marca a cortesia e o pedido nasce sozinho; antes disso, registrar de novo so diz que espera
SELECT pg_temp.entra(NULL);
INSERT INTO public.quotes (id, client_name, title, quote_number, total_value, subtotal, status, sent_at, created_by, items) VALUES (pg_temp.k(5), 'Empresa', 't', 'K-5', 1000, 1000, 'sent', now() - interval '1 day', pg_temp.u(1),
  '[{"product_name": "Caneta", "quantity": 100, "unit_price": 10}, {"product_name": "Brinde", "quantity": 1, "unit_price": 0}]');
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price) VALUES (pg_temp.k(5), 'Caneta', 100, 10, 1000), (pg_temp.k(5), 'Brinde', 1, 0, 0);
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email, uploaded_by) VALUES (pg_temp.k(5), pg_temp.k(5), 'fuxico', 'compras@empresa.com.br', NULL);
SELECT pg_temp.entra(1);
SET LOCAL ROLE authenticated;
SELECT pg_temp.exige((SELECT string_agg(public.register_quote_client_approval(pg_temp.k(5), pg_temp.k(5))->>'status', ' ') FROM generate_series(1, 2)) = 'aguardando_valor aguardando_valor', 'espera, e registrar de novo tambem');
RESET ROLE;
SELECT pg_temp.exige((SELECT count(*) FROM public.notifications WHERE type = 'orcamento_aguarda_valor' AND metadata->>'quote_id' = pg_temp.k(5)::text) = 2, 'registrar de novo nao avisa de novo');
SELECT pg_temp.entra(3);
UPDATE public.quotes SET items = '[{"product_name": "Caneta", "quantity": 100, "unit_price": 10}, {"product_name": "Brinde", "quantity": 1, "unit_price": 0, "cortesia": true, "cortesia_motivo": "cliente bom"}]' WHERE id = pg_temp.k(5);
SELECT pg_temp.exige(pg_temp.vk(5) = 'approved|false|Brindex1@0,Canetax100@10' AND (SELECT count(*) = 1 FROM public.orders WHERE quote_id = pg_temp.k(5)), 'cortesia marcada, pedido nasce: ' || pg_temp.vk(5));

-- 7. segunda trava: item zerado direto no pedido
SELECT pg_temp.entra(NULL);
INSERT INTO public.orders (id, order_number, status, total, salesperson_id) VALUES (pg_temp.q(9), 'V-9', 'pending', 10, pg_temp.u(1));
SELECT pg_temp.recusa($$INSERT INTO public.order_items (order_id, product_name, quantity, unit_price) VALUES (pg_temp.q(9), 'Solto', 1, 0)$$, '[ITEM_SEM_VALOR]');
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, eh_frete) VALUES (pg_temp.q(9), 'Frete', 1, 0, true);
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price) VALUES (pg_temp.q(9), 'Solto', 1, 10);
SELECT pg_temp.recusa($$UPDATE public.order_items SET unit_price = 0 WHERE order_id = pg_temp.q(9) AND product_name = 'Solto'$$, '[ITEM_SEM_VALOR]');
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa($$UPDATE public.order_items SET unit_price = 0, cortesia = true WHERE order_id = pg_temp.q(9) AND product_name = 'Solto'$$, '[ITEM_SEM_VALOR]');
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'public.orcamento_confirmar_itens(text, jsonb)', 'EXECUTE') AND NOT has_function_privilege('anon', 'public.orcamento_confirmar_itens(text, jsonb)', 'EXECUTE'), 'so o servidor confirma');
SELECT 'item_sem_valor: OK' AS result;
ROLLBACK;
