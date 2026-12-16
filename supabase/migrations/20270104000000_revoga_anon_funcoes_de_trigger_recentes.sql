-- Revoga o EXECUTE de anon das funcoes de trigger criadas pelas migrations de
-- 2026-12-30. SECURITY DEFINER sem revoke fica chamavel pela API REST com a
-- chave publica (a funcao roda como dona delas), e o hardening cataloga isso
-- como falha: tres delas nasceram sem a linha de REVOKE que as vizinhas
-- (duplicar_cadencia, cadencias_ativas_para_gifts) ja tinham.
--
-- Trigger function nao e chamada por ninguem via RPC: o proprio postgres
-- executa no disparo do trigger. Fechar para anon e public nao muda nada no
-- fluxo, so impede a chamada direta.

-- O lote seguinte (20270104000100) revoga as mesmas tres funcoes; o DO block
-- deixa a repeticao inofensiva, entao a ordem de aplicacao nao importa.
DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'registrar_versao_cadencia',
    'incrementar_versao_cadencia_por_passo',
    'registrar_historico_excecao'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM public, anon', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated, service_role', fn);
  END LOOP;
END
$$;
