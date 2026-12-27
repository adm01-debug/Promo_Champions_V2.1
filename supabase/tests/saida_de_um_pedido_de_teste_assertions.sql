-- pre-migration: SELECT (to_regprocedure('private.pedido_teste_abrir_saida(text, integer, text, text)') IS NOT NULL)::int
-- Asserções da migration 20270363000000 (um pedido de teste por vez pode sair, por poucas horas).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/saida_de_um_pedido_de_teste_assertions.sql
BEGIN;
SET CONSTRAINTS public.trg_publica_pedido_formalizado IMMEDIATE;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9630000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF position(p_codigo IN SQLERRM) = 0 OR SQLERRM LIKE 'falhou: aceitou%' THEN RAISE; END IF;
END $$;
-- o que saiu daquele pedido: C credito, V venda, S compra, B barramento
CREATE FUNCTION pg_temp.saiu(n int) RETURNS text LANGUAGE sql AS $$
  SELECT CASE WHEN EXISTS (SELECT 1 FROM public.credit_outbox WHERE order_id = pg_temp.o(n)) THEN 'C' ELSE '-' END || CASE WHEN EXISTS (SELECT 1 FROM public.sales_outbox WHERE order_id = pg_temp.o(n)) THEN 'V' ELSE '-' END
      || CASE WHEN EXISTS (SELECT 1 FROM public.supply_outbox WHERE order_id = pg_temp.o(n)) THEN 'S' ELSE '-' END || CASE WHEN EXISTS (SELECT 1 FROM public.outbox WHERE ids->>'champions_pedido_id' = pg_temp.o(n)::text) THEN 'B' ELSE '-' END $$;
-- anda com o pedido como a venda anda
CREATE FUNCTION pg_temp.anda(n int) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.credit_outbox (order_id, payload) VALUES (pg_temp.o(n), '{}') ON CONFLICT DO NOTHING;
  UPDATE public.orders SET credit_status = 'aprovado', status = 'confirmed' WHERE id = pg_temp.o(n);
  INSERT INTO public.order_items (order_id, product_name, quantity, unit_price) VALUES (pg_temp.o(n), 'Caneca', 1, 10);
  PERFORM private.champions_fato_publicar('champions.pedido.status', 'promo_champions', '{"status": "x"}', jsonb_build_object('champions_pedido_id', pg_temp.o(n)), 'teste-363-' || n || clock_timestamp()::text, 1);
  RETURN pg_temp.saiu(n);
END $$;

SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, ativo) VALUES ('ensaio363', 'https://ensaio.teste/inbox', '{*}', 'PROMO_EVENTOS_ENSAIO', true) ON CONFLICT DO NOTHING;
INSERT INTO public.salespeople (id, name, email, is_active, eh_teste) VALUES (pg_temp.o(8), 'Robo', 'robo363@teste.local', true, true), (pg_temp.o(9), 'Gente', 'gente363@teste.local', true, false);
-- 1 a 4 de teste; 5 de verdade. Nascem retidos, como sempre
INSERT INTO public.orders (id, order_number, status, total, salesperson_id) SELECT pg_temp.o(n), 'TM-' || n, 'pending', 10, CASE WHEN n = 5 THEN pg_temp.o(9) ELSE pg_temp.o(8) END FROM generate_series(1, 5) n;
SELECT pg_temp.exige((SELECT string_agg(private.pedido_de_teste_retido(pg_temp.o(n))::text, ' ' ORDER BY n) FROM generate_series(1, 5) n) = 'true true true true false', 'nasce fechada');
SELECT pg_temp.exige(pg_temp.anda(2) = '----', 'pedido de teste continua retido');

-- 1. abrir: so de teste, so de 1 a 24 horas, com nome e motivo
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-5', 2, 'coordenador', 'teste mestre 2')$$, '[NAO_E_TESTE]');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-99', 2, 'coordenador', 'teste mestre 2')$$, '[PEDIDO_NAO_ENCONTRADO]');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-1', 0, 'coordenador', 'teste mestre 2')$$, '[PRAZO_INVALIDO]');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-1', 25, 'coordenador', 'teste mestre 2')$$, '[PRAZO_INVALIDO]');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-1', NULL, 'coordenador', 'teste mestre 2')$$, '[PRAZO_INVALIDO]');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-1', 2, ' ', 'teste mestre 2')$$, 'aberta_por');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-1', 2, 'coordenador', '')$$, 'motivo');
SELECT private.pedido_teste_abrir_saida('TM-1', 2, 'coordenador', 'teste mestre 2');
SELECT pg_temp.exige((SELECT vale_ate = aberta_em + interval '2 hours' OR vale_ate - aberta_em BETWEEN interval '119 minutes' AND interval '121 minutes' FROM private.pedido_teste_saida WHERE order_id = pg_temp.o(1)), 'abre por duas horas');
SELECT pg_temp.exige((SELECT aberta_por = 'coordenador' AND motivo = 'teste mestre 2' AND aberta_em IS NOT NULL AND fechada_em IS NULL FROM private.pedido_teste_saida WHERE order_id = pg_temp.o(1)), 'fica registrado quem abriu e quando');

-- 2. aberto, sai por todas as portas; os outros numeros continuam retidos
SELECT pg_temp.exige(pg_temp.anda(1) = 'CVSB', 'o pedido aberto sai por todas as portas');
SELECT pg_temp.exige(pg_temp.anda(3) = '----', 'outro numero nao sai');
SELECT pg_temp.exige((SELECT eh_teste FROM public.orders WHERE id = pg_temp.o(1)) AND private.pedido_e_de_teste(pg_temp.o(1)), 'continua marcado como teste');

-- 3. um por vez, e cada um uma vez na vida
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-3', 2, 'coordenador', 'teste mestre 2')$$, '[JA_HA_UM_ABERTO]');
SELECT pg_temp.exige(private.pedido_teste_fechar_saida('TM-1', 'coordenador'), 'fechar a mao');
SELECT pg_temp.exige(private.pedido_de_teste_retido(pg_temp.o(1)), 'e vale na hora');
SELECT pg_temp.exige(NOT private.pedido_teste_fechar_saida('TM-1', 'outro'), 'fechar de novo nao muda o registro');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-1', 2, 'coordenador', 'teste mestre 2')$$, '[JA_FOI_ABERTO]');

-- 4. passou a hora, fecha sozinha, e o proximo pode abrir
INSERT INTO private.pedido_teste_saida (order_id, order_number, aberta_por, motivo, aberta_em, vale_ate) VALUES (pg_temp.o(3), 'TM-3', 'coordenador', 'prazo vencido', clock_timestamp() - interval '3 hours', clock_timestamp() - interval '1 second');
SELECT pg_temp.exige(private.pedido_de_teste_retido(pg_temp.o(3)) AND pg_temp.anda(3) = '----', 'vencida nao deixa sair');
SELECT pg_temp.recusa($$SELECT private.pedido_teste_abrir_saida('TM-3', 2, 'coordenador', 'teste mestre 2')$$, '[JA_FOI_ABERTO]');
UPDATE public.orders SET status = 'confirmed' WHERE id = pg_temp.o(4);
SELECT pg_temp.exige(pg_temp.saiu(4) = '----', 'confirmado e fechado, nada sai');
SELECT pg_temp.exige(private.pedido_teste_abrir_saida('TM-4', 1, 'coordenador', 'teste mestre 4') IS NOT NULL, 'com a outra vencida, abre a proxima');
SELECT pg_temp.exige(pg_temp.saiu(4) = '---B', 'ja confirmado: o aviso retido sai ao abrir, ' || pg_temp.saiu(4));

-- 5. o registro nao se altera, nem para esticar a hora
SELECT pg_temp.recusa($$UPDATE private.pedido_teste_saida SET vale_ate = vale_ate + interval '1 hour' WHERE order_id = pg_temp.o(4)$$, '[REGISTRO_FIXO]');
SELECT pg_temp.recusa($$UPDATE private.pedido_teste_saida SET fechada_em = NULL WHERE order_id = pg_temp.o(1)$$, '[REGISTRO_FIXO]');
SELECT pg_temp.recusa($$UPDATE private.pedido_teste_saida SET fechada_em = now(), order_id = pg_temp.o(2) WHERE order_id = pg_temp.o(4)$$, '[REGISTRO_FIXO]');
SELECT pg_temp.recusa($$DELETE FROM private.pedido_teste_saida WHERE order_id = pg_temp.o(1)$$, '[REGISTRO_FIXO]');
SELECT pg_temp.recusa($$TRUNCATE private.pedido_teste_saida$$, '[REGISTRO_FIXO]');
SELECT pg_temp.recusa($$INSERT INTO private.pedido_teste_saida (order_id, order_number, aberta_por, motivo, vale_ate) VALUES (pg_temp.o(2), 'TM-2', 'coordenador', 'muito tempo', now() + interval '25 hours')$$, 'pedido_teste_saida_prazo');

-- 6. ninguem logado, nem as funcoes do servidor, abre, fecha ou le
SELECT pg_temp.exige((SELECT NOT bool_or(has_function_privilege(r, f, 'EXECUTE')) FROM unnest(ARRAY['anon', 'authenticated', 'service_role']) r,
  unnest(ARRAY['private.pedido_teste_abrir_saida(text, integer, text, text)', 'private.pedido_teste_fechar_saida(text, text)']) f), 'so quem aplica migration');
SELECT pg_temp.exige((SELECT NOT bool_or(has_table_privilege(r, 'private.pedido_teste_saida', p)) FROM unnest(ARRAY['anon', 'authenticated', 'service_role']) r, unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) p), 'tabela fechada');
SELECT 'saida_de_um_pedido_de_teste: OK' AS result;
ROLLBACK;
