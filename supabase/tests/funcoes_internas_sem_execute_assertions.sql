-- Funcoes internas SECURITY DEFINER nao sao executaveis por anon/authenticated.
-- pre-migration: SELECT CASE WHEN NOT has_function_privilege('authenticated','public.log_rate_limit(text,text,text,boolean)','EXECUTE') THEN 1 ELSE 0 END
DO $t$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.fn_marcar_dados_de_teste_existentes()',
    'public.increment_sales_streak(uuid)',
    'public.log_rate_limit(text,text,text,boolean)'
  ] LOOP
    IF has_function_privilege('anon', f, 'EXECUTE')
       OR has_function_privilege('authenticated', f, 'EXECUTE') THEN
      RAISE EXCEPTION 'funcao_interna_exposta_%', f;
    END IF;
    IF NOT has_function_privilege('service_role', f, 'EXECUTE') THEN
      RAISE EXCEPTION 'funcao_interna_sem_service_role_%', f;
    END IF;
  END LOOP;
END
$t$;
