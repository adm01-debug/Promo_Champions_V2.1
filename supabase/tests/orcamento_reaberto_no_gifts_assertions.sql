-- pre-migration: SELECT (to_regprocedure('public.orcamento_situacao_do_gifts(text, text, text, timestamptz)') IS NOT NULL)::int
-- Asserções da migration 20270355000000 (orçamento reaberto no Gifts volta a rascunho, e o cartão ao funil).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/orcamento_reaberto_no_gifts_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.q(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9300000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.s(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e9300000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.p(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('f9300000-0000-4000-8000-00000000000' || n)::uuid $$;
-- aviso do Gifts ocorrido ha tantos minutos
CREATE FUNCTION pg_temp.avisa(n int, novo text, antes text, minutos int DEFAULT 0) RETURNS text LANGUAGE sql AS $$
  SELECT public.orcamento_situacao_do_gifts('gifts-' || n, novo, antes, now() - make_interval(mins => minutos))->>'resultado' $$;
-- orcamento | cartao | motivo de perda do cartao
CREATE FUNCTION pg_temp.ve(n int) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', q.status, COALESCE(s.status, '-'), COALESCE(s.loss_reason, '-')) FROM public.quotes q LEFT JOIN public.sales s ON s.id = q.sale_id WHERE q.id = pg_temp.q(n) $$;

-- 1 enviado, cartao em negociacao; 2 vencido, cartao caiu de negociacao; 3 recusado, cartao caiu de qualificado; 4 aprovado;
-- 5 enviado, cartao perdido a mao; 6 rascunho; 7 enviado e com "pediu mudanca"; 8 enviado, sem cartao
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
DELETE FROM public.cadence_enrollment_rules;
UPDATE public.cadences SET is_active = false;
INSERT INTO public.salespeople (id, name, email, is_active) VALUES (pg_temp.s(9), 'Vendedora', 'reaberto@teste.local', true);
INSERT INTO public.clients (id, name) VALUES (pg_temp.p(9), 'Empresa');
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) SELECT pg_temp.s(n), 'Empresa', 'Caneca', 1000, 'proposal', pg_temp.s(9) FROM generate_series(1, 7) n;
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, sale_id, external_quote_id, quote_number, client_id, valid_until)
SELECT pg_temp.q(n), 'Empresa', 'Canecas', 1000, 'draft', pg_temp.s(9), CASE WHEN n < 8 THEN pg_temp.s(n) END, 'gifts-' || n, 'O-' || n, CASE WHEN n < 3 THEN pg_temp.p(9) END, CURRENT_DATE + 5 FROM generate_series(1, 8) n;
UPDATE public.quotes SET status = 'sent', sent_at = now() - interval '3 days' WHERE id IN (pg_temp.q(1), pg_temp.q(2), pg_temp.q(3), pg_temp.q(5), pg_temp.q(7), pg_temp.q(8));
UPDATE public.sales SET status = CASE WHEN id = pg_temp.s(3) THEN 'qualified' ELSE 'negotiation' END WHERE id IN (pg_temp.s(1), pg_temp.s(2), pg_temp.s(3), pg_temp.s(5), pg_temp.s(7));
UPDATE public.quotes SET status = 'expired' WHERE id = pg_temp.q(2);
UPDATE public.quotes SET status = 'rejected', rejection_reason = 'Preço alto' WHERE id = pg_temp.q(3);
UPDATE public.sales SET status = 'cancelled', loss_reason = 'Preço alto' WHERE id = pg_temp.s(5);
ALTER TABLE public.quotes DISABLE TRIGGER USER;
UPDATE public.quotes SET status = 'approved' WHERE id = pg_temp.q(4);
ALTER TABLE public.quotes ENABLE TRIGGER USER;
DELETE FROM public.prospect_cadences WHERE quote_id IN (SELECT pg_temp.q(n) FROM generate_series(1, 8) n);
INSERT INTO public.cadences (id, name) VALUES (pg_temp.p(1), 'Cadencia'), (pg_temp.p(2), 'Outra');
INSERT INTO public.prospect_cadences (id, cadence_id, quote_id, status, paused_reason) VALUES
  (pg_temp.p(3), pg_temp.p(1), pg_temp.q(1), 'active', NULL), (pg_temp.p(7), pg_temp.p(1), pg_temp.q(7), 'paused', 'response_detected:pediu_mudanca'), (pg_temp.p(8), pg_temp.p(1), pg_temp.q(8), 'active', NULL);
INSERT INTO public.cadence_steps (id, cadence_id, day_number, action_type, title, step_order) VALUES (pg_temp.p(4), pg_temp.p(1), 1, 'email', 'Passo', 1);
INSERT INTO public.cadence_tasks (prospect_cadence_id, cadence_step_id, scheduled_date, status)
SELECT c, pg_temp.p(4), CURRENT_DATE + (row_number() OVER ())::int, st FROM (VALUES (pg_temp.p(3), 'pending'), (pg_temp.p(3), 'completed'), (pg_temp.p(7), 'pending'), (pg_temp.p(8), 'pending')) x(c, st);
SELECT pg_temp.exige(pg_temp.ve(2) = 'expired|cancelled|Sem resposta' AND pg_temp.ve(3) = 'rejected|cancelled|Preço alto', 'cenario: ' || pg_temp.ve(2) || ' ' || pg_temp.ve(3));

-- 1. o que nao e reabertura nao muda nada
SELECT pg_temp.exige((SELECT bool_and(pg_temp.avisa(1, novo, antes) = 'sem_efeito') FROM (VALUES ('pending', 'draft'), ('pending', NULL), ('sent', 'pending'), ('viewed', 'sent'), ('expired', 'sent'),
  ('draft', 'sent'), ('change_requested', 'sent'), (NULL, 'sent'), ('approved', 'sent')) x(novo, antes)), 'so reabertura tem efeito');
SELECT pg_temp.exige(pg_temp.ve(1) = 'sent|negotiation|-' AND (SELECT gifts_situacao_em IS NULL FROM public.quotes WHERE id = pg_temp.q(1)), 'nada mudou');
SELECT pg_temp.exige(public.orcamento_situacao_do_gifts('nao-existe', 'pending', 'sent', now())->>'resultado' = 'orcamento_nao_encontrado', 'orcamento que nao chegou aqui');
DO $$ BEGIN
  PERFORM public.orcamento_situacao_do_gifts('gifts-1', 'pending', 'sent', now() + interval '1 hour'); RAISE EXCEPTION 'falhou: aceitou hora adiantada';
EXCEPTION WHEN invalid_parameter_value THEN NULL; END $$;
DO $$ BEGIN
  PERFORM public.orcamento_situacao_do_gifts('gifts-1', 'pending', 'sent', NULL); RAISE EXCEPTION 'falhou: aceitou sem hora';
EXCEPTION WHEN invalid_parameter_value THEN NULL; END $$;
SELECT pg_temp.exige(pg_temp.avisa(1, 'pending', 'sent', 60 * 24 * 4) = 'aviso_antigo' AND pg_temp.ve(1) = 'sent|negotiation|-', 'aviso de antes do ultimo envio nao vale');

CREATE TEMP TABLE antes AS SELECT count(*) AS n FROM public.deal_stage_transitions WHERE sale_id = pg_temp.s(1);
-- 2. enviado e reaberto: rascunho, cartao na mesma etapa sem passar por outra, lembretes encerrados, e o cliente tem o registro
SELECT pg_temp.exige(pg_temp.avisa(1, 'pending', 'viewed', 10) = 'reaberto' AND pg_temp.ve(1) = 'draft|negotiation|-', 'reaberto: ' || pg_temp.ve(1));
SELECT pg_temp.exige((SELECT count(*) FROM public.deal_stage_transitions WHERE sale_id = pg_temp.s(1)) = (SELECT n FROM antes), 'nao passou por outra etapa');
SELECT pg_temp.exige((SELECT reaberto_em IS NOT NULL AND gifts_situacao_em = now() - interval '10 minutes' AND valid_until = CURRENT_DATE + 5 FROM public.quotes WHERE id = pg_temp.q(1)), 'data da reabertura; validade como estava');
SELECT pg_temp.exige((SELECT status = 'cancelled' FROM public.prospect_cadences WHERE id = pg_temp.p(3))
  AND (SELECT string_agg(status, ',' ORDER BY status) = 'completed,skipped' FROM public.cadence_tasks WHERE prospect_cadence_id = pg_temp.p(3)), 'lembretes da proposta velha encerrados; o feito continua feito');
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(content = 'Orçamento O-1 reaberto no Promo Gifts' AND metadata->>'situacao_anterior' = 'sent') FROM public.client_interactions WHERE client_id = pg_temp.p(9)), 'linha do tempo do cliente');
SELECT pg_temp.exige(pg_temp.avisa(1, 'pending', 'sent', 10) = 'aviso_antigo' AND pg_temp.avisa(1, 'draft', 'pending', 5) = 'ja_em_rascunho', 'repetido');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.client_interactions WHERE client_id = pg_temp.p(9)), 'repetido nao registra de novo');

-- 3. enviado de novo e um aviso velho atrasado: continua enviado
UPDATE public.quotes SET status = 'sent', sent_at = now() WHERE id = pg_temp.q(1);
SELECT pg_temp.exige(pg_temp.avisa(1, 'pending', 'sent', 2) = 'aviso_antigo' AND pg_temp.ve(1) = 'sent|proposal|-', 'aviso atrasado nao derruba a proposta nova: ' || pg_temp.ve(1));

-- 4. vencido ou recusado: o cartao sai de Perdido, volta para a etapa de onde saiu e perde o motivo
SELECT pg_temp.exige(pg_temp.avisa(2, 'pending', 'expired') = 'reaberto' AND pg_temp.ve(2) = 'draft|negotiation|-', 'vencido: ' || pg_temp.ve(2));
SELECT pg_temp.exige(pg_temp.avisa(3, 'draft', 'rejected') = 'reaberto' AND pg_temp.ve(3) = 'draft|qualified|-', 'recusado: ' || pg_temp.ve(3));
SELECT pg_temp.exige((SELECT rejection_reason IS NULL FROM public.quotes WHERE id = pg_temp.q(3)), 'motivo da recusa sai do orcamento');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.deal_outcomes WHERE sale_id IN (pg_temp.s(2), pg_temp.s(3))), 'deixa de contar como perda');

-- 5. aprovado nao volta atras; cartao que o vendedor perdeu a mao continua perdido
SELECT pg_temp.exige(pg_temp.avisa(4, 'pending', 'sent') = 'nao_reabre' AND pg_temp.ve(4) LIKE 'approved|%', 'aprovado fica');
SELECT pg_temp.exige(pg_temp.avisa(5, 'pending', 'sent') = 'reaberto' AND pg_temp.ve(5) = 'draft|cancelled|Preço alto', 'perdido a mao: ' || pg_temp.ve(5));
SELECT pg_temp.exige(pg_temp.avisa(6, 'draft', 'pending') = 'ja_em_rascunho' AND pg_temp.ve(6) LIKE 'draft|%', 'rascunho segue rascunho');

-- 6. cadencia parada por "pediu mudanca" fica parada, esperando o reenvio; sem cartao tambem reabre
SELECT pg_temp.exige(pg_temp.avisa(7, 'pending', 'sent') = 'reaberto', 'reabre com pedido de mudanca');
SELECT pg_temp.exige((SELECT status = 'paused' FROM public.prospect_cadences WHERE id = pg_temp.p(7))
  AND (SELECT bool_and(status = 'pending') FROM public.cadence_tasks WHERE prospect_cadence_id = pg_temp.p(7)), 'pediu mudanca continua parada');
SELECT pg_temp.exige(pg_temp.avisa(8, 'pending', 'sent') = 'reaberto' AND pg_temp.ve(8) = 'draft|-|-', 'sem cartao: ' || pg_temp.ve(8));
SELECT pg_temp.exige((SELECT status = 'cancelled' FROM public.prospect_cadences WHERE id = pg_temp.p(8)), 'sem cartao');

-- 7. rascunho feito aqui, fora da reabertura, segue como antes; e so o servidor chama a funcao
UPDATE public.quotes SET status = 'draft' WHERE id = pg_temp.q(1);
SELECT pg_temp.exige(pg_temp.ve(1) = 'draft|lead|-', 'voltar a rascunho pela tela continua levando a Ativacao: ' || pg_temp.ve(1));
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'public.orcamento_situacao_do_gifts(text, text, text, timestamptz)', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'public.orcamento_situacao_do_gifts(text, text, text, timestamptz)', 'EXECUTE')
  AND has_function_privilege('service_role', 'public.orcamento_situacao_do_gifts(text, text, text, timestamptz)', 'EXECUTE'), 'so o servidor');
SELECT 'orcamento_reaberto_no_gifts: OK' AS result;
ROLLBACK;
