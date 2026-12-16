-- Revoga o EXECUTE de anon das funcoes de trigger criadas pelas migrations de
-- 2026-12-30. SECURITY DEFINER sem revoke fica chamavel pela API REST com a
-- chave publica (a funcao roda como dona delas), e o hardening cataloga isso
-- como falha: tres delas nasceram sem a linha de REVOKE que as vizinhas
-- (duplicar_cadencia, cadencias_ativas_para_gifts) ja tinham.
--
-- Trigger function nao e chamada por ninguem via RPC: o proprio postgres
-- executa no disparo do trigger. Fechar para anon e public nao muda nada no
-- fluxo, so impede a chamada direta.

REVOKE ALL ON FUNCTION public.registrar_versao_cadencia() FROM public, anon;
REVOKE ALL ON FUNCTION public.incrementar_versao_cadencia_por_passo() FROM public, anon;
REVOKE ALL ON FUNCTION public.registrar_historico_excecao() FROM public, anon;

-- Ainda pode haver consumidor interno chamando como authenticated (postgrest
-- resolve o papel da sessao): mantem o acesso explicito para nao quebrar nada.
GRANT EXECUTE ON FUNCTION public.registrar_versao_cadencia() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.incrementar_versao_cadencia_por_passo() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.registrar_historico_excecao() TO authenticated, service_role;