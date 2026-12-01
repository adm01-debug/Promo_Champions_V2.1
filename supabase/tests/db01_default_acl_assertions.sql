-- Pos-condicoes do lote DB-01: TRUNCATE de anon/authenticated no schema public.
--
-- POR QUE TRUNCATE IMPORTA
-- TRUNCATE nao passa por RLS. Uma tabela de public que conceda TRUNCATE a anon
-- ou authenticated pode ser esvaziada por qualquer cliente com a publishable
-- key, por mais completa que seja a politica de RLS.
--
-- DUAS COISAS DIFERENTES, COM EXIGIBILIDADE DIFERENTE
--
-- 1. GRANT EFETIVO nas tabelas que existem (secao 1) — esta e a exposicao real
--    e e corrigivel com a credencial do repo (`postgres` e dono das tabelas de
--    public). Qualquer linha aqui ABORTA a suite.
--
-- 2. DEFAULT ACL de supabase_admin (secao 2) — afeta apenas tabela FUTURA
--    criada por supabase_admin, tipicamente pelo dashboard do Supabase.
--    Revogar exige ser supabase_admin ou superuser, e o usuario do
--    SUPABASE_DB_URL e `postgres`, que no Supabase gerenciado nao e nenhum dos
--    dois (medido em 2026-11-16: `select current_user, rolsuper` -> postgres,
--    false; `pg_auth_members` -> 0 linhas). Esta registrado em
--    supabase/migrations/20261116223000_revoke_supabase_admin_default_truncate.sql,
--    que por isso nao roda — e o ledger diz o contrario, porque a versao foi
--    inserida a mao na linha 620 de
--    20261117090000_marca_594_migrations_como_aplicadas.sql.
--
--    Por isso a secao 2 AVISA e nao aborta: um gate que ninguem consegue deixar
--    verde com as credenciais existentes vira alarme falso cronico, e alarme
--    falso ensina a ignorar alarme. A protecao real e a secao 1, que pega
--    exatamente o evento que o default ACL causaria: tabela nova nascer com
--    TRUNCATE para anon/authenticated.
--
-- Somente leitura: nenhum INSERT/UPDATE/DDL.

\echo '## 1. GATE — tabelas de public que concedem TRUNCATE a anon/authenticated'
DO $$
DECLARE
  v_tabelas text;
BEGIN
  SELECT string_agg(format('%s -> %s', table_name, grantee), ', ' ORDER BY table_name)
    INTO v_tabelas
  FROM information_schema.role_table_grants
  WHERE table_schema = 'public'
    AND privilege_type = 'TRUNCATE'
    AND grantee IN ('anon', 'authenticated');

  IF v_tabelas IS NOT NULL THEN
    RAISE EXCEPTION
      'db01_truncate_concedido_a_anon_authenticated: %', v_tabelas
      USING HINT = 'REVOKE TRUNCATE ON <tabela> FROM anon, authenticated; em migration propria. TRUNCATE nao passa por RLS.';
  END IF;

  RAISE NOTICE 'OK: nenhuma tabela de public concede TRUNCATE a anon/authenticated';
END;
$$;

\echo '## 2. AVISO — default ACL de supabase_admin (tabelas futuras)'
DO $$
DECLARE
  v_papeis text;
  v_admin oid := to_regrole('supabase_admin');
BEGIN
  -- to_regrole devolve NULL em vez de erro quando o papel nao existe: a suite
  -- precisa rodar tambem fora do Supabase gerenciado.
  IF v_admin IS NULL THEN
    RAISE NOTICE 'papel supabase_admin nao existe neste banco — secao 2 nao se aplica';
    RETURN;
  END IF;

  SELECT string_agg(DISTINCT grantee.rolname, ', ')
    INTO v_papeis
  FROM pg_default_acl AS d
  CROSS JOIN LATERAL aclexplode(d.defaclacl) AS a
  JOIN pg_roles AS grantee ON grantee.oid = a.grantee
  WHERE d.defaclrole = v_admin
    AND d.defaclnamespace = 'public'::regnamespace
    AND grantee.rolname IN ('anon', 'authenticated')
    AND a.privilege_type = 'TRUNCATE';

  IF v_papeis IS NULL THEN
    RAISE NOTICE 'OK: default ACL de supabase_admin em public nao concede TRUNCATE';
  ELSE
    RAISE WARNING
      'db01_default_acl_truncate_ainda_presente para: % — tabela criada por supabase_admin (dashboard) nasce com TRUNCATE para esses papeis. Revogar exige supabase_admin/superuser; o usuario do SUPABASE_DB_URL e postgres. Mitigacao: REVOKE TRUNCATE na migration de cada tabela nova (a secao 1 desta suite pega se escapar).',
      v_papeis;
  END IF;
END;
$$;
