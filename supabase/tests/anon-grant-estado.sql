-- Sonda read-only das etapas 025/027/028 e 191-198: quanto de escrita o papel
-- `anon` (nao autenticado) ainda alcanca em public/private e quais migrations
-- o banco ja registrou. Roda no DB Probe com `psql -At -f`; nao altera nada.
--
-- Os rotulos "-- == nome" marcam o bloco no log. NAO usar "== nome" puro: e o
-- separador do Supabase CLI e o psql trata como SQL (foi a falha do run
-- 48921083133, "syntax error at or near ==").
-- == anon_privileges
select table_schema||chr(46)||table_name, string_agg(privilege_type, chr(44) order by privilege_type)
from information_schema.role_table_grants
where grantee = 'anon' and table_schema in ('public','private')
  and privilege_type in ('INSERT','UPDATE','DELETE','TRUNCATE')
group by 1 order by 1;
-- == anon_privileges_total
select count(distinct table_schema||chr(46)||table_name) from information_schema.role_table_grants
where grantee = 'anon' and table_schema in ('public','private') and privilege_type in ('INSERT','UPDATE','DELETE','TRUNCATE');
-- == migrations_ultimas
select version from supabase_migrations.schema_migrations order by version desc limit 8;
