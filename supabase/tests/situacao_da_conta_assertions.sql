-- pre-migration: SELECT (to_regprocedure('public.conta_conferir()') IS NOT NULL)::int
-- Asserções da migration 20270357000000 (situação da conta conferida a cada acesso).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/situacao_da_conta_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a9570000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(pg_temp.u(n)::text, ''), true), set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'anon' ELSE 'authenticated' END, true) $$;
-- o que a API faria: passa ou recebe 403
CREATE FUNCTION pg_temp.acesso() RETURNS text LANGUAGE plpgsql AS $$
BEGIN PERFORM public.conta_conferir(); RETURN 'passa';
EXCEPTION WHEN SQLSTATE 'PT403' THEN RETURN split_part(SQLERRM, ' ', 1); END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO anon, authenticated;

-- 1 vendedor ativo; 2 desativado; 3 administrador com cadastro de vendedor desativado; 4 sem cadastro de vendedor; 5 desativado e sem papel; 6 nem vendedor, nem papel
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'conta' || n || '@teste.local' FROM generate_series(1, 6) n;
DELETE FROM public.user_roles WHERE user_id IN (SELECT pg_temp.u(n) FROM generate_series(1, 5) n);
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'salesperson'), (pg_temp.u(2), 'salesperson'), (pg_temp.u(3), 'salesperson'), (pg_temp.u(3), 'admin'), (pg_temp.u(4), 'manager');
DELETE FROM public.salespeople WHERE auth_user_id IN (SELECT pg_temp.u(n) FROM generate_series(1, 5) n);
INSERT INTO public.salespeople (name, email, auth_user_id, is_active) SELECT 'Conta ' || n, 'conta' || n || '@teste.local', pg_temp.u(n), n = 1 FROM unnest(ARRAY[1, 2, 3, 5]) n;
-- como em producao, onde o banco de ensaio pode nao ter o servico de arquivos
GRANT SELECT, INSERT ON storage.objects TO authenticated;
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
INSERT INTO storage.objects (bucket_id, name) VALUES ('avatars', pg_temp.u(1) || '/a.png'), ('avatars', pg_temp.u(2) || '/a.png');

CREATE TEMP TABLE resultado (n int, acesso text, arquivos int);
GRANT ALL ON resultado TO anon, authenticated;
SET LOCAL ROLE authenticated;
SELECT pg_temp.entra(1); INSERT INTO resultado SELECT 1, pg_temp.acesso(), count(*) FROM storage.objects WHERE name LIKE 'a957%';
SELECT pg_temp.entra(2); INSERT INTO resultado SELECT 2, pg_temp.acesso(), count(*) FROM storage.objects WHERE name LIKE 'a957%';
SELECT pg_temp.entra(3); INSERT INTO resultado SELECT 3, pg_temp.acesso(), 0;
SELECT pg_temp.entra(4); INSERT INTO resultado SELECT 4, pg_temp.acesso(), 0;
SELECT pg_temp.entra(5); INSERT INTO resultado SELECT 5, pg_temp.acesso(), 0;
SELECT pg_temp.entra(6); INSERT INTO resultado SELECT 6, pg_temp.acesso(), 0;
SET LOCAL ROLE anon;
SELECT pg_temp.entra(NULL); INSERT INTO resultado SELECT 0, pg_temp.acesso(), 0;
RESET ROLE;
SELECT pg_temp.exige((SELECT string_agg(n || '=' || acesso, ' ' ORDER BY n) FROM resultado) = '0=passa 1=passa 2=[CONTA_DESATIVADA] 3=passa 4=passa 5=[CONTA_DESATIVADA] 6=passa', (SELECT string_agg(n || '=' || acesso, ' ' ORDER BY n) FROM resultado));
SELECT pg_temp.exige((SELECT string_agg(arquivos::text, ',' ORDER BY n) FROM resultado WHERE n IN (1, 2)) = '1,0', 'arquivo proprio so com a conta ativa');

-- arquivo novo tambem nao entra; reativada, a conta volta na hora
SET LOCAL ROLE authenticated;
SELECT pg_temp.entra(2);
DO $$ BEGIN
  INSERT INTO storage.objects (bucket_id, name) VALUES ('avatars', 'a9570000-0000-4000-8000-000000000002/b.png'); RAISE EXCEPTION 'falhou: guardou arquivo';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
RESET ROLE;
UPDATE public.salespeople SET is_active = true WHERE auth_user_id = pg_temp.u(2);
SELECT pg_temp.exige(pg_temp.acesso() = 'passa' AND public.conta_ativa(), 'reativada volta');

SELECT pg_temp.exige((SELECT 'pgrst.db_pre_request=public.conta_conferir' = ANY (rolconfig) FROM pg_roles WHERE rolname = 'authenticator'), 'a API chama a conferencia');
SELECT pg_temp.exige(has_function_privilege('anon', 'public.conta_conferir()', 'EXECUTE') AND NOT has_function_privilege('authenticated', 'private.conta_desativada(uuid)', 'EXECUTE'), 'permissoes');
SELECT 'situacao_da_conta: OK' AS result;
ROLLBACK;
