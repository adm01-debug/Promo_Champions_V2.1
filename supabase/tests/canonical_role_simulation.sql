-- Simulação por role. Deve rodar após as migrations e antes do rollback sentinela.
-- Limpa resíduo de login_attempts de runs concorrentes: branches sem o
-- ROLLBACK final COMMITam linhas e este arquivo falha em rate_limit_exceeded
-- (contagem por email OU ip). Roda como postgres antes do SET LOCAL ROLE e
-- dentro da transação — o ROLLBACK no fim desfaz o delete (efeito zero fora).
DELETE FROM public.login_attempts
 WHERE created_at >= now() - interval '5 minutes';
SET LOCAL ROLE anon;
-- O visitante da tela de login nao tem sessao, mas o GoTrue ja entrega o e-mail
-- no JWT de login: get_login_lockout_status(20270107000000) so responde sobre
-- o e-mail do claim e recusa qualquer outro (not_authenticated).
SELECT set_config(
  'request.jwt.claims',
  '{"role":"anon","email":"simulation@example.invalid"}',
  true
);

SELECT set_config(
  'request.headers',
  '{"cf-connecting-ip":"203.0.113.10","user-agent":"canonical-simulation"}',
  true
);

DO $$
DECLARE
  v_before integer;
  v_after integer;
  v_other_ip_before integer;
  v_other_ip_after integer;
  v_invalid_before integer;
  v_invalid_after integer;
  v_valid_before integer;
  v_valid_after integer;
  v_distributed_lockout timestamptz;
  v_rate_limited boolean := false;
  v_index integer;
BEGIN
  SELECT s.attempts
    INTO v_before
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;

  PERFORM set_config(
    'request.headers',
    '{"cf-connecting-ip":"203.0.113.11","user-agent":"canonical-simulation"}',
    true
  );
  SELECT s.attempts
    INTO v_other_ip_before
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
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

  SELECT s.attempts
    INTO v_after
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
  IF v_after <> v_before + 1 THEN
    RAISE EXCEPTION 'anon_login_aggregate_did_not_advance';
  END IF;

  PERFORM set_config(
    'request.headers',
    '{"cf-connecting-ip":"203.0.113.11","user-agent":"canonical-simulation"}',
    true
  );
  -- O IP vem de header controlado pelo visitante: contar por email+IP deixava
  -- o atacante zerar as 5 falhas trocando de origem. A contagem segue o email,
  -- independente de onde o pedido nasce (20270107000000).
  SELECT s.attempts
    INTO v_other_ip_after
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
  IF v_other_ip_after <> v_other_ip_before + 1 THEN
    RAISE EXCEPTION
      'login_attempt_contou_por_ip: outra origem viu % tentativas, esperado %',
      v_other_ip_after, v_other_ip_before + 1;
  END IF;

  PERFORM set_config(
    'request.headers',
    '{"cf-connecting-ip":"203.0.113.10","user-agent":"canonical-simulation"}',
    true
  );
  SELECT s.attempts
    INTO v_other_ip_after
    FROM public.get_login_lockout_status('simulation@example.invalid') AS s;
  IF v_other_ip_after <> v_other_ip_before + 1 THEN
    RAISE EXCEPTION 'tentativa sumiu ao voltar para a origem original';
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    '{"role":"anon","email":"invalid-ip-simulation@example.invalid"}',
    true
  );
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.12"}', true);
  SELECT s.attempts INTO v_valid_before
    FROM public.get_login_lockout_status('invalid-ip-simulation@example.invalid') AS s;

  PERFORM set_config('request.headers', '{"x-forwarded-for":"not-an-ip"}', true);
  SELECT s.attempts INTO v_invalid_before
    FROM public.get_login_lockout_status('invalid-ip-simulation@example.invalid') AS s;
  PERFORM public.record_failed_login_attempt(
    'invalid-ip-simulation@example.invalid',
    'invalid_credentials',
    'canonical-simulation'
  );
  SELECT s.attempts INTO v_invalid_after
    FROM public.get_login_lockout_status('invalid-ip-simulation@example.invalid') AS s;
  IF v_invalid_after <> v_invalid_before + 1 THEN
    RAISE EXCEPTION 'invalid_ip_attempt_was_not_recorded_safely';
  END IF;

  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.12"}', true);
  -- IP ilegivel nao pode sumir com a tentativa: a contagem segue o email
  -- (20270107000000) e o valor tem de ser o mesmo visto com origem valida.
  SELECT s.attempts INTO v_valid_after
    FROM public.get_login_lockout_status('invalid-ip-simulation@example.invalid') AS s;
  IF v_valid_after <> v_invalid_after THEN
    RAISE EXCEPTION
      'contagem divergiu entre origem valida (% ) e origem ilegivel (%)',
      v_valid_after, v_invalid_after;
  END IF;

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

  PERFORM set_config(
    'request.jwt.claims',
    '{"role":"anon","email":"distributed-simulation@example.invalid"}',
    true
  );
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"198.51.100.250"}', true);
  SELECT s.lockout_until INTO v_distributed_lockout
    FROM public.get_login_lockout_status('distributed-simulation@example.invalid') AS s;
  IF v_distributed_lockout IS NULL OR v_distributed_lockout <= now() THEN
    RAISE EXCEPTION 'distributed_email_attack_did_not_lock_new_source';
  END IF;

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
SELECT set_config('request.jwt.claims', '{"role":"authenticated"}', true);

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

-- Enumeracao de contas: a chave publica nao pode responder sobre o lockout de
-- uma conta que o visitante nao esta tentando acessar. Sem sessao, o unico
-- vinculo possivel e o email do proprio JWT de login (20270107000000).
DO $$
DECLARE
  v_attempts integer;
BEGIN
  PERFORM set_config('role', 'anon', true);
  PERFORM set_config(
    'request.jwt.claims',
    '{"role":"anon","email":"enum-probe@example.invalid"}',
    true
  );

  BEGIN
    SELECT s.attempts INTO v_attempts
      FROM public.get_login_lockout_status('vazamento@example.invalid') AS s;
    RAISE EXCEPTION
      'lockout_status_enumerated_other_email (respondeu % tentativas)',
      COALESCE(v_attempts, -1);
  EXCEPTION WHEN SQLSTATE '42501' THEN
    IF SQLERRM <> 'not_authenticated' THEN
      RAISE;
    END IF;
  END;

  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
END;
$$;

RESET ROLE;

-- Roda sob `psql --single-transaction`: sem ROLLBACK explicito a suite
-- COMMITa os inserts de login_attempts em producao e o proximo run em <1min
-- falha em rate_limit_exceeded dentro do loop de 10 tentativas.
ROLLBACK;
