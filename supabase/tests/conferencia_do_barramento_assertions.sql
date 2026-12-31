-- pre-migration: SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version = '20270388000000'
--
-- Guarda da conferencia do barramento: a passagem 0.23.0 -> 0.23.1 perdeu o
-- `to_regprocedure` da conferencia de permissoes (ver o cabecalho da migration
-- 20270388). Esta suite prova que, neste banco, a conferencia nao voltou a
-- passar texto direto para `has_function_privilege`.

do $t$
declare
  v_corpo text;
  v_chave text;
begin
  if to_regprocedure('public.evento_inbox_processar(uuid,text)') is null then
    raise notice 'conferencia_do_barramento: sem a funcao neste banco; nada a provar';
    return;
  end if;

  v_corpo := (select pg_get_functiondef(p.oid)
                from pg_proc p join pg_namespace n on n.oid = p.pronamespace
               where p.proname = 'evento_inbox_processar' and n.nspname = 'public'
               order by p.oid desc limit 1);

  v_chave := 'has_function_privilege(' || quote_literal('authenticated') || ', v, '
          || quote_literal('execute') || ')';
  if strpos(v_corpo, v_chave) > 0 then
    raise exception 'conferencia do barramento passou texto direto para has_function_privilege';
  end if;

  if strpos(v_corpo, 'to_regprocedure(v)') = 0 then
    raise notice 'conferencia_do_barramento: evento_inbox_processar nao usa a lista de funcoes; nada a provar';
  end if;

  raise notice 'conferencia_do_barramento: ok';
end;
$t$;