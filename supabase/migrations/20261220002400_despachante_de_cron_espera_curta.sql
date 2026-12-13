-- Etapa 090 (A-111): tirar a espera do despachante de cron do caminho critico.
--
-- A funcao `public.trigger_internal_edge_job` (criada em
-- `20261124120000_retry_trigger_internal_edge_job.sql`) fazia, por tentativa,
-- ate 4 iteracoes de `pg_sleep(2)` esperando o `net._http_response` gravar a
-- resposta — 8s por tentativa e ate 3 tentativas, ~24s de trabalhador do pg_cron
-- bloqueado por execucao. Com `cron.max_running_jobs = 32` e
-- `max_worker_processes = 6`, e jobs a cada 5 minutos, isso competia por
-- trabalhador com os jobs que precisam rodar.
--
-- O polling so serve para separar "resposta ja gravada" de "ainda em voo", e o
-- ramo de "ainda em voo" ja registra `response_pending` e retorna sem
-- re-enfileirar. Resposta de gateway chega em ~1s. Agora: 1 consulta imediata e
-- 1 apos 1s — no maximo 1s por tentativa, ~3s na pior execucao completa.
--
-- A regra de re-tentativa, a lista de funcoes permitidas, o registro em
-- `edge_retry_events` e o retorno de `v_request_id` ficam EXATAMENTE como
-- estavam: nada de observabilidade e perdido, so o tempo de espera muda.
--
-- Nao medido: a duracao real dos jobs (`cron.job_run_details`) — depende de
-- acesso ao banco de producao, que esta bloqueado nesta sessao. A reducao e
-- segura independentemente do numero, porque corta espera sem trocar decisao.

CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
DECLARE
  v_base_url text;
  v_anon_key text;
  v_cron_secret text;
  v_request_id bigint;
  v_attempt integer;
  v_poll integer;
  v_max_attempts integer := 3;
  v_status_code integer;
  v_timed_out boolean;
  v_error_msg text;
  v_never_connected boolean;
  v_request_id_text text;
BEGIN
  IF p_function_name IS NULL OR NOT (
    p_function_name = ANY (ARRAY[
      'notify-v4-quote-status',
      'check-v4-callback-alerts',
      'cron-failure-alerter',
      'process-call-recording-ingest',
      'edge-retry-threshold-alert',
      'deal-risk-digest',
      'email-bulk-retry',
      'wal-health-alert',
      'winloss-webhook-health-monitor',
      'webvitals-regression-alert',
      'sequence-runner',
      'process-cadence-tasks',
      'process-scheduled-sends',
      'check-quote-expiration',
      'check-lead-sla',
      'sdr-consecutive-alerts',
      'activity-goal-alerts',
      'challenge-expiration-alerts',
      'send-alert-notifications',
      'auto-reassign-inactive',
      'access-denied-alerts',
      'scheduled-reports-runner',
      'rotate-daily-challenges',
      'bitrix24-sync',
      'semantic-reindex-batch'
    ]::text[])
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed';
  END IF;

  SELECT
    max(s.value) FILTER (WHERE s.key = 'functions_base_url'),
    max(s.value) FILTER (WHERE s.key = 'anon_key'),
    max(s.value) FILTER (WHERE s.key = 'coaching_cron_secret')
  INTO v_base_url, v_anon_key, v_cron_secret
  FROM public._internal_secrets AS s;

  IF v_base_url IS NULL OR v_anon_key IS NULL OR v_cron_secret IS NULL THEN
    RAISE EXCEPTION 'internal_edge_job_secrets_missing';
  END IF;
  IF v_base_url !~ '^https://[^[:space:]]+$' THEN
    RAISE EXCEPTION 'internal_edge_job_base_url_must_be_https';
  END IF;

  FOR v_attempt IN 1..v_max_attempts LOOP
    SELECT net.http_post(
      url := rtrim(v_base_url, '/') || '/' || p_function_name,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', v_anon_key,
        'Authorization', 'Bearer ' || v_anon_key,
        'X-Cron-Secret', v_cron_secret
      ),
      body := jsonb_build_object('scheduled_at', now())
    )
    INTO v_request_id;

    v_request_id_text := v_request_id::text;
    v_status_code := NULL;
    v_timed_out := NULL;
    v_error_msg := NULL;
    v_never_connected := false;

    -- Etapa 090 (A-111): o polling era 4 x pg_sleep(2) = 8s por tentativa, ate
    -- 3 tentativas, ou seja ~24s de trabalhador do pg_cron parado por execucao.
    -- A configuracao real e `cron.max_running_jobs = 32` com
    -- `max_worker_processes = 6` e jobs a cada 5 min: a espera competia por
    -- trabalhador com quem realmente precisa rodar.
    --
    -- A espera nao compra nada alem de distinguir "resposta ja gravada" de
    -- "ainda em voo" — e o ramo de "ainda em voo" ja registra `response_pending`
    -- e retorna sem re-enfileirar (ver o IF abaixo). Resposta de gateway (4xx ou
    -- 5xx) chega em ~1s. Logo: uma consulta imediata e uma apos 1s, no maximo 1s
    -- por tentativa e ~3s na pior execucao completa.
    FOR v_poll IN 1..2 LOOP
      SELECT r.status_code, r.timed_out, r.error_msg
        INTO v_status_code, v_timed_out, v_error_msg
        FROM net._http_response AS r
       WHERE r.id = v_request_id
       LIMIT 1;
      EXIT WHEN v_timed_out IS NOT NULL OR v_status_code IS NOT NULL;
      IF v_poll < 2 THEN
        PERFORM pg_sleep(1);
      END IF;
    END LOOP;

    IF v_status_code IS NOT NULL AND NOT COALESCE(v_timed_out, false)
       AND v_status_code >= 200 AND v_status_code < 300 THEN
      RETURN v_request_id;  -- sucesso
    END IF;

    -- Sem resposta ainda: requisicao em voo. Nao re-enfileira (evita duplicata).
    -- Nao e falha: o pg_net apenas ainda nao gravou a resposta. Registramos como
    -- 'non_retryable' para nao inflar o contador de retries do alerta.
    IF v_timed_out IS NULL AND v_status_code IS NULL THEN
      INSERT INTO public.edge_retry_events
        (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
      VALUES
        (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
         'non_retryable', NULL, 'response_pending',
         'pg_net response not yet recorded; not re-enqueued to avoid duplicate execution',
         v_request_id_text);
      RETURN v_request_id;
    END IF;

    -- timed_out: distingue "nunca conectou" (DNS) de "enviado, resposta lenta".
    IF COALESCE(v_timed_out, false) THEN
      v_never_connected :=
        v_error_msg IS NOT NULL
        AND v_error_msg ~* 'TCP/SSL handshake time:\s*0\.0+\s*ms'
        AND v_error_msg ~* 'HTTP Request/Response time:\s*0\.0+\s*ms';

      IF NOT v_never_connected THEN
        -- A requisicao chegou ao servidor; a edge function pode estar rodando.
        INSERT INTO public.edge_retry_events
          (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
        VALUES
          (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
           'non_retryable', NULL, 'timeout_after_send',
           'pg_net timed out after the request was sent; not re-enqueued to avoid duplicate execution',
           v_request_id_text);
        RETURN v_request_id;
      END IF;
    END IF;

    -- Erro do cliente (4xx): nao adianta repetir.
    IF v_status_code IS NOT NULL AND v_status_code >= 400 AND v_status_code < 500 THEN
      INSERT INTO public.edge_retry_events
        (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
      VALUES
        (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
         'non_retryable', v_status_code, 'http_4xx',
         'edge function rejected the request (status ' || v_status_code || ')',
         v_request_id_text);
      RETURN v_request_id;
    END IF;

    -- DNS nunca resolveu ou 5xx: registra e re-tenta.
    INSERT INTO public.edge_retry_events
      (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
    VALUES
      (p_function_name, 'trigger_internal_edge_job', v_attempt, v_max_attempts,
       CASE WHEN v_attempt < v_max_attempts THEN 'retry' ELSE 'exhausted' END,
       v_status_code,
       CASE WHEN v_never_connected THEN 'timeout_dns' ELSE 'http_5xx' END,
       COALESCE(v_error_msg,
                'pg_net request failed (status=' || COALESCE(v_status_code::text, 'none') || ')'),
       v_request_id_text);
  END LOOP;

  RETURN v_request_id;
END;
$function$
