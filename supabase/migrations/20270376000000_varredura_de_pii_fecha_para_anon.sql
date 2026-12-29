-- types-drift: pre-migration
-- public.jsonb_pii_reescrever troca dado de pessoa por apelido e ficou aberta para anon quando a 20270371 entrou
-- direto no banco, fora do fluxo. Continua liberada para quem esta logado e para o servidor, que e como sempre foi.
--
-- Rollback: GRANT EXECUTE ON FUNCTION public.jsonb_pii_reescrever(jsonb, text[], text[], text) TO anon;

BEGIN;
SET LOCAL lock_timeout = '10s';

REVOKE ALL ON FUNCTION public.jsonb_pii_reescrever(jsonb, text[], text[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jsonb_pii_reescrever(jsonb, text[], text[], text) TO authenticated, service_role;

COMMIT;
