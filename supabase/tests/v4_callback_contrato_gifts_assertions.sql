-- Asserções do callback de status do orçamento (Champions -> Gifts, evento 8).
-- Migration: 20261219760000_v4_callback_no_contrato_do_gifts.sql
--
-- Transacional: tudo termina em ROLLBACK. NÃO está ligado ao tier remoto de
-- scripts/run-sql-tests.sh de propósito (cria orçamento e mexe na fila).
-- Rodar em Postgres descartável com o schema e a migration aplicados:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/v4_callback_contrato_gifts_assertions.sql
--
-- Antes da migration o primeiro bloco falha com
--   "T1 approved: event_type=quote_status_changed".

BEGIN;

INSERT INTO public.quotes (id, client_name, title, status, external_quote_id, quote_number, total_value, rejection_reason)
VALUES ('11111111-1111-4111-8111-111111111111', 'Cliente Teste', 'Orçamento teste', 'draft',
        '22222222-2222-4222-8222-222222222222', 'ORC-T1', 1500.50, 'preço acima do orçado');
-- RN-24 (20261221050000): aprovar exige a prova em quote_client_approval_evidence.
INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email) VALUES
  ('11111111-1111-4111-8111-111111111111', 'fuxico', 'cliente@empresa.com.br');

-- T1: cada status gera o event_type aceito pelo Gifts, com occurred_at ISO UTC.
DO $$
DECLARE
  v_casos text[][] := ARRAY[
    ['sent',      'sent_to_client'],
    ['approved',  'approved'],
    ['rejected',  'rejected'],
    ['accepted',  'approved'],
    ['expired',   'expired'],
    ['won',       'approved'],
    ['converted', 'order_created']
  ];
  v_aceitos text[] := ARRAY['approved','rejected','order_created','sent_to_client','expired'];
  i int;
  d record;
  v_antes int;
BEGIN
  FOR i IN 1 .. array_length(v_casos, 1) LOOP
    SELECT count(*) INTO v_antes FROM public.v4_callback_dead_letters;
    IF v_casos[i][1] = ANY (ARRAY['approved','accepted','won']) THEN
      UPDATE public.quotes SET status = v_casos[i][1],
             approval_evidence_id = (SELECT id FROM public.quote_client_approval_evidence WHERE quote_id = '11111111-1111-4111-8111-111111111111' ORDER BY created_at DESC LIMIT 1)
       WHERE id = '11111111-1111-4111-8111-111111111111';
    ELSE
      UPDATE public.quotes SET status = v_casos[i][1] WHERE id = '11111111-1111-4111-8111-111111111111';
    END IF;

    SELECT * INTO d FROM public.v4_callback_dead_letters ORDER BY created_at DESC, id DESC LIMIT 1;
    IF (SELECT count(*) FROM public.v4_callback_dead_letters) <> v_antes + 1 THEN
      RAISE EXCEPTION 'T1 %: não enfileirou', v_casos[i][1];
    END IF;
    IF d.event_type IS DISTINCT FROM v_casos[i][2] THEN
      RAISE EXCEPTION 'T1 %: event_type=%', v_casos[i][1], d.event_type;
    END IF;
    IF d.payload->>'event_type' IS DISTINCT FROM v_casos[i][2]
       OR NOT (d.payload->>'event_type' = ANY (v_aceitos)) THEN
      RAISE EXCEPTION 'T1 %: payload.event_type=%', v_casos[i][1], d.payload->>'event_type';
    END IF;
    IF coalesce(d.payload->>'occurred_at', '') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$' THEN
      RAISE EXCEPTION 'T1 %: occurred_at=%', v_casos[i][1], d.payload->>'occurred_at';
    END IF;
    IF d.payload->>'external_quote_id' <> '22222222-2222-4222-8222-222222222222'
       OR d.payload->>'crm_quote_id' <> '11111111-1111-4111-8111-111111111111'
       OR d.payload->>'status' <> v_casos[i][1]
       OR jsonb_typeof(d.payload->'payload') <> 'object'
       OR jsonb_typeof(d.payload->'payload'->'total_value') <> 'number' THEN
      RAISE EXCEPTION 'T1 %: corpo fora do contrato: %', v_casos[i][1], d.payload;
    END IF;
    IF (d.payload->'payload' ? 'rejection_reason') <> (v_casos[i][2] = 'rejected') THEN
      RAISE EXCEPTION 'T1 %: rejection_reason indevido: %', v_casos[i][1], d.payload->'payload';
    END IF;
    RAISE NOTICE 'OK T1 % -> %', v_casos[i][1], v_casos[i][2];
  END LOOP;
END $$;

-- T2: draft não gera evento; mesmo status não gera evento; sem external_quote_id não gera evento.
DO $$
DECLARE v_antes int;
BEGIN
  SELECT count(*) INTO v_antes FROM public.v4_callback_dead_letters;
  UPDATE public.quotes SET status = 'draft' WHERE id = '11111111-1111-4111-8111-111111111111';
  UPDATE public.quotes SET status = 'draft' WHERE id = '11111111-1111-4111-8111-111111111111';
  INSERT INTO public.quotes (id, client_name, title, status)
  VALUES ('33333333-3333-4333-8333-333333333333', 'Manual', 'Sem Gifts', 'draft');
  INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email)
  VALUES ('33333333-3333-4333-8333-333333333333', 'fuxico', 'cliente@empresa.com.br');
  UPDATE public.quotes SET status = 'approved', approval_evidence_id = (SELECT id FROM public.quote_client_approval_evidence WHERE quote_id = '33333333-3333-4333-8333-333333333333' ORDER BY created_at DESC LIMIT 1) WHERE id = '33333333-3333-4333-8333-333333333333';
  IF (SELECT count(*) FROM public.v4_callback_dead_letters) <> v_antes THEN
    RAISE EXCEPTION 'T2: enfileirou evento indevido';
  END IF;
  RAISE NOTICE 'OK T2 draft / sem mudança / sem external_quote_id não enfileiram';
END $$;

-- T3: duas mudanças na mesma transação saem em ordem (created_at e occurred_at crescentes).
DO $$
DECLARE a record; b record;
BEGIN
  UPDATE public.quotes SET status = 'approved',
         approval_evidence_id = (SELECT id FROM public.quote_client_approval_evidence WHERE quote_id = '11111111-1111-4111-8111-111111111111' ORDER BY created_at DESC LIMIT 1)
   WHERE id = '11111111-1111-4111-8111-111111111111';
  UPDATE public.quotes SET status = 'converted' WHERE id = '11111111-1111-4111-8111-111111111111';
  SELECT * INTO b FROM public.v4_callback_dead_letters ORDER BY created_at DESC LIMIT 1;
  SELECT * INTO a FROM public.v4_callback_dead_letters ORDER BY created_at DESC OFFSET 1 LIMIT 1;
  IF a.event_type <> 'approved' OR b.event_type <> 'order_created'
     OR NOT (a.created_at < b.created_at)
     OR NOT ((a.payload->>'occurred_at') < (b.payload->>'occurred_at')) THEN
    RAISE EXCEPTION 'T3: ordem errada: % % / % %', a.event_type, a.created_at, b.event_type, b.created_at;
  END IF;
  RAISE NOTICE 'OK T3 approved -> converted na mesma transação saem em ordem';
END $$;

-- T4: reprocessamento das linhas legadas (quote_status_changed), sem apagar nada.
-- O cenario e o estado final (A ja aprovado, B em draft, C com evento novo);
-- nascer em 'approved' agora exige prova (RN-24), entao o lote nasce com as
-- triggers desligadas para nao inventar eventos que o teste nao espera.
SET LOCAL session_replication_role = replica;
INSERT INTO public.quotes (id, client_name, title, status, external_quote_id, quote_number, total_value) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'A', 'regera',       'draft',    'b0000000-0000-4000-8000-000000000001', 'ORC-A', 10),
  ('a0000000-0000-4000-8000-000000000002', 'B', 'status mudou', 'draft',    'b0000000-0000-4000-8000-000000000002', 'ORC-B', 20),
  ('a0000000-0000-4000-8000-000000000003', 'C', 'ja tem novo',  'rejected', 'b0000000-0000-4000-8000-000000000003', 'ORC-C', 30);
INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'fuxico', 'cliente.a@empresa.com.br');
UPDATE public.quotes SET status = 'approved',
       approval_evidence_id = (SELECT id FROM public.quote_client_approval_evidence
                                WHERE quote_id = 'a0000000-0000-4000-8000-000000000001' LIMIT 1)
 WHERE id = 'a0000000-0000-4000-8000-000000000001';
SET LOCAL session_replication_role = origin;
INSERT INTO public.v4_callback_dead_letters (id, external_quote_id, quote_id, event_type, payload, attempts, created_at, last_error) VALUES
  -- A: duas legadas; a mais velha é superada, a mais nova é regerada
  ('c0000000-0000-4000-8000-0000000000a1', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'quote_status_changed',
   '{"new_status":"sent","updated_at":"2026-11-01T10:00:00-03:00","external_quote_id":"b0000000-0000-4000-8000-000000000001"}', 5, now() - interval '40 days', '[400] invalid_payload'),
  ('c0000000-0000-4000-8000-0000000000a2', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'quote_status_changed',
   '{"new_status":"approved","updated_at":"2026-11-10T10:00:00-03:00","external_quote_id":"b0000000-0000-4000-8000-000000000001"}', 5, now() - interval '30 days', '[400] invalid_payload'),
  -- B: status atual (draft) não é o do payload (approved): não mexe
  ('c0000000-0000-4000-8000-0000000000b1', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'quote_status_changed',
   '{"new_status":"approved","updated_at":"2026-11-10T10:00:00-03:00","external_quote_id":"b0000000-0000-4000-8000-000000000002"}', 5, now() - interval '30 days', '[400] invalid_payload');
-- C: legada + evento novo posterior (gerado pelo trigger) -> legada superada
INSERT INTO public.v4_callback_dead_letters (id, external_quote_id, quote_id, event_type, payload, attempts, created_at, last_error) VALUES
  ('c0000000-0000-4000-8000-0000000000c1', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'quote_status_changed',
   '{"new_status":"rejected","updated_at":"2026-11-10T10:00:00-03:00","external_quote_id":"b0000000-0000-4000-8000-000000000003"}', 5, now() - interval '30 days', '[400] invalid_payload');
UPDATE public.quotes SET status = 'sent' WHERE id = 'a0000000-0000-4000-8000-000000000003';

DO $$
DECLARE v_total int; v_antes jsonb; v_novo record; r record;
BEGIN
  SELECT count(*) INTO v_total FROM public.v4_callback_dead_letters;

  -- simulação: não escreve
  SELECT jsonb_agg(to_jsonb(d) ORDER BY d.id) INTO v_antes FROM public.v4_callback_dead_letters d;
  PERFORM * FROM private.v4_callback_regerar_legado(false);
  IF (SELECT jsonb_agg(to_jsonb(d) ORDER BY d.id) FROM public.v4_callback_dead_letters d) IS DISTINCT FROM v_antes THEN
    RAISE EXCEPTION 'T4: simulação escreveu';
  END IF;

  FOR r IN SELECT * FROM private.v4_callback_regerar_legado(false) ORDER BY dead_letter_id LOOP
    RAISE NOTICE 'T4 simulação: % % (legado=%, atual=%)', r.dead_letter_id, r.acao, r.status_legado, r.status_atual;
  END LOOP;

  -- aplicar
  PERFORM * FROM private.v4_callback_regerar_legado(true);

  IF (SELECT count(*) FROM public.v4_callback_dead_letters) <> v_total + 1 THEN
    RAISE EXCEPTION 'T4: esperado exatamente 1 linha nova e nenhuma apagada';
  END IF;
  IF (SELECT count(*) FROM public.v4_callback_dead_letters WHERE id::text LIKE 'c0000000-%') <> 4 THEN
    RAISE EXCEPTION 'T4: linha legada sumiu';
  END IF;
  IF (SELECT last_error FROM public.v4_callback_dead_letters WHERE id = 'c0000000-0000-4000-8000-0000000000a1') NOT LIKE 'legado_superado%' THEN
    RAISE EXCEPTION 'T4: A1 deveria estar superada';
  END IF;
  IF (SELECT last_error FROM public.v4_callback_dead_letters WHERE id = 'c0000000-0000-4000-8000-0000000000a2') NOT LIKE 'legado_regerado: %' THEN
    RAISE EXCEPTION 'T4: A2 deveria estar regerada';
  END IF;
  IF (SELECT resolved_at FROM public.v4_callback_dead_letters WHERE id = 'c0000000-0000-4000-8000-0000000000b1') IS NOT NULL THEN
    RAISE EXCEPTION 'T4: B1 (status mudou) não podia ser tocada';
  END IF;
  IF (SELECT last_error FROM public.v4_callback_dead_letters WHERE id = 'c0000000-0000-4000-8000-0000000000c1') NOT LIKE 'legado_superado%' THEN
    RAISE EXCEPTION 'T4: C1 deveria estar superada pelo evento novo';
  END IF;

  SELECT * INTO v_novo FROM public.v4_callback_dead_letters
   WHERE payload->'payload'->>'reprocessado_de' = 'c0000000-0000-4000-8000-0000000000a2';
  IF v_novo.event_type <> 'approved' OR v_novo.attempts <> 0 OR v_novo.resolved_at IS NOT NULL
     OR v_novo.payload->'payload'->>'occurred_at_original' <> '2026-11-10T10:00:00-03:00'
     OR (v_novo.payload->>'occurred_at')::timestamptz < now() - interval '1 minute' THEN
    RAISE EXCEPTION 'T4: linha regerada fora do contrato: %', v_novo.payload;
  END IF;

  -- idempotente: segunda rodada não acha mais nada para regerar
  IF EXISTS (SELECT 1 FROM private.v4_callback_regerar_legado(true) WHERE acao IN ('regerar', 'superado')) THEN
    RAISE EXCEPTION 'T4: segunda rodada não é idempotente';
  END IF;
  RAISE NOTICE 'OK T4 regerar legado: 1 nova, 2 superadas, 1 intocada, nada apagado, idempotente';
END $$;

-- T5: anon/authenticated não executam os helpers nem o reprocessamento.
DO $$
BEGIN
  IF has_function_privilege('authenticated', 'private.v4_callback_regerar_legado(boolean)', 'EXECUTE')
     OR has_function_privilege('anon', 'private.v4_callback_regerar_legado(boolean)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'private.v4_callback_evento(public.quotes, timestamptz)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.enqueue_v4_callback()', 'EXECUTE') THEN
    RAISE EXCEPTION 'T5: grant aberto para anon/authenticated';
  END IF;
  RAISE NOTICE 'OK T5 grants fechados';
END $$;

ROLLBACK;
