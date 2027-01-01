-- pre-migration: SELECT (to_regclass('public.idx_rate_limit_logs_identifier_action_created') IS NOT NULL)::int
-- Asserções da migration 20270414000000 (teto da consulta de bloqueio sem sessão).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado.
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/limite_consulta_de_bloqueio_assertions.sql
BEGIN;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true),
       set_config('request.method', 'POST', true),
       set_config('request.headers', '{"cf-connecting-ip":"203.0.113.77"}', true);

DO $$
DECLARE
  v_recusou boolean := false;
BEGIN
  -- 1. 120 consultas no minuto passam
  FOR i IN 1..120 LOOP
    PERFORM 1 FROM public.get_login_lockout_status(format('sonda-%s@example.invalid', i));
  END LOOP;

  -- 2. a 121a do mesmo IP e recusada
  BEGIN
    PERFORM 1 FROM public.get_login_lockout_status('sonda-121@example.invalid');
  EXCEPTION WHEN SQLSTATE '54000' THEN
    v_recusou := SQLERRM = 'rate_limit_exceeded';
  END;
  IF NOT v_recusou THEN
    RAISE EXCEPTION 'falhou: a consulta anonima nao tem teto';
  END IF;

  -- 3. outro IP nao herda o teto
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.78"}', true);
  PERFORM 1 FROM public.get_login_lockout_status('sonda@example.invalid');

  -- 4. GET (transacao somente leitura, sem contagem) e recusado sem sessao
  v_recusou := false;
  PERFORM set_config('request.method', 'GET', true);
  BEGIN
    PERFORM 1 FROM public.get_login_lockout_status('sonda@example.invalid');
  EXCEPTION WHEN SQLSTATE '25006' THEN
    v_recusou := true;
  END;
  IF NOT v_recusou THEN
    RAISE EXCEPTION 'falhou: GET anonimo passou por fora do contador';
  END IF;
END $$;

RESET ROLE;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.rate_limit_logs
       WHERE action = 'consulta_lockout' AND identifier = '203.0.113.77') <> 120 THEN
    RAISE EXCEPTION 'falhou: contagem diferente de uma linha por consulta aceita';
  END IF;
END $$;

-- 5. com sessao nao conta
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
         json_build_object('role', 'authenticated', 'sub', gen_random_uuid())::text, true),
       set_config('request.method', 'POST', true),
       set_config('request.headers', '{"cf-connecting-ip":"203.0.113.79"}', true);
SELECT count(*) FROM public.get_login_lockout_status('sonda@example.invalid');
RESET ROLE;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.rate_limit_logs
              WHERE action = 'consulta_lockout' AND identifier = '203.0.113.79') THEN
    RAISE EXCEPTION 'falhou: consulta com sessao foi contada';
  END IF;
END $$;

-- 6. contador que nao consegue gravar nao derruba a consulta de bloqueio
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true),
       set_config('request.headers', '{"cf-connecting-ip":"203.0.113.80"}', true);
SET LOCAL transaction_read_only = on;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.get_login_lockout_status('sonda@example.invalid')) <> 1 THEN
    RAISE EXCEPTION 'falhou: defeito no contador derrubou a consulta';
  END IF;
END $$;

ROLLBACK;
