-- Asserções da migration 20261219640000 (RN-24: aprovação de orçamento só com
-- prova por e-mail corporativo do cliente).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres
-- DESCARTÁVEL (supabase/postgres:17.6.1.171 + supabase/schema.sql + migrations
-- 20261208530000, 20261219200000, 20261219365000, 20261219630000 e esta; storage
-- com stub mínimo de buckets/objects/foldername). Não rode em produção.
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/aprovacao_orcamento_email_rn24_assertions.sql
--
-- Cenários: (1) aprova com prova corporativa (+ evento orcamento.aprovado);
-- (2) recusa sem prova; (3) recusa e-mail gratuito sem override;
-- (4) coordenador libera com justificativa e o vendedor aprova;
-- (5) outro vendedor não vê nem aprova; (6) prova é imutável para usuário;
-- (7) linhas já aprovadas e approved -> converted seguem passando.
BEGIN;

-- ---------------------------------------------------------------- fixtures
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'vendedor.a@promo.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'vendedor.b@promo.test'),
  ('00000000-0000-0000-0000-0000000000c1', 'coordenador@promo.test');
INSERT INTO public.user_roles (user_id, role) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'salesperson'),
  ('00000000-0000-0000-0000-0000000000b1', 'salesperson'),
  ('00000000-0000-0000-0000-0000000000c1', 'manager')
ON CONFLICT DO NOTHING;  -- on_auth_user_created_role já cria 'salesperson'
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('00000000-0000-0000-0000-00000000aaaa', 'Vendedor A', '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-00000000bbbb', 'Vendedor B', '00000000-0000-0000-0000-0000000000b1');
INSERT INTO public.webhooks (name, url, secret, events, is_active)
VALUES ('teste rn24', 'https://exemplo.invalid/hook', 'segredo-de-teste', ARRAY['orcamento.aprovado'], true);
INSERT INTO public.quotes (id, client_name, title, status, created_by, quote_number, sent_at) VALUES
  ('11111111-0000-0000-0000-000000000001', 'ACME', 'Q1 corporativo', 'sent', '00000000-0000-0000-0000-00000000aaaa', 'COT-T-1', now()),
  ('11111111-0000-0000-0000-000000000002', 'ACME', 'Q2 gmail',       'sent', '00000000-0000-0000-0000-00000000aaaa', 'COT-T-2', now()),
  ('11111111-0000-0000-0000-000000000003', 'ACME', 'Q3 sem prova',   'sent', '00000000-0000-0000-0000-00000000aaaa', 'COT-T-3', now()),
  ('11111111-0000-0000-0000-000000000004', 'ACME', 'Q4 do A',        'sent', '00000000-0000-0000-0000-00000000aaaa', 'COT-T-4', now());

CREATE FUNCTION pg_temp.como(p_uid uuid) RETURNS void LANGUAGE sql AS $$
  -- auth.uid()/auth.role() leem request.jwt.claim.* (imagem local) ou request.jwt.claims (Supabase atual).
  SELECT set_config('request.jwt.claim.sub', p_uid::text, true),
         set_config('request.jwt.claim.role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
CREATE FUNCTION pg_temp.prova(p_quote uuid, p_email text, p_sha text) RETURNS uuid LANGUAGE sql AS $$
  INSERT INTO public.quote_client_approval_evidence
    (quote_id, source, sender_email, subject, received_at, storage_path, file_sha256, file_name, mime_type, suggested_classification)
  VALUES (p_quote, 'manual_upload', p_email, 'RE: Sua proposta [ORC-X]', now(),
          p_quote::text || '/' || p_sha || '.eml', p_sha, 'resposta.eml', 'message/rfc822', 'aprovacao')
  RETURNING id;
$$;
CREATE TEMP TABLE ids (k text PRIMARY KEY, v uuid);
GRANT ALL ON ids TO authenticated;

-- ------------------------------------------- (1) prova corporativa aprova
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000a1');
INSERT INTO ids SELECT 'ev1', pg_temp.prova('11111111-0000-0000-0000-000000000001', ' Compras@ACME.com.br ', repeat('a', 64));
DO $$
DECLARE r jsonb; q record; ev record;
BEGIN
  SELECT * INTO ev FROM public.quote_client_approval_evidence WHERE id = (SELECT v FROM ids WHERE k='ev1');
  ASSERT ev.sender_email = 'compras@acme.com.br' AND ev.sender_domain = 'acme.com.br' AND NOT ev.is_free_email, '1 normalização';
  ASSERT ev.uploaded_by = '00000000-0000-0000-0000-0000000000a1', '1 uploaded_by';
  r := public.register_quote_client_approval('11111111-0000-0000-0000-000000000001', ev.id);
  SELECT * INTO q FROM public.quotes WHERE id = '11111111-0000-0000-0000-000000000001';
  ASSERT q.status = 'approved' AND q.approved_at IS NOT NULL, '1 status '||q.status;
  ASSERT q.approved_by = '00000000-0000-0000-0000-0000000000a1' AND q.approval_channel = 'email'
     AND q.approval_evidence_id = ev.id, '1 colunas de aprovação';
  r := public.register_quote_client_approval('11111111-0000-0000-0000-000000000001', ev.id);
  ASSERT (r->>'idempotent')::boolean, '1 idempotência';
  RAISE NOTICE 'OK 1 aprova com prova corporativa (idempotente)';
END $$;
RESET ROLE;
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.webhook_outbox
           WHERE event = 'orcamento.aprovado' AND source_id = '11111111-0000-0000-0000-000000000001'
             AND payload->'evidence'->>'sender_domain' = 'acme.com.br') = 1, '1 outbox';
  RAISE NOTICE 'OK 1b evento orcamento.aprovado na webhook_outbox (1 linha)';
END $$;

-- --------------------------------------------------- (2) sem prova recusa
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000a1');
DO $$
BEGIN
  BEGIN
    UPDATE public.quotes SET status = 'approved' WHERE id = '11111111-0000-0000-0000-000000000003';
    RAISE EXCEPTION 'deveria ter falhado';
  EXCEPTION WHEN check_violation THEN
    ASSERT SQLERRM LIKE '[APPROVAL_EVIDENCE_REQUIRED]%', SQLERRM;
  END;
  BEGIN
    UPDATE public.quotes SET status = 'converted' WHERE id = '11111111-0000-0000-0000-000000000003';
    RAISE EXCEPTION 'deveria ter falhado (converted)';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    PERFORM public.register_quote_client_approval('11111111-0000-0000-0000-000000000003', (SELECT v FROM ids WHERE k='ev1'));
    RAISE EXCEPTION 'deveria ter falhado (prova de outro orçamento)';
  EXCEPTION WHEN check_violation THEN
    ASSERT SQLERRM LIKE '[APPROVAL_EVIDENCE_MISMATCH]%', SQLERRM;
  END;
  BEGIN
    UPDATE public.quotes SET status = 'approved', approval_evidence_id = (SELECT v FROM ids WHERE k='ev1')
     WHERE id = '11111111-0000-0000-0000-000000000003';
    RAISE EXCEPTION 'deveria ter falhado (update direto com prova alheia)';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  ASSERT (SELECT status FROM public.quotes WHERE id = '11111111-0000-0000-0000-000000000003') = 'sent', '2 status mudou';
  RAISE NOTICE 'OK 2 sem prova (ou com prova de outro orçamento) não aprova nem converte';
END $$;
RESET ROLE;
DO $$
BEGIN
  BEGIN
    INSERT INTO public.quotes (client_name, title, status) VALUES ('X', 'nasce aprovado', 'approved');
    RAISE EXCEPTION 'deveria ter falhado (insert approved)';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  RAISE NOTICE 'OK 2b nem service/superusuário cria orçamento já aprovado sem prova';
END $$;

-- -------------------------------------- (3) e-mail gratuito sem override
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000a1');
INSERT INTO ids SELECT 'ev2', pg_temp.prova('11111111-0000-0000-0000-000000000002', 'fulano@GMAIL.com', repeat('b', 64));
DO $$
BEGIN
  ASSERT (SELECT is_free_email FROM public.quote_client_approval_evidence WHERE id = (SELECT v FROM ids WHERE k='ev2')), '3 gmail não marcado';
  BEGIN
    PERFORM public.register_quote_client_approval('11111111-0000-0000-0000-000000000002', (SELECT v FROM ids WHERE k='ev2'));
    RAISE EXCEPTION 'deveria ter falhado (gmail)';
  EXCEPTION WHEN check_violation THEN
    ASSERT SQLERRM LIKE '[FREE_EMAIL_NEEDS_OVERRIDE]%', SQLERRM;
  END;
  BEGIN
    PERFORM public.override_quote_approval_free_email((SELECT v FROM ids WHERE k='ev2'), 'vendedor tentando se liberar');
    RAISE EXCEPTION 'deveria ter falhado (vendedor liberando)';
  EXCEPTION WHEN insufficient_privilege THEN
    ASSERT SQLERRM LIKE '[FORBIDDEN]%', SQLERRM;
  END;
  RAISE NOTICE 'OK 3 e-mail gratuito bloqueado; vendedor não se libera';
END $$;
RESET ROLE;

-- ------------------------- (4) coordenador libera com justificativa
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000c1');
DO $$
DECLARE ev record;
BEGIN
  BEGIN
    PERFORM public.override_quote_approval_free_email((SELECT v FROM ids WHERE k='ev2'), 'curto');
    RAISE EXCEPTION 'deveria ter falhado (justificativa curta)';
  EXCEPTION WHEN invalid_parameter_value THEN
    ASSERT SQLERRM LIKE '[JUSTIFICATIVA_OBRIGATORIA]%', SQLERRM;
  END;
  PERFORM public.override_quote_approval_free_email((SELECT v FROM ids WHERE k='ev2'),
    'Cliente MEI sem domínio próprio; confirmei por telefone');
  SELECT * INTO ev FROM public.quote_client_approval_evidence WHERE id = (SELECT v FROM ids WHERE k='ev2');
  ASSERT ev.override_by = '00000000-0000-0000-0000-0000000000c1' AND ev.override_at IS NOT NULL
     AND ev.override_reason LIKE 'Cliente MEI%', '4 override não gravou';
  RAISE NOTICE 'OK 4a coordenador libera com justificativa registrada';
END $$;
RESET ROLE;
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000a1');
DO $$
BEGIN
  PERFORM public.register_quote_client_approval('11111111-0000-0000-0000-000000000002', (SELECT v FROM ids WHERE k='ev2'));
  ASSERT (SELECT status FROM public.quotes WHERE id = '11111111-0000-0000-0000-000000000002') = 'approved', '4 não aprovou';
  RAISE NOTICE 'OK 4b vendedor aprova depois da liberação';
END $$;
RESET ROLE;

-- -------------------------------- (5) outro vendedor não vê nem aprova
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000a1');
INSERT INTO ids SELECT 'ev4', pg_temp.prova('11111111-0000-0000-0000-000000000004', 'diretor@acme.com.br', repeat('c', 64));
INSERT INTO storage.objects (bucket_id, name)
VALUES ('quote-approval-evidence', '11111111-0000-0000-0000-000000000004/' || repeat('c', 64) || '.eml');
RESET ROLE;
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000b1');
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.quote_client_approval_evidence) = 0, '5 B vê provas do A';
  ASSERT (SELECT count(*) FROM storage.objects WHERE bucket_id = 'quote-approval-evidence') = 0, '5 B vê arquivo do A';
  BEGIN
    PERFORM public.register_quote_client_approval('11111111-0000-0000-0000-000000000004', (SELECT v FROM ids WHERE k='ev4'));
    RAISE EXCEPTION 'deveria ter falhado (B aprovando do A)';
  EXCEPTION WHEN no_data_found THEN
    ASSERT SQLERRM LIKE '[QUOTE_NOT_FOUND]%', SQLERRM;
  END;
  BEGIN
    PERFORM pg_temp.prova('11111111-0000-0000-0000-000000000004', 'outro@acme.com.br', repeat('d', 64));
    RAISE EXCEPTION 'deveria ter falhado (B anexando no A)';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('quote-approval-evidence', '11111111-0000-0000-0000-000000000004/b.eml');
    RAISE EXCEPTION 'deveria ter falhado (B subindo arquivo no A)';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  ASSERT (SELECT status FROM public.quotes WHERE id = '11111111-0000-0000-0000-000000000004') IS NULL, '5 B vê o orçamento do A';
  RAISE NOTICE 'OK 5 outro vendedor não vê prova/arquivo, não anexa e não aprova';
END $$;
RESET ROLE;
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000c1');
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.quote_client_approval_evidence) = 3, '5 gestão não vê todas as provas';
  RAISE NOTICE 'OK 5b gestão vê as provas de todos';
END $$;
RESET ROLE;

-- -------------------------------------------- (6) prova imutável para usuário
SELECT pg_temp.como('00000000-0000-0000-0000-0000000000a1');
DO $$
BEGIN
  BEGIN
    UPDATE public.quote_client_approval_evidence SET sender_email = 'x@acme.com.br';
    RAISE EXCEPTION 'deveria ter falhado (update)';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    DELETE FROM public.quote_client_approval_evidence;
    RAISE EXCEPTION 'deveria ter falhado (delete)';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email)
    VALUES ('11111111-0000-0000-0000-000000000004', 'fuxico', 'a@acme.com.br');
    RAISE EXCEPTION 'deveria ter falhado (fuxico por usuário)';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RAISE NOTICE 'OK 6 usuário não altera/apaga prova nem se passa pelo Fuxico';
END $$;
RESET ROLE;

-- ------------------- (7) aprovados antigos e approved -> converted seguem
DO $$
BEGIN
  INSERT INTO public.quotes (id, client_name, title, status, created_by)
  VALUES ('11111111-0000-0000-0000-000000000009', 'ACME', 'legado', 'draft', '00000000-0000-0000-0000-00000000aaaa');
  ALTER TABLE public.quotes DISABLE TRIGGER trg_quotes_guard_client_approval;
  UPDATE public.quotes SET status = 'approved' WHERE id = '11111111-0000-0000-0000-000000000009';
  ALTER TABLE public.quotes ENABLE TRIGGER trg_quotes_guard_client_approval;
  UPDATE public.quotes SET notes = 'editado' WHERE id = '11111111-0000-0000-0000-000000000009';
  UPDATE public.quotes SET status = 'converted' WHERE id = '11111111-0000-0000-0000-000000000009';
  UPDATE public.quotes SET status = 'converted' WHERE id = '11111111-0000-0000-0000-000000000001';
  RAISE NOTICE 'OK 7 aprovado legado edita e converte; approved -> converted passa';
END $$;

ROLLBACK;
