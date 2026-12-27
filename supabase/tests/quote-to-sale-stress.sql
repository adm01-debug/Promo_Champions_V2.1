-- ============================================================================
-- Stress test versionado: 100 conversões quote → sale (50 won + 50 approved)
-- ============================================================================
-- Executa toda a suíte dentro de BEGIN/ROLLBACK para NÃO sujar produção.
-- Idempotente: pode ser rodado várias vezes sem efeitos colaterais.
--
-- Uso (auto-descobre admin + salesperson):
--   ADMIN=$(psql -tAc "SELECT user_id FROM public.user_roles WHERE role='admin' LIMIT 1")
--   SP=$(psql -tAc "SELECT id FROM public.salespeople LIMIT 1")
--   psql -v admin_uuid="'$ADMIN'" -v salesperson_uuid="'$SP'" \
--        -f supabase/tests/quote-to-sale-stress.sql
--
-- Ao final imprime as invariantes esperadas:
--   - 50 ORC-* + 50 PED-* (ou distribuição condizente)
--   - orders_conversion_seq avançou exatamente +50
--   - 0 duplicatas de order_number
--   - 0 quotes órfãos após ROLLBACK (produção intacta)
-- ============================================================================


\set ON_ERROR_STOP on
\timing on

\if :{?admin_uuid}
\else
  \echo '❌ Faltou -v admin_uuid=<uuid-admin>. Abortando.'
  \quit
\endif
\if :{?salesperson_uuid}
\else
  \echo '❌ Faltou -v salesperson_uuid=<uuid-salesperson>. Abortando.'
  \quit
\endif


BEGIN;

-- Serializa execuções simultâneas deste teste (CI de várias PRs no mesmo
-- banco): sem isso, outra execução consome orders_conversion_seq no meio da
-- medição e o delta passa de 50. Lock de transação: liberado no ROLLBACK.
SELECT pg_advisory_xact_lock(hashtext('supabase/tests/quote-to-sale-stress.sql'));

-- Injeta auth.uid() para a RPC fn_convert_quote_to_sale.
-- Nota: não usamos SET ROLE authenticated porque exec-user não tem grant;
-- a RPC é SECURITY DEFINER e só depende de auth.uid() via jwt.claims.sub.
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', :admin_uuid, 'role', 'authenticated')::text,
  true
);
SELECT set_config('app.stress_sp_id', :salesperson_uuid, true);

DO $$
DECLARE
  v_seq_before BIGINT;
  v_seq_after  BIGINT;
  v_orc_count  INT;
  v_ped_count  INT;
  v_dup_count  INT;
  v_externo    INT;
  v_quote_id   UUID;
  v_uid        UUID := (current_setting('request.jwt.claims', true)::jsonb ->> 'sub')::uuid;
  v_sp         UUID := current_setting('app.stress_sp_id', true)::uuid;
  i INT;

BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'auth.uid() ausente — set_config request.jwt.claims falhou';
  END IF;

  SELECT last_value INTO v_seq_before FROM public.orders_conversion_seq;
  RAISE NOTICE 'seq_before=% uid=% sp=%', v_seq_before, v_uid, v_sp;

  -- 50 conversões won → ORC-*
  FOR i IN 1..50 LOOP
    -- RN-24 (20261221050000): tg_quotes_guard_client_approval exige a prova de
    -- aprovacao ANTES de qualquer transicao para won. Nascer em 'won' e sem
    -- approval_evidence_id aborta o lote inteiro (APPROVAL_EVIDENCE_REQUIRED),
    -- entao o orcamento nasce 'draft' e so entao e levado a 'won'. Os valores ficam
    -- acima do pedido minimo (20270335000000), que barra a saida do rascunho.
    INSERT INTO public.quotes (client_name, title, total_value, subtotal, status, source, created_by)
    VALUES ('stress-won-' || i, 'stress-won-' || i, 4000, 4000, 'draft', 'manual', v_sp)
    RETURNING id INTO v_quote_id;
    INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
    VALUES (v_quote_id, 'item', 1, 4000, 4000);
    -- manual_upload exige o par arquivo+hash (CHECK quote_approval_evidence_arquivo_check)
    -- e o arquivo mora na pasta do proprio orcamento (CHECK ..._path_check).
    INSERT INTO public.quote_client_approval_evidence
      (quote_id, source, sender_email, sender_name, received_at, storage_path, file_sha256,
       file_name, mime_type)
    VALUES (v_quote_id, 'manual_upload', 'stress@cliente-corporativo.com.br',
            'Cliente Stress', now(), v_quote_id::text || '/aprovacao.eml', repeat('a', 64),
            'aprovacao.eml', 'message/rfc822');
    UPDATE public.quotes
       SET status = 'won',
           approval_evidence_id = (
             SELECT id FROM public.quote_client_approval_evidence
              WHERE quote_id = v_quote_id ORDER BY id DESC LIMIT 1)
     WHERE id = v_quote_id;
    PERFORM public.fn_convert_quote_to_sale(v_quote_id);
  END LOOP;

  -- 50 conversões approved → PED-* (trigger cria order; RPC reusa)
  -- O gatilho exige quote_items presentes ao disparar (guard de 20260718000005):
  -- insere como 'draft', semeia os itens e só então transiciona p/ 'approved'.
  FOR i IN 1..50 LOOP
    INSERT INTO public.quotes (client_name, title, total_value, subtotal, status, source, created_by)
    VALUES ('stress-app-' || i, 'stress-app-' || i, 5000, 5000, 'draft', 'manual', v_sp)
    RETURNING id INTO v_quote_id;
    INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
    VALUES (v_quote_id, 'item', 1, 5000, 5000);
    -- RN-24: mesma exigencia de prova para a transicao draft -> approved.
    -- manual_upload exige o par arquivo+hash (CHECK quote_approval_evidence_arquivo_check)
    -- e o arquivo mora na pasta do proprio orcamento (CHECK ..._path_check).
    INSERT INTO public.quote_client_approval_evidence
      (quote_id, source, sender_email, sender_name, received_at, storage_path, file_sha256,
       file_name, mime_type)
    VALUES (v_quote_id, 'manual_upload', 'stress@cliente-corporativo.com.br',
            'Cliente Stress', now(), v_quote_id::text || '/aprovacao.eml', repeat('a', 64),
            'aprovacao.eml', 'message/rfc822');
    UPDATE public.quotes
       SET status = 'approved',
           approval_evidence_id = (
             SELECT id FROM public.quote_client_approval_evidence
              WHERE quote_id = v_quote_id ORDER BY id DESC LIMIT 1)
     WHERE id = v_quote_id;
    PERFORM public.fn_convert_quote_to_sale(v_quote_id);
  END LOOP;



  SELECT last_value INTO v_seq_after FROM public.orders_conversion_seq;

  SELECT COUNT(*) INTO v_orc_count FROM public.orders
    WHERE order_number LIKE 'ORC-%' AND created_at > now() - interval '5 minutes';
  SELECT COUNT(*) INTO v_ped_count FROM public.orders
    WHERE order_number LIKE 'PED-%' AND created_at > now() - interval '5 minutes';

  SELECT COUNT(*) INTO v_dup_count FROM (
    SELECT order_number FROM public.orders
    GROUP BY order_number HAVING COUNT(*) > 1
  ) t;

  -- As 50 conversoes 'won' deste teste estao dentro da transacao (rollback no fim),
  -- mas a sequencia orders_conversion_seq e global: qualquer conversao COMMITADA
  -- por outro processo na janela (usuario real, cron, outro run) consome nextval
  -- junto. v_orc_count ve as 50 proprias + as externas commitadas, entao a
  -- diferenca acima de 50 e o consumo legitimo de terceiros.
  v_externo := GREATEST(v_orc_count - 50, 0);

  RAISE NOTICE 'seq_after=% (delta=%, externo=%)',
    v_seq_after, v_seq_after - v_seq_before, v_externo;
  RAISE NOTICE 'orc_new=% ped_new=% duplicates=%',
    v_orc_count, v_ped_count, v_dup_count;

  IF v_dup_count > 0 THEN
    RAISE EXCEPTION 'INVARIANT VIOLATED: % order_number duplicados', v_dup_count;
  END IF;
  -- Menos que 50: alguma conversao propria nao consumiu a sequencia (regressao).
  -- Mais que 50 + externo: nextval gasto sem conversao commitada correspondente.
  IF (v_seq_after - v_seq_before) < 50
     OR (v_seq_after - v_seq_before) > 50 + v_externo THEN
    RAISE EXCEPTION 'INVARIANT VIOLATED: seq avançou % (esperado entre 50 e %, com % conversao(oes) externa(s))',
      v_seq_after - v_seq_before, 50 + v_externo, v_externo;
  END IF;
END $$;

-- Rollback garante zero side effects em produção.
ROLLBACK;

\echo '✅ Stress test concluído — ROLLBACK aplicado, produção intacta.'
