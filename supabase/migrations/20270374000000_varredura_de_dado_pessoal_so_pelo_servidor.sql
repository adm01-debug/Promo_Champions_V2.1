-- types-drift: pre-migration
-- Quem esta logado deixa de poder rodar a varredura que troca dado pessoal por apelido.
--
-- Causa: public.anonymize_jsonb_pii altera, sem volta, o dado do titular em todas as tabelas com campo livre. Bastava
-- ser administrador ou gerente e pedir a execucao de verdade. Regra do dono (14/12/2026): guardar tudo, para sempre;
-- nenhum sistema apaga nem anonimiza.
--
-- 1. So o servidor (service_role) executa. Nenhuma tela executa.
-- 2. A funcao continua existindo, igual. Nenhum dado muda.
--
-- A previa da tela "Varredura de PII em campos livres" passa a responder "sem permissao", porque usa a mesma funcao.
--
-- Rollback: GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO authenticated;

BEGIN;
SET LOCAL lock_timeout = '10s';

REVOKE ALL ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO service_role;

COMMIT;
