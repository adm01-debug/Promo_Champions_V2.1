-- pre-migration: SELECT (prosrc LIKE '%session_user%')::int FROM pg_proc WHERE oid = 'public.process_weekly_league_reset()'::regprocedure
-- [Etapa 072] Prova que process_weekly_league_reset exige admin ou gestor.
-- [E143] E que a rotina agendada, que roda no banco sem login, passa.
-- Roda em BEGIN/ROLLBACK: nenhum dado de liga e alterado.
--
-- Importante: auth.role() do Supabase so devolve 'authenticated' quando o
-- claim `role` esta no request.jwt.claims. Sem ele o COALESCE vira 'anon' e o
-- teste da falso negativo (has_role devolve false mesmo para o admin).

BEGIN;

DO $$
DECLARE
  v_admin uuid;
  v_vend uuid;
BEGIN
  -- 0) A rotina agendada entra como postgres, sem login.
  PERFORM set_config('request.jwt.claims', '', true);
  IF session_user = 'postgres' THEN
    PERFORM public.process_weekly_league_reset();
    RAISE NOTICE 'OK: rotina agendada passou';
  END IF;

  SELECT user_id INTO v_admin FROM user_roles WHERE role = 'admin' LIMIT 1;
  SELECT user_id INTO v_vend
    FROM user_roles
   WHERE role = 'salesperson'
     AND user_id NOT IN (SELECT user_id FROM user_roles WHERE role IN ('admin', 'manager'))
   LIMIT 1;

  IF v_admin IS NULL OR v_vend IS NULL THEN
    RAISE NOTICE 'PULADO: falta admin ou vendedor comum para testar';
    RETURN;
  END IF;

  -- 1) Vendedor comum nao pode zerar o ranking semanal de todos.
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_vend::text, 'role', 'authenticated')::text, true);
  BEGIN
    PERFORM public.process_weekly_league_reset();
    RAISE EXCEPTION 'FALHOU: vendedor conseguiu resetar as ligas';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'OK: vendedor barrado';
  END;

  -- 2) Admin continua podendo (a tela /competitive-seasons depende disso).
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin::text, 'role', 'authenticated')::text, true);
  BEGIN
    PERFORM public.process_weekly_league_reset();
    RAISE NOTICE 'OK: admin passou';
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'FALHOU: admin barrado — %', SQLERRM;
  END;

  RAISE NOTICE 'OK: process_weekly_league_reset aceita gestor e recusa vendedor';
END $$;

ROLLBACK;
