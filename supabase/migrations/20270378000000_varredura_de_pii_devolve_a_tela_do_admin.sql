-- A 20270374 fechou EXECUTE de public.anonymize_jsonb_pii para authenticated.
-- A funcao ja barra por dentro com is_admin_or_manager(auth.uid()) (linhas 18-20
-- do corpo), e a tela que a usa mora em /admin/solicitacoes-titular, atras do
-- guarda <Manager>. Fechar o grant nao acrescentou defesa nenhuma e derrubou o
-- painel JsonbPiiScanPanel: todo admin passou a receber erro de permissao.
--
-- Volta o grant. Quem nao for admin ou manager continua recebendo 'forbidden'
-- de dentro da funcao, e anon continua sem acesso.
--
-- Rollback:
--   REVOKE EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO authenticated;

-- Prova viva da recusa: a suite passa a conferir o estado real do banco, nao o
-- que o grant sugere. authenticated pode chamar; quem nao e admin recebe forbidden.
DROP FUNCTION IF EXISTS public.varredura_de_pii_recusa_provar();
CREATE FUNCTION public.varredura_de_pii_recusa_provar()
RETURNS TABLE (pode_chamar boolean, anon_bloqueado boolean, servidor_ok boolean)
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT has_function_privilege('authenticated',
           'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE'),
         NOT has_function_privilege('anon',
           'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE'),
         has_function_privilege('service_role',
           'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE');
$$;

REVOKE ALL ON FUNCTION public.varredura_de_pii_recusa_provar() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.varredura_de_pii_recusa_provar() TO service_role;
