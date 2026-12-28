-- pre-migration: SELECT (to_regprocedure('private.avisos_antigos_como_historico()') IS NOT NULL)::int
-- Asserções da migration 20270365000000 (aviso antigo fica como histórico; aviso de teste nunca é entregue).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/avisos_antigos_como_historico_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9650000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF position(p_codigo IN SQLERRM) = 0 OR SQLERRM LIKE 'falhou: aceitou%' THEN RAISE; END IF;
END $$;
-- destinos com entrega daquele aviso
CREATE FUNCTION pg_temp.saiu(p_chave text) RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg(e.destino, ',' ORDER BY e.destino), '-') FROM public.outbox o LEFT JOIN public.outbox_entregas e USING (evento_id) WHERE o.chave_unica = p_chave AND (e.destino IS NULL OR e.destino LIKE 'ensaio365%') $$;

SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
UPDATE public.evento_destinos SET ativo = false;
INSERT INTO public.salespeople (id, name, email, is_active, eh_teste) VALUES (pg_temp.o(8), 'Robo', 'robo365@teste.local', true, true), (pg_temp.o(9), 'Gente', 'gente365@teste.local', true, false);
-- 1 de teste; 2 de verdade; 3 de verdade com prazo; 4 nao existe mais
INSERT INTO public.orders (id, order_number, status, total, salesperson_id, prazo_prometido)
SELECT pg_temp.o(n), 'AV-' || n, 'pending', 10, CASE WHEN n = 1 THEN pg_temp.o(8) ELSE pg_temp.o(9) END, CASE WHEN n = 3 THEN '2026-12-30'::date END FROM generate_series(1, 3) n;
DELETE FROM public.outbox WHERE ids->>'champions_pedido_id' LIKE 'd965%';
DELETE FROM public.evento_publicacao_falha WHERE chave_negocio LIKE '%d965%';
INSERT INTO public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, criado_em)
SELECT 'champions.pedido.status', 'pedido_status:' || pg_temp.o(n) || ':confirmed:1797926677', 'promo_champions', 'sem_destino', '2026-12-22 08:04:37.433374+00' FROM generate_series(1, 4) n;
INSERT INTO public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, criado_em)
SELECT 'pedido.formalizado', 'pedido:' || pg_temp.o(n) || ':formalizado', 'promo_champions', 'sem_empresa_do_singu', '2026-12-22 08:04:37+00' FROM unnest(ARRAY[2, 4]) n;
-- o do pedido 1 ja estava guardado, com o conteudo dele
INSERT INTO public.outbox (tipo, versao, origem, ocorrido_em, ids, dados, chave_unica) VALUES ('champions.pedido.status', 1, 'promo_champions', '2026-12-22 08:04:37+00', jsonb_build_object('champions_pedido_id', pg_temp.o(1)), '{"etapa": "ja estava"}', 'pedido_status:' || pg_temp.o(1) || ':confirmed:1797926677');

-- 1. refaz pela chave, com a data original; nao refaz o que tinha prazo nem troca o que ja existia
SELECT pg_temp.exige(private.avisos_antigos_como_historico() = '{"refeitos": 2, "guardados": 3}', 'dois refeitos, tres guardados');
SELECT pg_temp.exige((SELECT ocorrido_em = '2026-12-22 08:04:37.433374+00' AND ids = jsonb_build_object('champions_pedido_id', pg_temp.o(4)) AND versao = 1
    AND dados = '{"etapa": "confirmed", "atualizado_em": "2026-12-22T08:04:37Z", "prazo_situacao": "normal"}' FROM public.outbox WHERE chave_unica = 'pedido_status:' || pg_temp.o(4) || ':confirmed:1797926677'), 'igual ao original, com a data dele');
SELECT pg_temp.exige((SELECT dados = '{"etapa": "ja estava"}' FROM public.outbox WHERE chave_unica = 'pedido_status:' || pg_temp.o(1) || ':confirmed:1797926677'), 'o que ja estava guardado nao muda');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.outbox WHERE chave_unica LIKE 'pedido_status:' || pg_temp.o(3) || '%'), 'com prazo prometido nao se inventa conteudo');
SELECT pg_temp.exige((SELECT string_agg(right(split_part(chave_negocio, ':', 2), 1) || '=' || motivo || CASE WHEN evento_id IS NULL THEN '' ELSE '+' END, ' ' ORDER BY id) FROM public.evento_publicacao_falha WHERE chave_negocio LIKE '%d965%')
  = '1=historico: sem_destino+ 2=sem_destino 3=sem_destino 4=historico: sem_destino+ 2=sem_empresa_do_singu 4=historico: sem_empresa_do_singu', 'so teste e inexistente viram historico, com o motivo original');
SELECT pg_temp.exige(private.avisos_antigos_como_historico() = '{"refeitos": 0, "guardados": 0}', 'de novo nao faz nada');

-- 2. ligar um destino nao manda nada antigo, nem chamando a funcao
INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, ativo) VALUES ('ensaio365', 'https://ensaio.teste/inbox', '{*}', 'PROMO_EVENTOS_ENSAIO', true);
SELECT pg_temp.recusa($$SELECT private.champions_outbox_enfileirar_sem_entrega('champions.pedido.status')$$, '[DESDE_OBRIGATORIO]');
SELECT pg_temp.exige(private.champions_outbox_enfileirar_sem_entrega('champions.pedido.status', '2026-12-01', 500) = 0, 'nenhum antigo entra na fila');
SELECT public.eventos_republicar_sem_destino('champions.pedido.status', 500);
INSERT INTO public.outbox_entregas (evento_id, destino) SELECT evento_id, 'ensaio365' FROM public.outbox WHERE chave_unica LIKE 'pedido_status:d965%';
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.outbox o JOIN public.outbox_entregas e USING (evento_id) WHERE o.chave_unica LIKE 'pedido_status:d965%'), 'nem gravando direto na porta');

-- 3. o que acontece depois de ligar sai; de teste ou de pedido inexistente, nao
SELECT private.champions_fato_publicar('champions.pedido.status', 'promo_champions', '{"etapa": "x"}', jsonb_build_object('champions_pedido_id', pg_temp.o(n)), 'novo365:' || n, 1) FROM unnest(ARRAY[1, 2, 4]) n;
SELECT pg_temp.exige(concat_ws(' ', pg_temp.saiu('novo365:1'), pg_temp.saiu('novo365:2'), pg_temp.saiu('novo365:4')) = '- ensaio365 -', 'so o de verdade sai: ' || concat_ws(' ', pg_temp.saiu('novo365:1'), pg_temp.saiu('novo365:2'), pg_temp.saiu('novo365:4')));
SELECT private.champions_fato_publicar('cliente.atualizado', 'promo_champions', '{}', '{"singu_empresa_id": "x"}', 'novo365:sempedido', 1);
SELECT pg_temp.exige(pg_temp.saiu('novo365:sempedido') = 'ensaio365', 'aviso sem pedido segue como sempre');
-- gravar direto na porta tambem nao serve para o de teste
INSERT INTO public.outbox (tipo, versao, origem, ids, dados, chave_unica) VALUES ('champions.pedido.status', 1, 'promo_champions', jsonb_build_object('champions_pedido_id', pg_temp.o(1)), '{}', 'novo365:teste');
INSERT INTO public.outbox_entregas (evento_id, destino) SELECT evento_id, 'ensaio365' FROM public.outbox WHERE chave_unica = 'novo365:teste';
SELECT pg_temp.exige(pg_temp.saiu('novo365:teste') = '-', 'pedido de teste nao passa pela porta');

-- 4. entrega que faltou depois de ligado se recupera; destino ligado mais tarde nao recebe o de antes
DELETE FROM public.outbox_entregas e USING public.outbox o WHERE o.evento_id = e.evento_id AND o.chave_unica = 'novo365:2';
SELECT pg_temp.exige(private.champions_outbox_enfileirar_sem_entrega('champions.pedido.status', now() - interval '1 hour', 500) = 1, 'so o que faltou entra na fila');
SELECT pg_temp.exige(pg_temp.saiu('novo365:2') = 'ensaio365', 'recupera o que faltou');
UPDATE public.evento_destinos SET ativo = false WHERE nome = 'ensaio365';
UPDATE private.destino_ligado SET ligado_em = now() - interval '1 day' WHERE destino = 'ensaio365';
UPDATE public.outbox SET ocorrido_em = now() - interval '1 minute' WHERE chave_unica = 'novo365:2';
DELETE FROM public.outbox_entregas e USING public.outbox o WHERE o.evento_id = e.evento_id AND o.chave_unica = 'novo365:2';
UPDATE public.evento_destinos SET ativo = true WHERE nome = 'ensaio365';
SELECT pg_temp.exige(private.champions_outbox_enfileirar_sem_entrega('champions.pedido.status', now() - interval '1 hour', 500) = 0, 'ligar de novo conta como ligacao nova');
SELECT pg_temp.exige(pg_temp.saiu('novo365:2') = '-', 'e o de antes nao sai');
SELECT pg_temp.exige((SELECT NOT bool_or(has_table_privilege(r, 'private.destino_ligado', 'SELECT')) FROM unnest(ARRAY['anon', 'authenticated', 'service_role']) r)
  AND NOT has_function_privilege('service_role', 'private.avisos_antigos_como_historico()', 'EXECUTE'), 'fechado');
SELECT 'avisos_antigos_como_historico: OK' AS result;
ROLLBACK;
