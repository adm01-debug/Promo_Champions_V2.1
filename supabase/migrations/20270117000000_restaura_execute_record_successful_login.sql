-- Conserta o login: `record_successful_login_attempt` ficou sem EXECUTE.
--
-- 20260831130000_harden_public_access_and_privileged_rpcs.sql revogou a
-- funcao de PUBLIC, anon e authenticated e no fim devolveu o GRANT apenas
-- para `authenticated, service_role` — mas o REVOKE tinha acabado de tirar
-- `authenticated`, e o GRANT da excecao pre-login listou so
-- record_failed_login_attempt. Resultado em producao: nenhum role de
-- aplicacao executa a funcao.
--
-- O efeito nao aparece na tela porque src/hooks/useLoginRateLimiter.ts:91 e
-- src/hooks/useSecurityMonitoring.ts:67 engolem o erro, mas todo login bem
-- sucedido deixa de ser registrado em login_attempts. Isso tambem quebra a
-- contagem de lockout: get_login_lockout_status zera `attempts` a cada
-- sucesso recente e, sem esse registro, o bloqueio por forca bruta fica mais
-- longo do que deveria para quem acertou a senha.
--
-- Quem pode executar: `authenticated` (a funcao exige auth.uid() e o front a
-- chama depois do signIn, quando a sessao existe) e `service_role`.
-- `anon` continua sem EXECUTE: sem sessao a funcao lancaria
-- not_authenticated, e nao ha motivo para expor a superficie.
--
-- Verificacao depois de aplicar:
--   select grantee from information_schema.role_routine_grants
--    where routine_schema='public'
--      and routine_name='record_successful_login_attempt'
--      and privilege_type='EXECUTE';
--   -- esperado: postgres, authenticated, service_role (sem anon/PUBLIC)

GRANT EXECUTE ON FUNCTION public.record_successful_login_attempt(text)
  TO authenticated, service_role;

COMMENT ON FUNCTION public.record_successful_login_attempt(text) IS
  'Registra sucesso exclusivamente para o e-mail do JWT autenticado. '
  'EXECUTE para authenticated restaurado em 20270107000000 (o harden de '
  '20260831130000 revogou e nao devolveu; o front chama apos o signIn).';
