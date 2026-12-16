-- Fecha a enumeracao gratuita do lockout de login.
--
-- get_login_lockout_status(p_email) e SECURITY DEFINER (contorna a RLS de
-- login_attempts) e estava com EXECUTE para anon sem NENHUM limitador: o
-- visitante mandava o e-mail que quisesse e recebia de volta
-- `attempts`, `last_failed_at` e `lockout_until`. Ou seja, dava para
-- descobrir, em tempo real e sem login, quem esta com o acesso travado e
-- quando o bloqueio cai — exatamente a informacao que o atacante precisa
-- para escolher a janela do proximo ataque.
--
-- O par record_failed_login_attempt (que grava) NAO entra aqui: ele ja
-- aplica rate limit de 10/min por e-mail e por IP e e chamado pelo tela de
-- login antes de existir sessao, logo precisa continuar valendo para anon.
--
-- A leitura continua pelo mesmo caminho legitimo: o front consome o status
-- via src/hooks/useLoginRateLimiter.ts e src/hooks/auth/useAuthForm.ts, que
-- chamam esta RPC antes do signIn. Manter EXECUTE para authenticated cobre
-- esse fluxo; visitante nao precisa da consulta para nada.
--
-- Verificacao depois de aplicar:
--   select grantee from information_schema.role_routine_grants
--    where routine_schema='public'
--      and routine_name='get_login_lockout_status'
--      and privilege_type='EXECUTE';
--   -- esperado: sem 'anon'/'PUBLIC'

REVOKE ALL ON FUNCTION public.get_login_lockout_status(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_login_lockout_status(text) TO authenticated, service_role;