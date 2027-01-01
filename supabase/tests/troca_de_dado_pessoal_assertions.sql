-- pre-migration: SELECT (NOT has_function_privilege('authenticated', 'public.anonymize_data_subject(text, uuid, text, text, uuid)', 'EXECUTE'))::int
-- Asserções da migration 20270374000000 (a troca de dado pessoal por apelido só roda pelo servidor).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL.
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/troca_de_dado_pessoal_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.tenta(p_qual text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  IF p_qual = 'titular' THEN
    PERFORM public.anonymize_data_subject(p_subject_email := 'titular@teste.invalid', p_request_id := 'a3740000-0000-4000-8000-0000000000f1');
  ELSE
    PERFORM public.anonymize_jsonb_pii(p_subject_email := 'titular@teste.invalid', p_dry_run := p_qual = 'previa');
  END IF;
  RETURN 'rodou';
EXCEPTION WHEN insufficient_privilege THEN RETURN 'sem permissao';
END $$;
GRANT EXECUTE ON FUNCTION pg_temp.tenta(text) TO anon, authenticated, service_role;

INSERT INTO auth.users (id, email) VALUES ('a3740000-0000-4000-8000-000000000001', 'admin374@teste.invalid');
INSERT INTO public.user_roles (user_id, role) VALUES ('a3740000-0000-4000-8000-000000000001', 'admin') ON CONFLICT DO NOTHING;
INSERT INTO public.data_subject_requests (id, subject_email, request_type) VALUES ('a3740000-0000-4000-8000-0000000000f1', 'titular@teste.invalid', 'erasure');
INSERT INTO public.clients (id, name, email) VALUES ('a3740000-0000-4000-8000-0000000000c1', 'Titular', 'titular@teste.invalid');
CREATE TEMP TABLE alvo AS SELECT gen_random_uuid() AS id;
INSERT INTO public.audit_logs (id, action, entity_type, new_data) SELECT id, 'teste', 'teste374', '{"email": "titular@teste.invalid"}'::jsonb FROM alvo;
CREATE FUNCTION pg_temp.intacto() RETURNS boolean LANGUAGE sql AS $$
  SELECT (SELECT new_data->>'email' = 'titular@teste.invalid' FROM public.audit_logs JOIN alvo USING (id))
     AND (SELECT name = 'Titular' AND email = 'titular@teste.invalid' FROM public.clients WHERE id = 'a3740000-0000-4000-8000-0000000000c1')
     AND (SELECT status::text = 'pending' FROM public.data_subject_requests WHERE id = 'a3740000-0000-4000-8000-0000000000f1') $$;

CREATE TEMP TABLE r (quem text, titular text, previa text, valendo text); GRANT ALL ON r TO anon, authenticated, service_role;
SELECT set_config('request.jwt.claims', '{"sub":"a3740000-0000-4000-8000-000000000001","role":"authenticated"}', true), set_config('request.jwt.claim.sub', 'a3740000-0000-4000-8000-000000000001', true), set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated; INSERT INTO r SELECT 'administrador', pg_temp.tenta('titular'), pg_temp.tenta('previa'), pg_temp.tenta('valendo');
SET LOCAL ROLE anon; INSERT INTO r SELECT 'visitante', pg_temp.tenta('titular'), pg_temp.tenta('previa'), pg_temp.tenta('valendo');
RESET ROLE;
SELECT pg_temp.exige((SELECT count(*) = 2 AND bool_and(titular = 'sem permissao' AND previa = 'sem permissao' AND valendo = 'sem permissao') FROM r), 'logado e visitante nao executam nenhuma');
SELECT pg_temp.exige(pg_temp.intacto(), 'o dado continua igual e o pedido continua em aberto');

-- o administrador continua vendo e registrando pedido do titular
SET LOCAL ROLE authenticated;
INSERT INTO public.data_subject_requests (subject_email, request_type) VALUES ('outro374@teste.invalid', 'erasure');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.data_subject_requests WHERE subject_email = 'outro374@teste.invalid'), 'pedido novo continua sendo registrado');
RESET ROLE;

-- servidor: a previa da varredura continua e nao muda nada
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
SET LOCAL ROLE service_role; INSERT INTO r SELECT 'servidor', NULL, pg_temp.tenta('previa'), NULL; RESET ROLE;
SELECT pg_temp.exige((SELECT previa = 'rodou' FROM r WHERE quem = 'servidor'), 'servidor roda a previa');
SELECT pg_temp.exige(pg_temp.intacto(), 'previa nao muda o dado');
SELECT 'troca_de_dado_pessoal: OK' AS result;
ROLLBACK;
