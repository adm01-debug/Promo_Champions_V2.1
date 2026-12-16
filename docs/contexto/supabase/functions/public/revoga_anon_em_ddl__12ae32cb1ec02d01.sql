CREATE OR REPLACE FUNCTION public._revoga_anon_em_ddl()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  r record;
  v_sql text;
BEGIN
  FOR r IN
    SELECT c.schema_name, c.object_identity, c.object_type, c.objid
      FROM pg_event_trigger_ddl_commands() c
     WHERE c.schema_name = 'public'
       AND c.object_type IN ('table', 'view', 'foreign table', 'materialized view', 'sequence', 'function')
  LOOP
    IF r.objid IS NULL THEN
      CONTINUE;
    END IF;

    IF r.object_type = 'sequence' THEN
      v_sql := format('REVOKE ALL ON SEQUENCE %s FROM anon, authenticated', r.object_identity);
    ELSIF r.object_type = 'function' THEN
      -- so funcoes de trigger: RPC comum pode ser publica de proposito e o
      -- autor dela decide o GRANT. Trigger nunca e chamada por REST.
      IF (SELECT p.prorettype FROM pg_proc p WHERE p.oid = r.objid)
           IS DISTINCT FROM 'trigger'::regtype THEN
        CONTINUE;
      END IF;
      v_sql := format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated; ', r.object_identity)
            || format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.object_identity);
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
$function$
