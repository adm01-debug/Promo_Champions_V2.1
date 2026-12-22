-- Reaplica o GRANT de get_login_lockout_status(text) para anon/authenticated.
--
-- Contexto: a 20270114000000 entrou no ledger (supabase_migrations) ja com o
-- REVOKE original, e por isso o apply-migration a considera aplicada e nao
-- reexecuta o corpo ja corrigido. Resultado medido em producao: anon recebia
-- 42501 em get_login_lockout_status enquanto record_failed_login_attempt
-- gravava normalmente — o front (useLoginRateLimiter) fazia fail-open e o
-- aviso de conta bloqueada nunca aparecia.
--
-- Idempotente: so (re)concede EXECUTE. A protecao contra enumeracao de e-mails
-- esta dentro da funcao (sem auth.uid(), p_email precisa casar com o JWT;
-- acima de 20 consultas por IP/minuto devolve rate_limit_exceeded).

GRANT EXECUTE ON FUNCTION public.get_login_lockout_status(text) TO anon, authenticated, service_role;

DO $$
BEGIN
  IF NOT has_function_privilege('anon', 'public.get_login_lockout_status(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'grant para anon nao entrou em vigor';
  END IF;
  RAISE NOTICE 'anon_lockout=true';
END $$;
