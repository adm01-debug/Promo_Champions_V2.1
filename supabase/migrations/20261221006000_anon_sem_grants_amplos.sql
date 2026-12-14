-- F0434/F0476: o default ACL de supabase_admin concede ALL a anon em toda tabela
-- nova de public. O event trigger revoga_anon_em_ddl_public cobre objetos criados
-- desde 20261208451000, mas nao pega GRANT emitido em migration nem o passivo
-- anterior. Este saneamento deixa anon apenas com o que o produto realmente usa:
-- inserir log de erro do front e ler a lista publica de vendedores.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT DISTINCT c.oid::regclass AS rel
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
       AND has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
  LOOP
    EXECUTE format('REVOKE ALL ON TABLE %s FROM anon', r.rel);
  END LOOP;
END $$;

GRANT INSERT ON public.error_logs TO anon;
GRANT SELECT ON public.salespeople_public TO anon;

-- Alinha o passivo com o que o event trigger ja faz para objetos novos.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT DISTINCT c.oid::regclass AS rel
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
       AND has_table_privilege('authenticated', c.oid, 'TRUNCATE,REFERENCES,TRIGGER')
  LOOP
    EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE %s FROM authenticated', r.rel);
  END LOOP;
END $$;