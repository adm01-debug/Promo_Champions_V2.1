-- Regra do dono (14/12/2026, reafirmada em 29/12/2026): guardar tudo, para
-- sempre. Ninguem troca, apaga ou anonimiza dado de pessoa, nem administrador.
--
-- A 20270374 fechou anonymize_jsonb_pii para authenticated e a
-- anonymize_data_subject ficou aberta. Esta fecha as duas. As telas que as
-- chamavam passam a dizer que a execucao esta desligada e que o pedido do
-- titular continua registrado, em aberto, com data e responsavel - nada e
-- perdido, so nao e executado aqui.
--
-- Projeto de volta (caminho de emergencia, so com ordem escrita do dono):
--   GRANT EXECUTE ON FUNCTION public.anonymize_data_subject(text, uuid, text, text, uuid) TO authenticated;
--   GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO authenticated;
-- A volta nao e feita por migration nova automatica: exige ordem do dono.

REVOKE ALL ON FUNCTION public.anonymize_data_subject(text, uuid, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_data_subject(text, uuid, text, text, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO service_role;

-- Prova de leitura: quem pode executar cada uma, sem depender de interpretar grant.
CREATE OR REPLACE FUNCTION public.quem_troca_dado_de_pessoa()
RETURNS TABLE (funcao text, anon boolean, authenticated boolean, service_role boolean)
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT 'anonymize_data_subject'::text,
         has_function_privilege('anon', 'public.anonymize_data_subject(text, uuid, text, text, uuid)', 'EXECUTE'),
         has_function_privilege('authenticated', 'public.anonymize_data_subject(text, uuid, text, text, uuid)', 'EXECUTE'),
         has_function_privilege('service_role', 'public.anonymize_data_subject(text, uuid, text, text, uuid)', 'EXECUTE')
  UNION ALL
  SELECT 'anonymize_jsonb_pii'::text,
         has_function_privilege('anon', 'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE'),
         has_function_privilege('authenticated', 'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE'),
         has_function_privilege('service_role', 'public.anonymize_jsonb_pii(text, uuid, text, text, boolean)', 'EXECUTE');
$$;

COMMENT ON FUNCTION public.quem_troca_dado_de_pessoa() IS
  'Leitura: mostra quem tem EXECUTE nas funcoes que trocam dado de pessoa. Deve dar anon=false e authenticated=false nas duas.';

REVOKE ALL ON FUNCTION public.quem_troca_dado_de_pessoa() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quem_troca_dado_de_pessoa() TO service_role;
