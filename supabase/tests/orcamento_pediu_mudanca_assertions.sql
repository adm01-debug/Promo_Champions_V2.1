-- pre-migration: SELECT (to_regclass('public.orcamento_mudanca') IS NOT NULL)::int
-- Asserções da migration 20270349000000 (cliente pediu mudança no orçamento).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/orcamento_pediu_mudanca_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a8000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b8000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.q(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d8000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', pg_temp.u(n)::text, true), set_config('request.jwt.claim.role', 'authenticated', true);
$$;
CREATE FUNCTION pg_temp.recusa(q uuid, texto text, canal text, codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM public.orcamento_registrar_mudanca(q, texto, canal);
  RAISE EXCEPTION 'falhou: aceitou %', codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '[' || codigo || ']%' THEN RAISE EXCEPTION 'falhou: esperava %, veio %', codigo, SQLERRM; END IF;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

-- 1 e 2: vendedores; 3: gerente; 4: login sem papel e sem cadastro de vendedor
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'mud' || n || '@teste.local' FROM generate_series(1, 4) n;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'salesperson'), (pg_temp.u(2), 'salesperson'), (pg_temp.u(3), 'manager') ON CONFLICT DO NOTHING;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) SELECT pg_temp.v(n), 'Vendedor ' || n, 'mud' || n || '@teste.local', pg_temp.u(n), true FROM generate_series(1, 2) n;
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES ('e8000000-0000-4000-8000-000000000001', 'Empresa', 'Canecas', 5000, 'proposal', pg_temp.v(1));
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, sale_id) SELECT pg_temp.q(n), 'Empresa', 'Canecas ' || n, 5000, 'draft', CASE WHEN n < 3 THEN pg_temp.v(1) END, CASE WHEN n = 1 THEN 'e8000000-0000-4000-8000-000000000001'::uuid END FROM generate_series(1, 3) n;
UPDATE public.quotes SET status = 'sent', sent_at = now() - interval '1 day' WHERE id = pg_temp.q(3);
UPDATE public.quotes SET status = 'sent', sent_at = now() - interval '1 day' WHERE id = pg_temp.q(1);
INSERT INTO public.cadences (id, name) VALUES ('f8000000-0000-4000-8000-000000000001', 'Cadencia');
INSERT INTO public.cadence_steps (cadence_id, day_number, action_type, title, step_order) SELECT 'f8000000-0000-4000-8000-000000000001', n, 'email', 'Passo ' || n, n FROM generate_series(1, 2) n;
DELETE FROM public.prospect_cadences WHERE quote_id = pg_temp.q(1);
INSERT INTO public.prospect_cadences (id, cadence_id, quote_id, status) VALUES ('f8000000-0000-4000-8000-000000000002', 'f8000000-0000-4000-8000-000000000001', pg_temp.q(1), 'active');

SET LOCAL ROLE authenticated;
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa(pg_temp.q(1), 'quero azul', 'whatsapp', 'QUOTE_NOT_FOUND');
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa(pg_temp.q(1), '  ', 'whatsapp', 'TEXTO_INVALIDO');
SELECT pg_temp.recusa(pg_temp.q(1), 'quero azul', 'carta', 'CANAL_INVALIDO');
SELECT pg_temp.recusa(pg_temp.q(2), 'quero azul', 'email', 'NAO_ENVIADO');
SELECT pg_temp.recusa(pg_temp.q(1), E'\n\n\t \n', 'whatsapp', 'TEXTO_INVALIDO');
SELECT public.orcamento_registrar_mudanca(pg_temp.q(1), E' quero azul\n', 'whatsapp') ->> 'mudanca_id' AS um \gset
SELECT pg_temp.exige((SELECT r ->> 'mudanca_id' = :'um' AND (r ->> 'repetido')::boolean FROM (SELECT public.orcamento_registrar_mudanca(pg_temp.q(1), E'quero \n azul', 'whatsapp') r) x), 'o mesmo pedido, com outro espaco, e um so');
SELECT pg_temp.exige((SELECT count(*) = 1 AND min(texto) = 'quero azul' FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(1)), 'vendedor ve o pedido registrado');
SELECT pg_temp.entra(2);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(1)), 'outro vendedor nao ve');
DO $$ BEGIN
  INSERT INTO public.orcamento_mudanca (quote_id, texto, canal) VALUES (pg_temp.q(1), 'por fora', 'email');
  RAISE EXCEPTION 'falhou: gravou por fora da funcao';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
RESET ROLE;

SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(t.salesperson_id = pg_temp.v(1) AND t.priority = 'high' AND t.status = 'pending' AND t.description = 'Empresa: quero azul' AND t.sale_id = 'e8000000-0000-4000-8000-000000000001')
  FROM public.tasks t JOIN public.orcamento_mudanca m ON m.task_id = t.id WHERE m.quote_id = pg_temp.q(1)), 'uma tarefa para o vendedor, com o texto do cliente');
SELECT pg_temp.exige((SELECT status = 'paused' AND paused_reason LIKE 'response_detected%' FROM public.prospect_cadences WHERE id = 'f8000000-0000-4000-8000-000000000002'), 'cadencia para');
SELECT pg_temp.exige((SELECT status = 'sent' FROM public.quotes WHERE id = pg_temp.q(1)), 'orcamento segue enviado');

-- com pedido em aberto nao vence sozinho: nem perda "Sem resposta", nem venda derrubada
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
UPDATE public.quotes SET status = 'expired' WHERE id = pg_temp.q(1);
SELECT pg_temp.exige((SELECT q.status = 'sent' AND q.rejection_reason IS NULL AND s.status = 'proposal' FROM public.quotes q JOIN public.sales s ON s.id = q.sale_id WHERE q.id = pg_temp.q(1)), 'a rotina diaria nao vence orcamento com pedido em aberto');
UPDATE public.quotes SET status = 'expired', notes = 'veio do Gifts' WHERE id = pg_temp.q(1);
SELECT pg_temp.exige((SELECT status = 'sent' AND notes = 'veio do Gifts' FROM public.quotes WHERE id = pg_temp.q(1)), 'o resto do aviso do Gifts entra; o vencimento nao');

-- a proposta refeita passa por rascunho e sai de novo: resolve, conclui a tarefa e a cadencia recomeca
UPDATE public.quotes SET status = 'draft' WHERE id = pg_temp.q(1);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(1) AND resolvida_em IS NULL), 'em rascunho o pedido continua em aberto');
UPDATE public.quotes SET status = 'sent', sent_at = now() - interval '2 minutes' WHERE id = pg_temp.q(1);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(1) AND resolvida_em IS NULL)
  AND (SELECT t.status = 'completed' FROM public.tasks t JOIN public.orcamento_mudanca m ON m.task_id = t.id WHERE m.quote_id = pg_temp.q(1)), 'enviado de novo: pedido resolvido e tarefa concluida');
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(cadence_id = 'f8000000-0000-4000-8000-000000000001') FROM public.prospect_cadences WHERE quote_id = pg_temp.q(1) AND status = 'active')
  AND (SELECT count(*) = 2 FROM public.cadence_tasks t JOIN public.prospect_cadences c ON c.id = t.prospect_cadence_id WHERE c.quote_id = pg_temp.q(1) AND c.status = 'active' AND t.status = 'pending')
  AND (SELECT status = 'cancelled' FROM public.prospect_cadences WHERE id = 'f8000000-0000-4000-8000-000000000002'), 'a mesma cadencia recomeca do primeiro passo, uma so');

-- so a data de envio nova tambem conta como reenvio; a gerencia registra o mesmo texto de novo
SELECT pg_temp.entra(3);
SELECT pg_temp.exige((SELECT NOT (r ->> 'repetido')::boolean FROM (SELECT public.orcamento_registrar_mudanca(pg_temp.q(1), 'quero azul', 'telefone') r) x), 'depois do reenvio, o mesmo texto e pedido novo');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.prospect_cadences WHERE quote_id = pg_temp.q(1) AND status = 'active'), 'cadencia para de novo');
UPDATE public.quotes SET sent_at = now() WHERE id = pg_temp.q(1);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.prospect_cadences WHERE quote_id = pg_temp.q(1) AND status = 'active')
  AND (SELECT count(*) = 0 FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(1) AND resolvida_em IS NULL), 'reenvio pelo Champions resolve igual');

-- cadencia pausada por outro motivo nao recomeca
UPDATE public.prospect_cadences SET status = 'paused', paused_reason = 'ferias' WHERE quote_id = pg_temp.q(1) AND status = 'active';
UPDATE public.quotes SET sent_at = now() + interval '1 second' WHERE id = pg_temp.q(1);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.prospect_cadences WHERE quote_id = pg_temp.q(1) AND status = 'active'), 'pausa de outro motivo fica');

-- orcamento sem vendedor: quem nao e da gestao nao registra; a gestao registra e fica avisada
SELECT pg_temp.entra(4);
SELECT pg_temp.recusa(pg_temp.q(3), 'quero azul', 'email', 'QUOTE_NOT_FOUND');
SELECT pg_temp.entra(3);
SELECT pg_temp.exige((SELECT (r ->> 'sem_vendedor')::boolean FROM (SELECT public.orcamento_registrar_mudanca(pg_temp.q(3), 'quero azul', 'email') r) x), 'a tela fica sabendo que nao ha vendedor');
SELECT pg_temp.exige((SELECT bool_and(task_id IS NULL) FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(3))
  AND EXISTS (SELECT 1 FROM public.notifications WHERE type = 'orcamento_sem_vendedor' AND user_id = pg_temp.u(3) AND metadata->>'quote_id' = pg_temp.q(3)::text), 'sem vendedor, a gestao e avisada em vez de tarefa sem dono');

-- recusado pelo cliente: o pedido se resolve e nada recomeca
UPDATE public.quotes SET status = 'rejected', rejection_reason = 'Valor' WHERE id = pg_temp.q(3);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(3) AND resolvida_em IS NULL) AND (SELECT count(*) = 0 FROM public.prospect_cadences WHERE quote_id = pg_temp.q(3) AND status = 'active' AND started_at > now()), 'recusado resolve o pedido');
SELECT 'orcamento_pediu_mudanca: OK' AS result;
ROLLBACK;
