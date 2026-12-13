-- Etapa 237 do docs/qa/04-PLANO.md: o fluxo de aprovacao com quorum.
--
-- A etapa 046 moveu a decisao para o banco (20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql):
-- public.decide_approval_request() registra a decisao em approval_decisions e so
-- muda approval_requests.status quando o numero de aprovacoes do nivel atinge
-- approval_workflows.required_approvers. Sem teste, a proxima mudanca no fluxo
-- desfaz a regra em silencio — foi assim que a configuracao ficou sem efeito (A-135).
--
-- Os quatro casos do plano, mais um:
--   1. uma aprovacao com quorum 2 NAO aprova;
--   2. o mesmo aprovador duas vezes NAO conta como duas (e o erro e explicito);
--   3. a segunda aprovacao aprova;
--   4. solicitacao vencida e marcada 'expired' — e a decisao dela nao e registrada;
--   5. rejeicao encerra na hora, mesmo com quorum 2 (semantica preservada).
--
-- Comportamental: grava workflow, solicitacao e decisoes de verdade.
-- Roda inteiro dentro de BEGIN/ROLLBACK — nao suja producao.
--
-- Uso:
--   psql -f supabase/tests/quorum_aprovacao_assertions.sql
--
-- Requer DOIS usuarios com papel admin/manager em public.user_roles. Com menos
-- que isso nao existe como medir quorum e a suite se declara SKIP (NOTICE).

\set ON_ERROR_STOP on

-- A funcao chega ao banco pelo canal de DDL do dono. Enquanto a migration
-- 20261219210000 nao estiver aplicada, scripts/run-sql-tests.sh pula a suite.
-- pre-migration: SELECT CASE WHEN to_regprocedure('public.decide_approval_request(uuid,text,text)') IS NOT NULL THEN 1 ELSE 0 END

BEGIN;

-- Serializa execucoes simultaneas (CI de varias PRs no mesmo banco).
SELECT pg_advisory_xact_lock(hashtext('supabase/tests/quorum_aprovacao_assertions.sql'));

DO $t$
DECLARE
  v_aprovadores uuid[];
  v_a uuid;
  v_b uuid;
  v_workflow uuid;
  v_req uuid;
  v_status text;
  v_resolved timestamptz;
  v_decisoes integer;
  v_erro text;
BEGIN
  SELECT array_agg(user_id ORDER BY user_id) INTO v_aprovadores
  FROM (
    SELECT DISTINCT user_id
    FROM public.user_roles
    WHERE role IN ('admin', 'manager')
    ORDER BY user_id
    LIMIT 2
  ) s;

  IF COALESCE(array_length(v_aprovadores, 1), 0) < 2 THEN
    RAISE NOTICE 'SKIP: sao necessarios 2 usuarios admin/manager em user_roles';
    RETURN;
  END IF;

  v_a := v_aprovadores[1];
  v_b := v_aprovadores[2];

  INSERT INTO public.approval_workflows (name, workflow_type, required_approvers, is_active)
  VALUES ('teste-quorum-' || left(replace(gen_random_uuid()::text, '-', ''), 12), 'proposal', 2, true)
  RETURNING id INTO v_workflow;

  -- Injeta auth.uid() para public.decide_approval_request, que le os claims do JWT.
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_a, 'role', 'authenticated')::text,
    true
  );

  -- ---------------------------------------------------------------- caso 1
  INSERT INTO public.approval_requests (workflow_id, requester_id, requested_value, status, expires_at)
  VALUES (v_workflow, v_a, 1000, 'pending', now() + interval '1 hour')
  RETURNING id INTO v_req;

  SELECT status INTO v_status FROM public.decide_approval_request(v_req, 'approved');

  IF v_status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'FAIL(1): uma aprovacao com quorum 2 resolveu a solicitacao como %', v_status;
  END IF;

  SELECT count(*) INTO v_decisoes FROM public.approval_decisions
  WHERE request_id = v_req AND decision = 'approved';
  IF v_decisoes <> 1 THEN
    RAISE EXCEPTION 'FAIL(1b): esperava 1 decisao registrada, achou %', v_decisoes;
  END IF;

  -- ---------------------------------------------------------------- caso 2
  -- Mesmo aprovador de novo: recusa explicita e NAO pode somar para o quorum.
  v_erro := NULL;
  BEGIN
    PERFORM public.decide_approval_request(v_req, 'approved');
  EXCEPTION WHEN OTHERS THEN
    v_erro := SQLERRM;
  END;

  IF v_erro IS NULL THEN
    RAISE EXCEPTION 'FAIL(2): o mesmo aprovador decidiu duas vezes sem erro';
  END IF;
  IF position('already_decided' in v_erro) = 0 THEN
    RAISE EXCEPTION 'FAIL(2b): erro inesperado ao repetir a decisao: %', v_erro;
  END IF;

  SELECT count(*) INTO v_decisoes FROM public.approval_decisions WHERE request_id = v_req;
  IF v_decisoes <> 1 THEN
    RAISE EXCEPTION 'FAIL(2c): decisao repetida somou para o quorum (%)', v_decisoes;
  END IF;

  SELECT status INTO v_status FROM public.approval_requests WHERE id = v_req;
  IF v_status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'FAIL(2d): solicitacao saiu de pending com uma aprovacao (%)', v_status;
  END IF;

  -- ---------------------------------------------------------------- caso 3
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_b, 'role', 'authenticated')::text,
    true
  );

  SELECT status, resolved_at INTO v_status, v_resolved
  FROM public.decide_approval_request(v_req, 'approved');

  IF v_status IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION 'FAIL(3): quorum 2 atingido e a solicitacao ficou %', v_status;
  END IF;
  IF v_resolved IS NULL THEN
    RAISE EXCEPTION 'FAIL(3b): aprovada sem registrar resolved_at';
  END IF;

  SELECT count(*) INTO v_decisoes FROM public.approval_decisions
  WHERE request_id = v_req AND decision = 'approved';
  IF v_decisoes <> 2 THEN
    RAISE EXCEPTION 'FAIL(3c): esperava 2 aprovacoes, achou %', v_decisoes;
  END IF;

  -- ---------------------------------------------------------------- caso 4
  -- Solicitacao vencida: fecha como 'expired' e a decisao NAO e registrada.
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_a, 'role', 'authenticated')::text,
    true
  );

  INSERT INTO public.approval_requests (workflow_id, requester_id, requested_value, status, expires_at)
  VALUES (v_workflow, v_a, 500, 'pending', now() - interval '1 minute')
  RETURNING id INTO v_req;

  SELECT status INTO v_status FROM public.decide_approval_request(v_req, 'approved');

  IF v_status IS DISTINCT FROM 'expired' THEN
    RAISE EXCEPTION 'FAIL(4): solicitacao vencida devolveu % em vez de expired', v_status;
  END IF;

  SELECT count(*) INTO v_decisoes FROM public.approval_decisions WHERE request_id = v_req;
  IF v_decisoes <> 0 THEN
    RAISE EXCEPTION 'FAIL(4b): decisao registrada em solicitacao vencida (%)', v_decisoes;
  END IF;

  SELECT status INTO v_status FROM public.approval_requests WHERE id = v_req;
  IF v_status IS DISTINCT FROM 'expired' THEN
    RAISE EXCEPTION 'FAIL(4c): a solicitacao vencida ficou % no banco', v_status;
  END IF;

  -- ---------------------------------------------------------------- caso 5
  -- Rejeicao encerra na hora, mesmo com quorum 2.
  INSERT INTO public.approval_requests (workflow_id, requester_id, requested_value, status, expires_at)
  VALUES (v_workflow, v_a, 800, 'pending', now() + interval '1 hour')
  RETURNING id INTO v_req;

  SELECT status INTO v_status FROM public.decide_approval_request(v_req, 'rejected');

  IF v_status IS DISTINCT FROM 'rejected' THEN
    RAISE EXCEPTION 'FAIL(5): rejeicao com quorum 2 deixou a solicitacao %', v_status;
  END IF;

  -- Solicitacao ja resolvida nao aceita decisao nova.
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_b, 'role', 'authenticated')::text,
    true
  );

  v_erro := NULL;
  BEGIN
    PERFORM public.decide_approval_request(v_req, 'approved');
  EXCEPTION WHEN OTHERS THEN
    v_erro := SQLERRM;
  END;

  IF v_erro IS NULL OR position('request_not_pending' in v_erro) = 0 THEN
    RAISE EXCEPTION 'FAIL(5b): solicitacao rejeitada aceitou decisao nova (%)', COALESCE(v_erro, 'sem erro');
  END IF;

  RAISE NOTICE 'OK: quorum de aprovacao, decisao repetida, prazo e rejeicao validados';
END
$t$;

ROLLBACK;