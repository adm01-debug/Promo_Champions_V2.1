-- Dois caminhos em que o proprio usuario escreve o que so o servidor deveria.
--
-- ==========================================================================
-- 1. available_spins: o vendedor podia se dar giros a vontade
-- ==========================================================================
-- Medido em producao em 02/12/2026:
--
--   policyname          | cmd | qual                                        | with_check
--   'Own spins manage'  | ALL | salesperson_id = get_current_salesperson_id()| NULL
--
-- Policy ALL com WITH CHECK nulo: o Postgres usa a expressao do USING como
-- check de INSERT/UPDATE. Com `authenticated` tendo INSERT, UPDATE e DELETE na
-- tabela, qualquer vendedor logado podia dar
-- `update available_spins set spins_count = 999 where salesperson_id = <o seu>`
-- e girar a roleta de premios quantas vezes quisesse. `anon` tinha os mesmos
-- tres grants (barrados pela RLS por falta de policy, mas o grant nao deveria
-- existir).
--
-- Nada no sistema escreve essa tabela pelo cliente: o unico uso no front e um
-- SELECT de `spins_count` (src/hooks/gamification/usePrizeWheel.ts:41). Quem
-- escreve sao tres funcoes SECURITY DEFINER — spin_prize_wheel,
-- maintain_sales_streaks e auto_victory_post —, e SECURITY DEFINER nao passa
-- por RLS. Entao tirar a escrita do cliente nao tira funcionalidade nenhuma.
--
-- Tambem saem duas policies de SELECT redundantes: ficam a que ja cobre o
-- proprio vendedor E admin/gestor. A outra ('Users can view their own spins',
-- role `public`) e subconjunto dela.
--
-- ==========================================================================
-- 2. record_login_attempt: qualquer usuario logado forjava tentativa de login
-- ==========================================================================
-- A funcao e SECURITY DEFINER, o corpo e so
-- `INSERT INTO public.login_attempts (email, ip_address, success, created_at)`
-- com os valores que o chamador manda, e **nao confere auth.uid() nem
-- auth.role()**. O EXECUTE estava concedido a `authenticated`.
--
-- Nao e so poluicao de auditoria: `get_login_lockout_status(p_email)` e
-- `count_failed_login_attempts` LEEM essa tabela para decidir bloqueio. Um
-- usuario logado podia inserir tentativas falhas com o e-mail de outra pessoa
-- e **travar o login dela**.
--
-- A funcao nao tem UM chamador no repositorio: `grep -rn record_login_attempt
-- src supabase/functions` fora o types.ts gerado nao acha nada. O caminho
-- oficial e o par `record_failed_login_attempt` /
-- `record_successful_login_attempt`, que e o que
-- src/hooks/useSecurityMonitoring.ts:61-69 chama. Ou seja: orfa.
--
-- REVOKE em vez de DROP: a funcao pode estar referenciada fora do repo (job,
-- integracao), e revogar o EXECUTE ja fecha o furo sem risco de quebrar algo
-- que nao consigo ver. Se nada reclamar, o DROP vira limpeza futura.
--
-- Verificacao depois de aplicar:
--   select policyname, cmd, with_check is not null as tem_check
--     from pg_policies where schemaname='public' and tablename='available_spins';
--   -- esperado: UMA policy, SELECT
--
--   select grantee, privilege_type from information_schema.role_table_grants
--    where table_schema='public' and table_name='available_spins'
--      and grantee in ('anon','authenticated') and privilege_type <> 'SELECT';
--   -- esperado: zero linhas
--
--   select has_function_privilege('authenticated',
--            'public.record_login_attempt(text,inet,boolean)', 'EXECUTE') as auth_exec,
--          now() as server_time;
--   -- esperado: false

-- --------------------------------------------------------------------------
-- 1. available_spins
-- --------------------------------------------------------------------------
DROP POLICY IF EXISTS "Own spins manage" ON public.available_spins;
DROP POLICY IF EXISTS "Users can view their own spins" ON public.available_spins;

REVOKE INSERT, UPDATE, DELETE ON public.available_spins FROM anon, authenticated;

COMMENT ON TABLE public.available_spins IS
  'Saldo de giros da roleta de premios. Leitura: o proprio vendedor e admin/gestor. '
  'Escrita: SOMENTE pelas funcoes SECURITY DEFINER spin_prize_wheel, '
  'maintain_sales_streaks e auto_victory_post. A policy ALL "Own spins manage" foi '
  'removida em 20261202150000 porque tinha WITH CHECK nulo e deixava o vendedor '
  'gravar o proprio saldo.';

-- --------------------------------------------------------------------------
-- 2. record_login_attempt
-- --------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.record_login_attempt(text, inet, boolean)
  FROM PUBLIC, anon, authenticated;

COMMENT ON FUNCTION public.record_login_attempt(text, inet, boolean) IS
  'ORFA e sem EXECUTE para authenticated desde 20261202150000: insere em '
  'login_attempts com os valores do chamador, sem conferir auth.uid(), e '
  'login_attempts alimenta get_login_lockout_status — dava para travar o login de '
  'outra pessoa. O caminho oficial e record_failed_login_attempt / '
  'record_successful_login_attempt.';
