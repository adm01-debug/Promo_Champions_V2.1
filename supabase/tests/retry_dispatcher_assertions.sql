-- Contrato do dispatcher de crons internos e do reconciler do pg_net.
-- Somente leitura: nada aqui altera estado. Qualquer divergência aborta a suite.
--
-- Cobre os três pontos que já causaram incidente em produção:
--   1. timeout do pg_net por função (default de 5s matava a reindexação semântica);
--   2. post_internal_edge_job realmente passando esse timeout ao net.http_post;
--   3. reconciler não reenfileirando 5xx de configuração (secret ausente).
DO $$
DECLARE
  v_ms integer;
  v_def text;
  v_fn text;
BEGIN
  -- 1. Funções longas precisam de timeout explícito; o default do pg_net (5000ms)
  --    produz timed_out=true e o reconciler reexecuta a função.
  SELECT public.internal_edge_job_timeout_ms('semantic-reindex-batch') INTO v_ms;
  IF v_ms IS DISTINCT FROM 120000 THEN
    RAISE EXCEPTION 'semantic_reindex_timeout_expected_120000_got_%', v_ms;
  END IF;

  SELECT public.internal_edge_job_timeout_ms('process-call-recording-ingest') INTO v_ms;
  IF v_ms IS DISTINCT FROM 60000 THEN
    RAISE EXCEPTION 'call_recording_ingest_timeout_expected_60000_got_%', v_ms;
  END IF;

  -- Funções que só enfileiram/consultam mantêm o default curto.
  SELECT public.internal_edge_job_timeout_ms('check-lead-sla') INTO v_ms;
  IF v_ms IS DISTINCT FROM 5000 THEN
    RAISE EXCEPTION 'default_timeout_expected_5000_got_%', v_ms;
  END IF;

  -- Funções que sofreram timeout_dns medido em produção precisam de margem:
  -- o erro real foi "DNS time: 5003.771000 ms" com handshake e HTTP em 0 ms,
  -- ou seja, todo o orçamento de 5 s consumido só na resolução de nome.
  FOREACH v_fn IN ARRAY ARRAY[
    'cron-failure-alerter',
    'wal-health-alert',
    'send-alert-notifications',
    'access-denied-alerts'
  ] LOOP
    SELECT public.internal_edge_job_timeout_ms(v_fn) INTO v_ms;
    IF v_ms IS DISTINCT FROM 60000 THEN
      RAISE EXCEPTION 'timeout_dns_%_expected_60000_got_%', v_fn, v_ms;
    END IF;
  END LOOP;

  -- 2. O timeout precisa chegar ao net.http_post — declará-lo na função de apoio
  --    sem usá-lo no dispatch deixa o bug ativo com aparência de corrigido.
  SELECT pg_get_functiondef('public.post_internal_edge_job(text, integer, integer)'::regprocedure)
    INTO v_def;
  IF position('timeout_milliseconds' IN v_def) = 0 THEN
    RAISE EXCEPTION 'post_internal_edge_job_nao_passa_timeout_milliseconds';
  END IF;
  IF position('internal_edge_job_timeout_ms' IN v_def) = 0 THEN
    RAISE EXCEPTION 'post_internal_edge_job_nao_usa_internal_edge_job_timeout_ms';
  END IF;

  -- 3. Só o service_role dispara jobs internos nem lê a tabela de timeouts.
  IF has_function_privilege('anon', 'public.trigger_internal_edge_job(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.trigger_internal_edge_job(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'trigger_internal_edge_job_exposta_para_anon_ou_authenticated';
  END IF;

  IF has_function_privilege('anon', 'public.post_internal_edge_job(text, integer, integer)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.post_internal_edge_job(text, integer, integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'post_internal_edge_job_exposta_para_anon_ou_authenticated';
  END IF;

  IF has_function_privilege('anon', 'public.retry_pending_internal_edge_jobs()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.retry_pending_internal_edge_jobs()', 'EXECUTE') THEN
    RAISE EXCEPTION 'retry_pending_internal_edge_jobs_exposta_para_anon_ou_authenticated';
  END IF;

  IF has_function_privilege('anon', 'public.internal_edge_job_timeout_ms(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.internal_edge_job_timeout_ms(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'internal_edge_job_timeout_ms_exposta_para_anon_ou_authenticated';
  END IF;

  -- 4. O reconciler precisa reconhecer 5xx de configuração, senão volta a
  --    reenfileirar função que só falha porque falta secret.
  SELECT pg_get_functiondef('public.retry_pending_internal_edge_jobs()'::regprocedure)
    INTO v_def;
  IF position('http_5xx_config' IN v_def) = 0 THEN
    RAISE EXCEPTION 'reconciler_sem_regra_http_5xx_config';
  END IF;
  IF position('timed_out' IN v_def) = 0 THEN
    RAISE EXCEPTION 'reconciler_sem_tratamento_de_timed_out';
  END IF;

  -- 5. A tabela de retry precisa dos índices que sustentam a varredura por
  --    função e a ordenação por criação; sem eles o cron de 2 min degrada.
  IF to_regclass('public.edge_retry_events') IS NULL THEN
    RAISE EXCEPTION 'edge_retry_events_ausente';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'edge_retry_events'
      AND indexdef ILIKE '%function_name%'
  ) THEN
    RAISE EXCEPTION 'edge_retry_events_sem_indice_por_function_name';
  END IF;
END;
$$;
-- ---------------------------------------------------------------------------
-- Claim atômico dos rascunhos de e-mail (migration 20261202050000).
--
-- email-bulk-retry lia os rascunhos com um SELECT puro e só gravava sent_at
-- depois do envio: duas execuções simultâneas pegavam as mesmas linhas e o
-- cliente recebia o mesmo e-mail duas vezes. Estas assertivas travam o
-- contrato da reserva — existência, SECURITY DEFINER, search_path fixo e
-- grants mínimos. Somente leitura.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_oid oid;
  v_secdef boolean;
  v_config text[];
BEGIN
  SELECT p.oid, p.prosecdef, p.proconfig
    INTO v_oid, v_secdef, v_config
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname = 'claim_email_bulk_drafts_for_retry';

  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'claim_email_bulk_drafts_for_retry_ausente';
  END IF;

  IF v_secdef IS NOT TRUE THEN
    RAISE EXCEPTION 'claim_email_bulk_drafts_for_retry_precisa_security_definer';
  END IF;

  IF v_config IS NULL OR NOT ('search_path=public' = ANY (v_config)) THEN
    RAISE EXCEPTION 'claim_email_bulk_drafts_for_retry_sem_search_path_fixo: %', v_config;
  END IF;

  IF NOT has_function_privilege('service_role', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'claim_email_bulk_drafts_for_retry_sem_grant_service_role';
  END IF;

  -- A reserva roda com service_role dentro da edge function; cliente nenhum
  -- pode chamá-la (ela empurra next_retry_at de rascunho de e-mail).
  IF has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR has_function_privilege('anon', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'claim_email_bulk_drafts_for_retry_exposta_a_cliente';
  END IF;

  -- As colunas de que a reserva depende: renomear qualquer uma quebraria o
  -- claim em silêncio.
  IF (
    SELECT count(*) FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'email_bulk_drafts'
       AND column_name IN ('approved', 'error', 'last_error_at', 'next_retry_at', 'sent_at')
  ) <> 5 THEN
    RAISE EXCEPTION 'email_bulk_drafts_sem_as_colunas_da_reserva';
  END IF;
END $$;
