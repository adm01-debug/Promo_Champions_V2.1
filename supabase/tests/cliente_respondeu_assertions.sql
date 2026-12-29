-- pre-migration: SELECT (to_regprocedure('private.cliente_respondeu_tratar(uuid)') IS NOT NULL)::int
-- Asserções da migration 20270362000000 (cliente respondeu no Zapp, a cadência para).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/cliente_respondeu_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.i(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9620000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- manda o aviso como o Zapp manda; ids por fora; horas atras. A caixa de entrada ja trata ao receber: chamar de novo prova que repetir nao refaz
CREATE FUNCTION pg_temp.zapp(n int, p_ids jsonb, horas int DEFAULT 0, p_origem text DEFAULT 'zapp') RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em)
  VALUES (pg_temp.i(100 + n), 'cliente.respondeu', p_origem, p_ids || jsonb_build_object('zapp_mensagem_id', 'm' || n, 'zapp_conversa_id', 'c1'),
          jsonb_build_object('recebido_em', now() - make_interval(hours => horas), 'canal', 'WhatsApp'), now());
  RETURN COALESCE(public.eventos_tratador_do_sistema(pg_temp.i(100 + n))->>'ignorado', 'tratado');
END $$;
CREATE FUNCTION pg_temp.cad() RETURNS text LANGUAGE sql AS $$
  SELECT string_agg(CASE status WHEN 'active' THEN 'A' WHEN 'paused' THEN 'P' ELSE '?' END, '' ORDER BY id) FROM public.prospect_cadences WHERE id::text LIKE 'd9620000%' $$;
CREATE FUNCTION pg_temp.religa() RETURNS void LANGUAGE sql AS $$
  UPDATE public.prospect_cadences SET status = 'active', paused_reason = NULL WHERE id::text LIKE 'd9620000%' $$;

SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
UPDATE public.cadences SET is_active = false;
INSERT INTO auth.users (id, email) VALUES (pg_temp.i(91), 'v1@resposta.local'), (pg_temp.i(92), 'v2@resposta.local');
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES (pg_temp.i(91), 'V1', 'v1@resposta.local', pg_temp.i(91), true), (pg_temp.i(92), 'V2', 'v2@resposta.local', pg_temp.i(92), true);
-- 1 e 2: mesmo contato, vendedores diferentes; 3: outro contato da mesma empresa; 4: outra empresa; 5: mesmo contato, ja aprovado; 6: cadencia que nao
-- para com resposta; 7: mesma empresa, sem contato
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES (pg_temp.i(2), 'Empresa', 'x', 10, 'proposal', pg_temp.i(92));
ALTER TABLE public.quotes DISABLE TRIGGER USER;
INSERT INTO public.quotes (id, client_name, title, quote_number, total_value, status, created_by, external_quote_id, singu_contato_id, singu_empresa_id, sale_id, sent_at)
SELECT pg_temp.i(n), 'Empresa', 't', 'R-' || n, 10, CASE WHEN n = 5 THEN 'approved' ELSE 'sent' END, CASE WHEN n = 2 THEN pg_temp.i(92) ELSE pg_temp.i(91) END, 'gifts-r' || n,
       CASE WHEN n IN (1, 2, 5) THEN 'ct-1' WHEN n = 3 THEN 'ct-3' WHEN n = 4 THEN 'ct-4' WHEN n = 6 THEN 'ct-6' END, CASE WHEN n = 4 THEN 'emp-4' WHEN n = 6 THEN 'emp-6' ELSE 'emp-1' END,
       CASE WHEN n = 2 THEN pg_temp.i(2) END, now() - interval '2 days' FROM generate_series(1, 7) n;
ALTER TABLE public.quotes ENABLE TRIGGER USER;
INSERT INTO public.cadences (id, name, stop_on_reply) VALUES (pg_temp.i(81), 'Para', true), (pg_temp.i(82), 'Nao para', false);
INSERT INTO public.cadence_steps (id, cadence_id, day_number, action_type, title, step_order) VALUES (pg_temp.i(83), pg_temp.i(81), 1, 'email', 'Passo', 1);
-- a cadencia do orcamento 2 esta presa na venda dele
INSERT INTO public.prospect_cadences (id, cadence_id, quote_id, sale_id, status, started_at)
SELECT pg_temp.i(n), CASE WHEN n = 6 THEN pg_temp.i(82) ELSE pg_temp.i(81) END, CASE WHEN n <> 2 THEN pg_temp.i(n) END, CASE WHEN n = 2 THEN pg_temp.i(2) END, 'active', now() - interval '1 day' FROM generate_series(1, 7) n;
INSERT INTO public.cadence_tasks (prospect_cadence_id, cadence_step_id, scheduled_date, status) VALUES (pg_temp.i(1), pg_temp.i(83), CURRENT_DATE + 1, 'pending'), (pg_temp.i(1), pg_temp.i(83), CURRENT_DATE - 1, 'completed'), (pg_temp.i(4), pg_temp.i(83), CURRENT_DATE + 1, 'pending');

-- 1. so o Zapp publica; quem nao tem orcamento enviado nao muda nada
DO $$ BEGIN
  PERFORM pg_temp.zapp(1, '{"singu_contato_id": "ct-1"}', 0, 'gifts'); RAISE EXCEPTION 'falhou: aceitou de outro sistema';
EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'origem_nao_e_dono%' THEN RAISE; END IF; END $$;
SELECT pg_temp.exige(pg_temp.zapp(2, '{"singu_contato_id": "ct-9"}') = 'sem_orcamento_enviado', 'contato desconhecido');
SELECT pg_temp.exige(pg_temp.zapp(3, '{}') = 'sem_orcamento_enviado', 'sem nenhum id');
SELECT pg_temp.exige(pg_temp.cad() = 'AAAAAAA', 'nada parou: ' || pg_temp.cad());

-- 2. resposta de antes da cadencia nao para a cadencia nova
SELECT pg_temp.zapp(4, '{"singu_contato_id": "ct-1"}', 30);
SELECT pg_temp.exige(pg_temp.cad() = 'AAAAAAA', 'resposta antiga: ' || pg_temp.cad());

-- 3. pelo contato: param todos os enviados dele, inclusive a cadencia presa na venda; o resto segue
SELECT pg_temp.zapp(5, '{"singu_contato_id": "ct-1", "singu_empresa_id": "emp-1"}');
SELECT pg_temp.exige(pg_temp.cad() = 'PPAAAAA', 'pelo contato: ' || pg_temp.cad());
SELECT pg_temp.exige((SELECT bool_and(paused_reason = 'response_detected:whatsapp') FROM public.prospect_cadences WHERE id IN (pg_temp.i(1), pg_temp.i(2))), 'motivo que a tela ja conhece');
SELECT pg_temp.exige((SELECT string_agg(status, ',' ORDER BY status) FROM public.cadence_tasks WHERE prospect_cadence_id = pg_temp.i(1)) = 'completed,skipped' AND (SELECT status = 'pending' FROM public.cadence_tasks WHERE prospect_cadence_id = pg_temp.i(4)), 'tarefas do cliente que respondeu');
SELECT pg_temp.exige((SELECT string_agg(right(user_id::text, 2), ',' ORDER BY user_id) FROM public.notifications WHERE type = 'cliente_respondeu') = '91,92', 'um aviso para cada vendedor, sem repetir');
SELECT pg_temp.zapp(6, '{"singu_contato_id": "ct-1"}');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.notifications WHERE type = 'cliente_respondeu'), 'segunda mensagem, sem cadencia ativa, nao avisa de novo');

-- 4. pelo orcamento, que leva ao contato; e pela empresa, so quando nao ha contato
SELECT pg_temp.religa();
SELECT pg_temp.zapp(7, '{"gifts_orcamento_id": "gifts-r1", "singu_empresa_id": "emp-1"}');
SELECT pg_temp.exige(pg_temp.cad() = 'PPAAAAA', 'pelo orcamento: ' || pg_temp.cad());
SELECT pg_temp.religa();
SELECT pg_temp.zapp(8, '{"singu_contato_id": "ct-9", "singu_empresa_id": "emp-1"}');
SELECT pg_temp.exige(pg_temp.cad() = 'AAAAAAA', 'outro contato da empresa nao para os colegas: ' || pg_temp.cad());
SELECT pg_temp.zapp(9, '{"singu_empresa_id": "emp-1"}');
SELECT pg_temp.exige(pg_temp.cad() = 'PPPAAAP', 'pela empresa: ' || pg_temp.cad());

-- 5. cadencia marcada para nao parar com resposta segue
SELECT pg_temp.zapp(10, '{"singu_contato_id": "ct-6"}');
SELECT pg_temp.exige(pg_temp.cad() = 'PPPAAAP', 'cadencia que nao para: ' || pg_temp.cad());
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'private.cliente_respondeu_tratar(uuid)', 'EXECUTE'), 'so o servidor');
SELECT 'cliente_respondeu: OK' AS result;
ROLLBACK;
