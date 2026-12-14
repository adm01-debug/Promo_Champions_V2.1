-- Etapa 237 do docs/qa/04-PLANO.md -- o fluxo de aprovacao com quorum, provado
-- contra o banco vivo (nao contra o texto da migration).
--
-- Por que este arquivo existe: a tela sempre permitiu aprovar com um clique.
-- A regra de "N aprovadores" (approval_workflows.required_approvers) era
-- guardada e nunca lida, entao qualquer valor saia liberado por uma pessoa so
-- (achado A-135). A migration 20261219210000 move a decisao para
-- decide_approval_request(). Este arquivo prova, assumindo o papel de tres
-- aprovadores reais, que:
--   1. o primeiro voto NAO aprova -- a solicitacao segue 'pending';
--   2. o mesmo aprovador nao conta duas vezes;
--   3. o voto que fecha o quorum aprova a solicitacao;
--   4. solicitacao vencida nao aprova: fecha como 'expired';
--   5. rejeicao encerra na hora, sem esperar quorum.
--
-- Roda inteiro dentro de BEGIN/ROLLBACK: nada fica gravado.
-- pre-migration: SELECT to_regprocedure('public.decide_approval_request(uuid,text,text)') IS NOT NULL
BEGIN;

DO $t$
DECLARE
  v_wf uuid;
  v_req uuid;
  v_status text;
  v_req2 uuid;
  v_req3 uuid;
  v_res record;
  v_aprovadores uuid[] := ARRAY[]::uuid[];
  v_row record;
  v_n integer := 0;
BEGIN
  -- Tres aprovadores com papel de gestao. Reaproveita quem ja tem papel no
  -- banco; sem tres usuarios elegiveis nao ha como provar quorum, e o teste
  -- falha explicito em vez de passar em silencio.
  FOR v_row IN
    SELECT ur.user_id
      FROM public.user_roles ur
     WHERE public.is_admin_or_manager(ur.user_id)
     GROUP BY ur.user_id
     ORDER BY ur.user_id
     LIMIT 3
  LOOP
    v_aprovadores := v_aprovadores || v_row.user_id;
  END LOOP;

  IF array_length(v_aprovadores, 1) IS NULL OR array_length(v_aprovadores, 1) < 3 THEN
    RAISE EXCEPTION
      'FAIL(237.0): preciso de 3 aprovadores admin/manager para provar o quorum, achei %',
      coalesce(array_length(v_aprovadores, 1), 0)
      USING HINT = 'Rode supabase/tests/canonical_role_simulation.sql ou crie os usuarios de teste.';
  END IF;

  INSERT INTO public.approval_workflows (name, required_approvers, is_active)
  VALUES ('QA 237 quorum 2', 2, true)
  RETURNING id INTO v_wf;

  INSERT INTO public.approval_requests (workflow_id, requester_id, deal_name, requested_value, status)
  VALUES (v_wf, v_aprovadores[1], 'QA 237', 1000, 'pending')
  RETURNING id INTO v_req;

  -- 1. Primeiro voto: registra decisao, status continua pending.
  PERFORM set_config('request.jwt.claim.sub', v_aprovadores[1]::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  BEGIN
    SELECT status INTO v_status FROM public.decide_approval_request(v_req, 'approved', 'primeiro voto');
  EXCEPTION WHEN OTHERS THEN
    -- Sem auth.uid() montado (ex.: psql sem claims), a prova de quorum nao
    -- acontece: falha visivel, nunca falso positivo.
    RAISE EXCEPTION 'FAIL(237.1): nao consegui assumir o papel de aprovador: %', SQLERRM;
  END;
  IF v_status <> 'pending' THEN
    RAISE EXCEPTION 'FAIL(237.1): 1 de 2 aprovacoes ja liberou a solicitacao (status %)', v_status
      USING HINT = 'Quorum nao esta sendo lido: required_approvers foi ignorado.';
  END IF;
  v_n := v_n + 1;

  -- 2. Mesmo aprovador de novo: recusado.
  BEGIN
    PERFORM public.decide_approval_request(v_req, 'approved', 'voto repetido');
    RAISE EXCEPTION 'FAIL(237.2): o mesmo aprovador votou duas vezes e contou para o quorum';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%already_decided%' AND SQLERRM NOT LIKE '%duplicate key%' THEN
      RAISE EXCEPTION 'FAIL(237.2): erro inesperado no voto repetido: %', SQLERRM;
    END IF;
  END;
  v_n := v_n + 1;

  -- 3. Segundo aprovador fecha o quorum.
  PERFORM set_config('request.jwt.claim.sub', v_aprovadores[2]::text, true);
  SELECT status INTO v_status FROM public.decide_approval_request(v_req, 'approved', 'segundo voto');
  IF v_status <> 'approved' THEN
    RAISE EXCEPTION 'FAIL(237.3): quorum de 2 atingido e a solicitacao seguiu %', v_status;
  END IF;
  v_n := v_n + 1;

  -- 4. Solicitacao vencida nao aprova: fecha como expired.
  INSERT INTO public.approval_requests (workflow_id, requester_id, deal_name, requested_value, status, expires_at)
  VALUES (v_wf, v_aprovadores[1], 'QA 237 vencida', 1000, 'pending', now() - interval '1 hour')
  RETURNING id INTO v_req2;

  PERFORM set_config('request.jwt.claim.sub', v_aprovadores[1]::text, true);
  SELECT status INTO v_status FROM public.decide_approval_request(v_req2, 'approved', 'tarde demais');
  IF v_status <> 'expired' THEN
    RAISE EXCEPTION 'FAIL(237.4): solicitacao vencida aceitou decisao (status %)', v_status;
  END IF;
  v_n := v_n + 1;

  -- 5. Rejeicao encerra na hora, sem esperar o segundo aprovador.
  INSERT INTO public.approval_requests (workflow_id, requester_id, deal_name, requested_value, status)
  VALUES (v_wf, v_aprovadores[1], 'QA 237 rejeicao', 1000, 'pending')
  RETURNING id INTO v_req3;

  PERFORM set_config('request.jwt.claim.sub', v_aprovadores[3]::text, true);
  SELECT status INTO v_status FROM public.decide_approval_request(v_req3, 'rejected', 'desconto alto');
  IF v_status <> 'rejected' THEN
    RAISE EXCEPTION 'FAIL(237.5): uma rejeicao com quorum 2 deixou a solicitacao %', v_status;
  END IF;
  v_n := v_n + 1;

  RAISE NOTICE 'OK(237): % assercoes do fluxo de aprovacao com quorum e prazo', v_n;
END
$t$;

ROLLBACK;