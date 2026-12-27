-- pre-migration: SELECT (to_regprocedure('private.orcamento_lembrar_aprovacao(timestamptz)') IS NOT NULL)::int
-- Asserções da migration 20270357100000 (lembrete de cobrar o e-mail de aprovação 24 h depois do envio).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/lembrete_da_aprovacao_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.q(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9571000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- hora de Brasilia numa semana sem feriado: 11/01/2027 e segunda-feira
CREATE FUNCTION pg_temp.h(p text) RETURNS timestamptz LANGUAGE sql AS $$ SELECT p::timestamp AT TIME ZONE 'America/Sao_Paulo' $$;
CREATE FUNCTION pg_temp.lembrados() RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg(substr(quote_number, 3), ',' ORDER BY quote_number), '') FROM public.quotes WHERE id::text LIKE 'd9571000%' AND lembrete_aprovacao_em IS NOT NULL $$;
CREATE FUNCTION pg_temp.tarefa(n int) RETURNS text LANGUAGE sql AS $$ SELECT t.status::text FROM public.quotes o JOIN public.tasks t ON t.id = o.lembrete_aprovacao_task_id WHERE o.id = pg_temp.q(n) $$;

SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
DELETE FROM public.calendario_feriado WHERE data BETWEEN '2027-01-08' AND '2027-01-20';
UPDATE public.app_config SET value = jsonb_build_object('horas', 24, 'desde', pg_temp.h('2027-01-08 00:00')) WHERE key = 'orcamento.lembrete_aprovacao';
INSERT INTO auth.users (id, email) VALUES (pg_temp.q(91), 'lembrete@teste.local');
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES (pg_temp.q(91), 'Vendedora', 'lembrete@teste.local', pg_temp.q(91), true), (pg_temp.q(92), 'Desligado', 'fora@teste.local', NULL, false);
-- 1 a 9 enviados segunda 10h, mudando uma coisa em cada; 10 sexta 15h; 11 antes de a regra valer
ALTER TABLE public.quotes DISABLE TRIGGER USER;
INSERT INTO public.quotes (id, quote_number, client_name, title, total_value, status, created_by, sent_at, valid_until, eh_teste)
SELECT pg_temp.q(n), 'L-' || lpad(n::text, 2, '0'), 'Empresa', 't', 1000, CASE WHEN n = 2 THEN 'approved' WHEN n = 3 THEN 'draft' ELSE 'sent' END,
       CASE n WHEN 4 THEN pg_temp.q(92) WHEN 5 THEN NULL ELSE pg_temp.q(91) END,
       CASE n WHEN 10 THEN pg_temp.h('2027-01-08 15:00') WHEN 11 THEN pg_temp.h('2027-01-07 23:00') ELSE pg_temp.h('2027-01-11 10:00') END,
       CASE WHEN n = 6 THEN date '2027-01-11' ELSE date '2027-01-18' END, n = 7 FROM generate_series(1, 11) n;
ALTER TABLE public.quotes ENABLE TRIGGER USER;
INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email, uploaded_by, created_at) VALUES (pg_temp.q(8), 'manual_upload', 'compras@empresa.com.br', NULL, pg_temp.h('2027-01-11 12:00'));
INSERT INTO public.orcamento_mudanca (quote_id, texto, canal, registrado_por) VALUES (pg_temp.q(9), 'quero azul', 'email', NULL);

-- a hora: nem antes das 24 h, nem de noite, nem em fim de semana ou feriado
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-09 15:30')) = 0 AND private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-11 07:30')) = 0, 'sabado e antes das 8h nao lembra');
INSERT INTO public.calendario_feriado (data, nome) VALUES ('2027-01-11', 'Feriado de teste');
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-11 09:00')) = 0, 'feriado nao lembra');
DELETE FROM public.calendario_feriado WHERE data = '2027-01-11';
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-11 08:00')) = 1 AND pg_temp.lembrados() = '10', 'o de sexta sai na segunda as 8h: ' || pg_temp.lembrados());
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-12 09:30')) = 0, 'com 23 h e meia ainda nao');
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-12 10:00')) = 1 AND pg_temp.lembrados() = '01,10', 'com 24 h, so o que espera resposta: ' || pg_temp.lembrados());
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-12 10:30')) = 0, 'um por envio');

-- o que o vendedor recebe
SELECT pg_temp.exige((SELECT t.salesperson_id = pg_temp.q(91) AND t.status = 'pending' AND t.priority = 'high' AND t.due_date = '2027-01-12' AND t.title = 'Cobrar o e-mail de aprovação do orçamento L-01'
    AND t.description LIKE 'Empresa: proposta enviada em 11/01 às 10:00%' FROM public.quotes o JOIN public.tasks t ON t.id = o.lembrete_aprovacao_task_id WHERE o.id = pg_temp.q(1)), 'tarefa');
SELECT pg_temp.exige((SELECT count(*) = 2 AND bool_and(user_id = pg_temp.q(91)) FROM public.notifications WHERE type = 'orcamento_sem_aprovacao'), 'aviso');

-- reenviado: a tarefa velha se conclui e conta de novo; decidido: a tarefa se conclui
UPDATE public.quotes SET sent_at = pg_temp.h('2027-01-12 11:00') WHERE id = pg_temp.q(1);
ALTER TABLE public.quotes DISABLE TRIGGER USER;
UPDATE public.quotes SET status = 'rejected' WHERE id = pg_temp.q(10);
ALTER TABLE public.quotes ENABLE TRIGGER USER;
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-12 11:30')) = 0 AND pg_temp.tarefa(1) = 'completed' AND pg_temp.tarefa(10) = 'completed', 'tarefa sem sentido se conclui');
SELECT pg_temp.exige(private.orcamento_lembrar_aprovacao(pg_temp.h('2027-01-13 11:00')) = 1 AND pg_temp.tarefa(1) = 'pending', 'novo envio, novo lembrete');

SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(active AND schedule = '*/30 11-21 * * 1-5') FROM cron.job WHERE jobname = 'lembrete-aprovacao-30min'), 'rotina agendada uma vez');
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'private.orcamento_lembrar_aprovacao(timestamptz)', 'EXECUTE'), 'so o servidor');
SELECT 'lembrete_da_aprovacao: OK' AS result;
ROLLBACK;
