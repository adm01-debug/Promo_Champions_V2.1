-- Asserções da migration 20270401000000 (o bloqueio de pais so para admin).
--
-- Transacional (BEGIN ... ROLLBACK): nao deixa dado. Feito para Postgres
-- DESCART?VEL (supabase/postgres + supabase/schema.sql).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/pais_bloqueado_so_para_admin_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;

-- Achado 6 da auditoria de 17/11: a RPC nao pode revelar o bloqueio de pais a
-- quem nao ve geo_blocked_regions.
SELECT pg_temp.exige(
  NOT has_function_privilege('anon', 'public.is_country_blocked(text)', 'EXECUTE'),
  'anonimo nao executa'
);

SELECT pg_temp.exige(
  has_function_privilege('authenticated', 'public.is_country_blocked(text)', 'EXECUTE'),
  'a tela de admin continua funcionando'
);

-- O corpo checa o papel: sem chamador admin/gestor responde false em vez de
-- vazar a tabela.
SELECT pg_temp.exige(
  strpos(pg_get_functiondef('public.is_country_blocked(text)'::regprocedure), 'is_admin_or_manager') > 0,
  'a funcao checa o papel do chamador'
);

SELECT 'pais_bloqueado_so_para_admin: OK' AS result;
ROLLBACK;
