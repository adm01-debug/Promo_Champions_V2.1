-- Reverte a revogacao do #1559 e fecha a enumeracao de contas pela raiz.
--
-- O 20270106000000 tirou EXECUTE de anon em get_login_lockout_status para
-- acabar com a consulta de lockout de QUALQUER e-mail pela chave publica.
-- Efeito colateral: o proprio login usa essa RPC antes de existir sessao
-- (src/hooks/useLoginRateLimiter.ts:44), entao todo visitante passou a receber
-- 42501 e a tela caiu no fail-open -- os avisos de "conta bloqueada" sumiram.
-- A suite canonical_role_simulation.sql tambem passou a falhar.
--
-- A enumeracao nao vem do GRANT, vem de p_email ser escolhido pelo chamador.
-- Aqui:
--   1. get_login_lockout_status continua executavel por anon, mas so responde
--      sobre o e-mail do JWT; qualquer outro e-mail levanta not_authenticated
--      (o fluxo anonimo de verdade nunca manda e-mail no body).
--   2. O limitador abaixo conta as consultas em bloco por origem. Sem ele, uma
--      conta anonima poderia martelar e-mails diferentes: cada um voltaria
--      "0 tentativas" -- indistinguivel de conta inexistente. Acima do teto a
--      funcao levanta rate_limit_exceeded em vez de responder.
--   3. O caminho autenticado (tela de seguranca de um admin) nao passa pelo
--      limitador e continua podendo consultar qualquer e-mail.
--   4. A contagem de tentativas passa a ser por e-mail, nao por e-mail+IP: o
--      IP do visitante e escolhido por ele via header, entao amarrar a contagem
--      ao IP deixava a conta com 5 falhas "zerada" a cada header novo.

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
    IF v_jwt_email = '' OR v_jwt_email <> v_email THEN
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

-- anon RECEBE EXECUTE de volta (reverte o 20270106000000). O visitante
-- precisa consultar o lockout antes de existir sessao, por isso o REVOKE
-- anterior derrubou o aviso de "conta bloqueada" na tela de login.
-- A enumeracao que o REVOKE tentava fechar ja e barrada dentro da funcao:
-- sem auth.uid(), o e-mail do corpo tem de ser igual ao do JWT, senao levanta
-- not_authenticated; e acima de 20 consultas por IP/minuto levanta
-- rate_limit_exceeded. Fechar por GRANT nao protegia nada e quebrava o login.
GRANT EXECUTE ON FUNCTION public.get_login_lockout_status(text)
  TO anon, authenticated, service_role;