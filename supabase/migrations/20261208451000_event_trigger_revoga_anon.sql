-- F3911 - Toda tabela/sequence/view nova em public nascia aberta para anon
--
-- Causa: o default ACL do owner supabase_admin para o schema public concede
-- CRUD completo a anon, authenticated e service_role. Como o schema public tem
-- DEFINITION por DEFAULT PRIVILEGES de outros owners, qualquer CREATE TABLE
-- feito fora do caminho habitual ganha INSERT/UPDATE/DELETE para anon antes de
-- existir RLS. Medido em producao: 414 tabelas em public, 389 com INSERT para
-- anon. Nenhum event trigger existente corrigia isso (os 6 que existem cuidam
-- de pg_cron, pg_net, graphql e pgrst).
--
-- Correcao: event trigger AFTER o comando de DDL que revoga imediatamente o
-- acesso de anon/authenticated ao objeto recem-criado. O objeto nasce aberto e
-- e fechado na mesma transacao, antes de qualquer sessao poder usa-lo.
--
-- Nao mexe nas tabelas existentes nem revoga nada do service_role (usado pelas
-- edge functions). Objeto criado com GRANT explicito depois do CREATE continua
-- funcionando: o trigger roda no fim do CREATE, o GRANT vem depois.
--
-- Idempotente.

CREATE OR REPLACE FUNCTION public._revoga_anon_em_ddl()
RETURNS event_trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $fn$
DECLARE
  r record;
  v_sql text;
BEGIN
  FOR r IN
    SELECT c.schema_name, c.object_identity, c.object_type, c.objid
      FROM pg_event_trigger_ddl_commands() c
     WHERE c.schema_name = 'public'
       AND c.object_type IN ('table', 'view', 'foreign table', 'materialized view', 'sequence')
  LOOP
    IF r.objid IS NULL THEN
      CONTINUE;
    END IF;

    IF r.object_type = 'sequence' THEN
      v_sql := format('REVOKE ALL ON SEQUENCE %s FROM anon, authenticated', r.object_identity);
    ELSE
      v_sql := format('REVOKE ALL ON TABLE %s FROM anon', r.object_identity);
      -- authenticated mantem os grants que o RLS autoriza depois; so tiramos
      -- o que default ACL concede e ninguem pediu (DDL/TRUNCATE/MAINTAIN).
      v_sql := v_sql || format('; REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE %s FROM authenticated', r.object_identity);
    END IF;

    BEGIN
      EXECUTE v_sql;
    EXCEPTION WHEN OTHERS THEN
      -- Nunca derruba a DDL do chamador por causa do endurecimento; registra.
      RAISE WARNING '_revoga_anon_em_ddl falhou em %: %', r.object_identity, SQLERRM;
    END;
  END LOOP;
END;
$fn$;

DO $b$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_event_trigger
     WHERE evtname = 'revoga_anon_em_ddl_public'
  ) THEN
    EXECUTE $e$CREATE EVENT TRIGGER revoga_anon_em_ddl_public
      ON ddl_command_end
      WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO',
                   'CREATE VIEW', 'CREATE MATERIALIZED VIEW',
                   'CREATE SEQUENCE', 'CREATE FOREIGN TABLE')
      EXECUTE FUNCTION public._revoga_anon_em_ddl()$e$;
  END IF;
END $b$;

COMMENT ON EVENT TRIGGER revoga_anon_em_ddl_public IS
  'Fecha para anon o objeto recem-criado em public (F3911). O default ACL do owner supabase_admin concede CRUD a anon em toda tabela nova.';

REVOKE ALL ON FUNCTION public._revoga_anon_em_ddl() FROM PUBLIC, anon, authenticated;