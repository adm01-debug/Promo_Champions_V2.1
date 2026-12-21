-- Conserta a guarda de JWT que deixou get_login_lockout_status inacessivel
-- ao visitante -- justamente o chamador que o 20270118000000 quis destravar.
--
-- O que esta em producao hoje (20270114000000, linhas 38-46):
--
--   IF v_uid IS NULL THEN
--     v_jwt_email := ... claims ->> 'email' ...;
--     IF v_jwt_email = '' OR v_jwt_email <> v_email THEN
--       RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
--     END IF;
--   END IF;
--
-- O ramo so roda quando auth.uid() E NULO, ou seja, sem sessao. Sem sessao o
-- unico JWT em jogo e o da chave publicavel (role anon), que nao carrega claim
-- "email". Logo v_jwt_email e SEMPRE '' nesse ramo e a primeira condicao
-- derruba toda chamada anonima com 42501.
--
-- Consequencias medidas:
--   * src/hooks/useLoginRateLimiter.ts:44 chama a RPC a cada digitacao do
--     e-mail, antes de existir sessao. Recebendo 42501 o hook cai no ramo
--     fail-open (canAttempt = true, lockoutStatus zerado), entao o aviso de
--     "conta bloqueada" NAO aparece na tela de login -- exatamente o sintoma
--     que o 20270118000000 tentou corrigir devolvendo o GRANT para anon.
--   * O GRANT do 20270118000000 virou letra morta: a funcao e executavel por
--     anon e sempre levanta excecao para anon.
--   * supabase/tests/canonical_post_migration_assertions.sql exige o EXECUTE
--     de anon justamente porque "a RPC e chamada antes de existir sessao".
--     A assertiva passa (o GRANT existe) enquanto o comportamento nao funciona.
--
-- Reproducao em Postgres 16 local, com a funcao da main aplicada tal e qual:
--   auth.uid() NULL + request.jwt.claims '{"role":"anon"}'
--     -> ERROR: not_authenticated (42501), linha 24 do corpo
--   auth.uid() nao nulo, mesmo e-mail
--     -> 5 tentativas, lockout preenchido (o caminho autenticado sempre funcionou)
--
-- Correcao (diff minimo, so a condicao da guarda):
--   IF v_jwt_email <> '' AND v_jwt_email <> v_email THEN ... END IF;
--
-- Ou seja: portador de JWT com claim "email" continua preso ao proprio e-mail
-- (nao bisbilhota outro); quem nao tem claim nenhum -- o visitante real da tela
-- de login -- passa. A enumeracao de contas que a guarda queria fechar nao e
-- fechada por ela de qualquer forma: quem nao tem sessao continua barrado pelo
-- limitador de 20 consultas/minuto/IP a e-mails diferentes (ja no corpo, mais
-- abaixo), e a resposta para conta inexistente e identica a de conta limpa
-- (0 tentativas), entao a RPC nao distingue existencia.
--
-- Nada mais do corpo muda. Os GRANTs do 20270118000000 seguem valendo.

CREATE OR REPLACE FUNCTION public.get_login_lockout_status(p_email text)
 RETURNS TABLE(attempts integer, last_failed_at timestamp with time zone, lockout_until timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_email text := lower(trim(COALESCE(p_email, '')));
  v_jwt_email text;
  v_uid uuid := auth.uid();
  v_headers jsonb := COALESCE(
    NULLIF(current_setting('request.headers', true), '')::jsonb,
    '{}'::jsonb
  );
  v_ip text;
  v_last_success timestamptz;
  v_attempts integer := 0;
  v_last_failed timestamptz;
  v_recent integer := 0;
  v_recent_failed timestamptz;
  v_lockout_seconds integer;
BEGIN
  IF v_uid IS NULL THEN
    v_jwt_email := lower(trim(COALESCE(
      current_setting('request.jwt.claims', true)::jsonb ->> 'email',
      ''
    )));
    -- Sem claim "email" (JWT da chave publicavel) a chamada segue: e o
    -- visitante da tela de login. Com claim, so pode consultar o proprio.
    IF v_jwt_email <> '' AND v_jwt_email <> v_email THEN
      RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF length(v_email) < 3
     OR length(v_email) > 320
     OR v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN
    RAISE EXCEPTION 'email_invalid' USING ERRCODE = '22023';
  END IF;

  v_ip := left(trim(split_part(COALESCE(
    v_headers ->> 'cf-connecting-ip',
    v_headers ->> 'x-forwarded-for',
    v_headers ->> 'x-real-ip',
    ''
  ), ',', 1)), 64);
  IF v_ip = '' THEN
    v_ip := NULL;
  ELSE
    BEGIN
      v_ip := host(v_ip::inet);
    EXCEPTION WHEN invalid_text_representation THEN
      v_ip := NULL;
    END;
  END IF;

  IF v_uid IS NULL THEN
    IF (
      SELECT count(*)
        FROM public.login_attempts AS la
       WHERE la.ip_address IS NOT DISTINCT FROM v_ip
         AND la.created_at >= now() - interval '1 minute'
         AND lower(la.email) <> v_email
    ) >= 20 THEN
      RAISE EXCEPTION 'rate_limit_exceeded' USING ERRCODE = '54000';
    END IF;
  END IF;

  SELECT max(la.created_at)
    INTO v_last_success
    FROM public.login_attempts AS la
   WHERE lower(la.email) = v_email
     AND la.success IS TRUE
     AND la.created_at >= now() - interval '24 hours';

  SELECT count(*)::integer, max(la.created_at)
    INTO v_attempts, v_last_failed
    FROM public.login_attempts AS la
   WHERE lower(la.email) = v_email
     AND la.success IS FALSE
     AND la.created_at >= now() - interval '24 hours'
     AND (v_last_success IS NULL OR la.created_at > v_last_success);

  -- Espelha o limitador de escrita. Assim, um ataque distribuido ao mesmo
  -- e-mail (ou muitas contas pela mesma origem) nao transforma a excecao de
  -- rate limit em fail-open no cliente: a consulta subsequente retorna lockout.
  SELECT count(*)::integer, max(la.created_at)
    INTO v_recent, v_recent_failed
    FROM public.login_attempts AS la
   WHERE la.success IS FALSE
     AND la.created_at >= now() - interval '1 minute'
     AND (
       lower(la.email) = v_email
       OR (v_ip IS NOT NULL AND la.ip_address = v_ip)
     );

  IF v_recent >= 10 THEN
    v_attempts := GREATEST(v_attempts, v_recent);
    v_last_failed := GREATEST(v_last_failed, v_recent_failed);
  END IF;

  IF v_attempts >= 5 AND v_last_failed IS NOT NULL THEN
    v_lockout_seconds := LEAST(
      3600,
      30 * power(2::numeric, LEAST(10, floor(v_attempts / 5.0)::integer - 1))::integer
    );
  END IF;

  RETURN QUERY
  SELECT v_attempts,
         v_last_failed,
         CASE
           WHEN v_lockout_seconds IS NULL THEN NULL::timestamptz
           ELSE v_last_failed + make_interval(secs => v_lockout_seconds)
         END;
END;
$function$;

COMMENT ON FUNCTION public.get_login_lockout_status(text) IS
  'Lockout de login por e-mail. Chamada antes de existir sessao pela tela de '
  'login (src/hooks/useLoginRateLimiter.ts). Sem sessao: JWT com claim "email" '
  'so consulta o proprio e-mail; JWT sem claim (chave publicavel) passa e fica '
  'sujeito ao teto de 20 consultas/minuto/IP a e-mails diferentes.';

-- Os GRANTs do 20270118000000 continuam valendo; reafirmados para que esta
-- migration seja idempotente se aplicada em um banco sem aquela versao.
GRANT EXECUTE ON FUNCTION public.get_login_lockout_status(text)
  TO anon, authenticated, service_role;

-- Auto-verificacao: a guarda nao pode mais barrar quem nao tem claim "email".
DO $$
DECLARE
  v_src text;
BEGIN
  SELECT prosrc INTO v_src
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname = 'get_login_lockout_status';

  IF v_src IS NULL THEN
    RAISE EXCEPTION 'get_login_lockout_status ausente apos o replace';
  END IF;

  IF position('v_jwt_email <> '''' AND v_jwt_email <> v_email' IN v_src) = 0 THEN
    RAISE EXCEPTION 'guarda de JWT nao ficou na forma esperada';
  END IF;

  IF NOT has_function_privilege('anon', 'public.get_login_lockout_status(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon perdeu EXECUTE em get_login_lockout_status';
  END IF;
END;
$$;
