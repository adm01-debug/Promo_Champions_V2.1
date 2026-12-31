-- pre-migration: SELECT (NOT has_function_privilege('authenticated', 'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE'))::int
-- Asserções da migration 20270374000000 (a varredura de dado pessoal só roda pelo servidor).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL.
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/varredura_so_pelo_servidor_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.tenta(p_dry boolean) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  PERFORM public.anonymize_jsonb_pii(p_subject_email := 'titular@teste.invalid', p_dry_run := p_dry);
  RETURN 'rodou';
EXCEPTION WHEN insufficient_privilege THEN RETURN 'sem permissao';
END $$;
GRANT EXECUTE ON FUNCTION pg_temp.tenta(boolean) TO anon, authenticated, service_role;

INSERT INTO auth.users (id, email) VALUES ('a3740000-0000-4000-8000-000000000001', 'admin374@teste.invalid');
INSERT INTO public.user_roles (user_id, role) VALUES ('a3740000-0000-4000-8000-000000000001', 'admin') ON CONFLICT DO NOTHING;
CREATE TEMP TABLE alvo AS SELECT gen_random_uuid() AS id;
INSERT INTO public.audit_logs (id, action, entity_type, new_data) SELECT id, 'teste', 'teste374', '{"email": "titular@teste.invalid"}'::jsonb FROM alvo;

CREATE TEMP TABLE r (quem text, previa text, valendo text); GRANT ALL ON r TO anon, authenticated, service_role;
-- administrador logado: nem a previa, nem valendo
SELECT set_config('request.jwt.claims', '{"sub":"a3740000-0000-4000-8000-000000000001","role":"authenticated"}', true), set_config('request.jwt.claim.sub', 'a3740000-0000-4000-8000-000000000001', true), set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated; INSERT INTO r SELECT 'administrador', pg_temp.tenta(true), pg_temp.tenta(false);
SET LOCAL ROLE anon; INSERT INTO r SELECT 'visitante', pg_temp.tenta(true), pg_temp.tenta(false);
RESET ROLE;
SELECT pg_temp.exige((SELECT count(*) = 2 AND bool_and(previa = 'sem permissao' AND valendo = 'sem permissao') FROM r), 'logado e visitante nao executam');
SELECT pg_temp.exige((SELECT new_data->>'email' = 'titular@teste.invalid' FROM public.audit_logs JOIN alvo USING (id)), 'o dado continua igual');

-- servidor: a previa continua e nao muda nada
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
SET LOCAL ROLE service_role; INSERT INTO r SELECT 'servidor', pg_temp.tenta(true), NULL; RESET ROLE;
SELECT pg_temp.exige((SELECT previa = 'rodou' FROM r WHERE quem = 'servidor'), 'servidor roda a previa');
SELECT pg_temp.exige((SELECT new_data->>'email' = 'titular@teste.invalid' FROM public.audit_logs JOIN alvo USING (id)), 'previa nao muda o dado');
SELECT 'varredura_so_pelo_servidor: OK' AS result;
ROLLBACK;
