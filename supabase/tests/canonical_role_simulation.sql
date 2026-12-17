-- Simulação por role. Deve rodar após as migrations e antes do rollback sentinela.
--
-- 20270106 (revoga_anon_consulta_de_lockout): `get_login_lockout_status` nao
-- tem mais EXECUTE para anon — o visitante conseguia enumerar, sem login, quem
-- estava bloqueado e ate quando. As regras de lockout que este arquivo
-- exercita (por email, por IP, origem invalida, ataque distribuido) continuam
-- valendo e sao verificadas na sessao `authenticated` logo abaixo; no bloco
-- `anon` o contrato passa a ser o oposto: a chamada tem que ser negada.
-- Limpa resíduo de login_attempts de runs concorrentes: branches sem o
-- ROLLBACK final COMMITam linhas e este arquivo falha em rate_limit_exceeded
-- (contagem por email OU ip). Roda como postgres antes do SET LOCAL ROLE e
-- dentro da transação — o ROLLBACK no fim desfaz o delete (efeito zero fora).
DELETE FROM public.login_attempts
 WHERE created_at >= now() - interval '5 minutes';
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
SELECT set_config(
  'request.headers',
  '{"cf-connecting-ip":"203.0.113.10","user-agent":"canonical-simulation"}',
  true
);

DO $$
DECLARE
  v_rate_limited boolean := false;
  v_index integer;
BEGIN
  -- anon nao le o status: e RPC SECURITY DEFINER e a consulta gratuita servia
  -- para descobrir quem esta bloqueado. `insufficient_privilege` e o contrato.
  BEGIN
    PERFORM 1 FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
    RAISE EXCEPTION 'anon_login_lockout_status_unexpectedly_allowed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- O lockout continua valendo para quem grava a tentativa: o bloqueio do
  -- e-mail aparece na simulacao autenticada mais abaixo.
  PERFORM set_config(
    'request.headers',
    '{"cf-connecting-ip":"203.0.113.10","user-agent":"canonical-simulation"}',
    true
  );
  PERFORM set_config(
    'request.headers',
    '{"cf-connecting-ip":"203.0.113.10","user-agent":"canonical-simulation"}',
    true
  );

  PERFORM public.record_failed_login_attempt(
    'simulation@example.invalid',
    'invalid_credentials',
    'canonical-simulation'
  );

  PERFORM set_config('request.headers', '{"x-forwarded-for":"not-an-ip"}', true);
  PERFORM public.record_failed_login_attempt(
    'invalid-ip-simulation@example.invalid',
    'invalid_credentials',
    'canonical-simulation'
  );
  -- Dez origens diferentes contra o mesmo e-mail acionam o limitador
  -- agregado; uma 11ª origem deve receber lockout e não apenas erro de log.
  FOR v_index IN 1..10 LOOP
    PERFORM set_config(
      'request.headers',
      format('{"cf-connecting-ip":"198.51.100.%s"}', v_index),
      true
    );
    PERFORM public.record_failed_login_attempt(
      'distributed-simulation@example.invalid',
      'invalid_credentials',
      'canonical-simulation'
    );
  END LOOP;

  BEGIN
    PERFORM public.record_failed_login_attempt(
      'distributed-simulation@example.invalid',
      'invalid_credentials',
      'canonical-simulation'
    );
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM = 'rate_limit_exceeded' THEN
      v_rate_limited := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_rate_limited THEN
    RAISE EXCEPTION 'distributed_email_attack_was_not_rate_limited';
  END IF;

  BEGIN
    PERFORM 1 FROM public.login_attempts LIMIT 1;
    RAISE EXCEPTION 'anon_raw_login_select_unexpectedly_allowed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    DELETE FROM public.maintenance_log WHERE false;
    RAISE EXCEPTION 'anon_maintenance_delete_unexpectedly_allowed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM public.claim_pending_cadence_tasks(current_date, 1);
    RAISE EXCEPTION 'anon_internal_claim_unexpectedly_allowed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM public.record_successful_login_attempt('canonical-simulation');
    RAISE EXCEPTION 'anon_success_log_unexpectedly_allowed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$$;

RESET ROLE;

SET LOCAL ROLE authenticated;
-- A funcao deriva o e-mail do JWT (auth.jwt() ->> 'email') para checar que a
-- sessao esta lida; sem o claim o corpo lancaria not_authenticated mesmo com
-- o role certo. `sub` e um uuid qualquer: a funcao so olha o e-mail.
SELECT set_config(
  'request.jwt.claims',
  json_build_object('role', 'authenticated', 'email', 'canonical@example.invalid',
                    'sub', gen_random_uuid()::text)::text,
  true
);

-- Regras de lockout que sairam do bloco `anon` em 20270106: a leitura do
-- status agora exige sessao, entao a contagem por email, o isolamento por
-- origem e o lockout do ataque distribuido sao verificados aqui.
DO $$
DECLARE
  v_before integer;
  v_after integer;
  v_other_ip integer;
  v_invalid_before integer;
  v_invalid_after integer;
  v_valid_after integer;
  v_distributed_lockout timestamptz;
BEGIN
  PERFORM set_config(
    'request.headers',
    '{"cf-connecting-ip":"203.0.113.10","user-agent":"canonical-simulation"}',
    true
  );
  SELECT s.attempts INTO v_before
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
  IF v_before <> 1 THEN
    RAISE EXCEPTION 'anonymous_attempt_was_not_recorded (%)', v_before;
  END IF;

  PERFORM public.record_failed_login_attempt(
    'simulation@example.invalid',
    'invalid_credentials',
    'canonical-simulation'
  );
  SELECT s.attempts INTO v_after
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
  IF v_after <> v_before + 1 THEN
    RAISE EXCEPTION 'anon_login_aggregate_did_not_advance';
  END IF;

  -- A contagem e por e-mail: outra origem ve o mesmo numero (lockout
  -- agregado), e a origem original nao e contaminada por tentativas alheias.
  PERFORM set_config(
    'request.headers',
    '{"cf-connecting-ip":"203.0.113.11","user-agent":"canonical-simulation"}',
    true
  );
  SELECT s.attempts INTO v_other_ip
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
  IF v_other_ip <> v_after THEN
    RAISE EXCEPTION 'login_lockout_leaked_between_source_ips';
  END IF;

  -- Origem invalida (x-forwarded-for que nao e IP) nao quebra a gravacao nem
  -- inventa tentativa para a origem valida.
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.12"}', true);
  SELECT s.attempts INTO v_invalid_before
    FROM public.get_login_lockout_status('invalid-ip-simulation@example.invalid') AS s;
  PERFORM set_config('request.headers', '{"x-forwarded-for":"not-an-ip"}', true);
  PERFORM public.record_failed_login_attempt(
    'invalid-ip-simulation@example.invalid',
    'invalid_credentials',
    'canonical-simulation'
  );
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.12"}', true);
  SELECT s.attempts INTO v_invalid_after
    FROM public.get_login_lockout_status('invalid-ip-simulation@example.invalid') AS s;
  IF v_invalid_after <> v_invalid_before + 1 THEN
    RAISE EXCEPTION 'invalid_ip_attempt_was_not_recorded_safely';
  END IF;

  -- As 10 origens do bloco anon ja deixaram o e-mail distribuido no limite:
  -- o status tem que estar travado (lockout real, nao so erro de log).
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"198.51.100.250"}', true);
  SELECT s.lockout_until INTO v_distributed_lockout
    FROM public.get_login_lockout_status('distributed-simulation@example.invalid') AS s;
  IF v_distributed_lockout IS NULL OR v_distributed_lockout <= now() THEN
    RAISE EXCEPTION 'distributed_email_attack_did_not_lock_new_source';
  END IF;
  SELECT s.attempts INTO v_valid_after
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
  IF v_valid_after < 2 THEN
    RAISE EXCEPTION 'authenticated_read_saw_no_attempts (%)', v_valid_after;
  END IF;
END;
$$;

DO $$
BEGIN
  BEGIN
    PERFORM public.hard_delete_record(
      'clients',
      '00000000-0000-0000-0000-000000000001'::uuid,
      '00000000-0000-0000-0000-000000000002'::uuid
    );
    RAISE EXCEPTION 'unauthenticated_hard_delete_unexpectedly_allowed';
  EXCEPTION
    WHEN invalid_authorization_specification OR insufficient_privilege THEN
      NULL;
  END;
END;
$$;

RESET ROLE;

-- Roda sob `psql --single-transaction`: sem ROLLBACK explicito a suite
-- COMMITa os inserts de login_attempts em producao e o proximo run em <1min
-- falha em rate_limit_exceeded dentro do loop de 10 tentativas.
ROLLBACK;
