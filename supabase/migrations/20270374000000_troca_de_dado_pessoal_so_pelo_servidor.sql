-- types-drift: pre-migration
-- Quem esta logado deixa de poder executar as duas funcoes que trocam dado pessoal por apelido.
--
-- Causa: public.anonymize_data_subject (tela "Solicitacoes do titular") e public.anonymize_jsonb_pii (quadro da
-- varredura) alteram, sem volta, o dado da pessoa em dezenas de tabelas. Bastava ser administrador ou gerente.
-- Regra do dono (14/12/2026): guardar tudo, para sempre; nenhum sistema apaga nem anonimiza.
--
-- 1. So o servidor (service_role) executa. Nenhuma tela executa.
-- 2. As funcoes continuam existindo, iguais. Nenhum dado muda.
-- 3. O pedido do titular continua sendo registrado e continua em aberto. Nada o conclui sozinho.
--
-- Rollback: provas-champions/volta-374.sql, que devolve a permissao das duas a quem esta logado.

BEGIN;
SET LOCAL lock_timeout = '10s';

REVOKE ALL ON FUNCTION public.anonymize_data_subject(text, uuid, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_data_subject(text, uuid, text, text, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO service_role;

COMMIT;
