-- ============================================================================
-- Restaura o retry/reconciliação de trigger_internal_edge_job, perdido por
-- sobrescrita de CREATE OR REPLACE FUNCTION. Achado: etapa 089 do plano de QA
-- (docs/qa/04-PLANO.md), reverificado em 10/12/2026.
--
-- CAUSA
-- A migration 20261124130000_reconcilia_retry_edge_jobs.sql dividiu o disparo
-- em duas transações: trigger_internal_edge_job só posta e registra a
-- pendência (public.post_internal_edge_job), e um cron separado de 2 em 2 min
-- (retry_pending_internal_edge_jobs) lê o resultado já comitado do pg_net e
-- decide sucesso/retry/desistência. Sem isso, timeout de DNS nunca é
-- reconhecido como retentável (medido em produção em 22/11, lag igual à
-- janela de polling).
--
-- As migrations 20261208460000 e 20261209015000_allowlist_de_cron_vira_tabela
-- recriaram trigger_internal_edge_job (para corrigir a allowlist, com razão —
-- essa parte fica) mas voltaram ao corpo antigo: chamam net.http_post direto,
-- sem passar por post_internal_edge_job. Resultado: nenhuma linha nova em
-- edge_retry_events, o cron de reconciliação não tem o que ler, e
-- post_internal_edge_job/retry_pending_internal_edge_jobs continuam definidas
-- no histórico de migrations mas sem chamador — o bug de 22/11 está de volta.
--
-- O QUE ESTA MIGRATION FAZ
-- Recria post_internal_edge_job e retry_pending_internal_edge_jobs
-- (idênticas a 20261124130000 — lógica já provada em produção, não
-- reescrita) e reconstrói trigger_internal_edge_job juntando as duas
-- correções: allowlist por tabela (de 20261209015000, mantida) + delega para
-- post_internal_edge_job em vez de chamar net.http_post direto (restaura
-- 20261124130000). Re-agenda o cron de reconciliação (idempotente:
-- unschedule antes de schedule, mesmo padrão da migration original).
--
-- RISCO
-- Nenhuma mudança de tabela/coluna/policy existente. edge_retry_events já
-- existe (20260713104701) e não é tocada. A única mudança de comportamento é
-- a pretendida: trigger_internal_edge_job volta a registrar pendência e
-- reconciliar, em vez de decidir sucesso/falha na hora.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.post_internal_edge_job(
  p_function_name text,
  p_attempt integer,
  p_max_attempts integer
)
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
BEGIN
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

  INSERT INTO public.edge_retry_events
    (function_name, operation, attempt, total_attempts, outcome, status_code, error_name, error_message, request_id)
  VALUES
    (p_function_name, 'trigger_internal_edge_job', p_attempt, p_max_attempts,
     'retry', NULL, 'pending', 'aguardando reconciliacao do pg_net', v_request_id::text);

  RETURN v_request_id;
END;
$function$;

-- Disparo: valida contra a allowlist por tabela (fonte única, 20261209015000)
-- e delega a execução + bookkeeping de retry a post_internal_edge_job.
CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
BEGIN
  IF p_function_name IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.internal_edge_job_allowlist AS a
    WHERE a.function_name = p_function_name
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed'
      USING HINT = format('Inclua %L em public.internal_edge_job_allowlist.', p_function_name);
  END IF;

  RETURN public.post_internal_edge_job(p_function_name, 1, 3);
END;
$function$;

-- Reconciliação: lê o desfecho das pendências já comitadas e re-enfileira
-- quando faz sentido. Corpo idêntico a 20261124130000.
CREATE OR REPLACE FUNCTION public.retry_pending_internal_edge_jobs()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
DECLARE
  v_row record;
  v_status integer;
  v_timed_out boolean;
  v_error_msg text;
  v_is_dns boolean;
  v_body text;
  v_sucesso integer := 0;
  v_reenfileirado integer := 0;
  v_desistiu integer := 0;
  v_sem_resposta integer := 0;
  v_stale_minutes constant integer := 20;
BEGIN
  FOR v_row IN
    SELECT e.id, e.function_name, e.attempt, e.total_attempts, e.request_id, e.created_at
      FROM public.edge_retry_events AS e
     WHERE e.operation = 'trigger_internal_edge_job'
       AND e.outcome = 'retry'
       AND e.error_name = 'pending'
       AND e.request_id ~ '^[0-9]+$'
       AND e.created_at > now() - interval '2 hours'
     ORDER BY e.created_at
     FOR UPDATE SKIP LOCKED
  LOOP
    v_status := NULL;
    v_timed_out := NULL;
    v_error_msg := NULL;

    SELECT r.status_code, r.timed_out, r.error_msg
      INTO v_status, v_timed_out, v_error_msg
      FROM net._http_response AS r
     WHERE r.id = v_row.request_id::bigint
     LIMIT 1;

    IF v_status IS NULL AND v_timed_out IS NULL THEN
      IF v_row.created_at < now() - make_interval(mins => v_stale_minutes) THEN
        UPDATE public.edge_retry_events
           SET outcome = 'exhausted', error_name = 'no_response',
               error_message = 'pg_net nunca gravou resposta para o request_id'
         WHERE id = v_row.id;
        v_sem_resposta := v_sem_resposta + 1;
      END IF;
      CONTINUE;
    END IF;

    IF v_status IS NOT NULL AND NOT COALESCE(v_timed_out, false)
       AND v_status >= 200 AND v_status < 300 THEN
      IF v_row.attempt > 1 THEN
        UPDATE public.edge_retry_events
           SET outcome = 'success_after_retry', status_code = v_status,
               error_name = 'success_after_retry', error_message = 'sucesso na tentativa ' || v_row.attempt
         WHERE id = v_row.id;
        v_sucesso := v_sucesso + 1;
      ELSE
        DELETE FROM public.edge_retry_events WHERE id = v_row.id;
        v_sucesso := v_sucesso + 1;
      END IF;
      CONTINUE;
    END IF;

    IF COALESCE(v_timed_out, false) THEN
      v_is_dns :=
        v_error_msg IS NOT NULL
        AND v_error_msg ~* 'TCP/SSL handshake time:\s*0\.0+\s*ms'
        AND v_error_msg ~* 'HTTP Request/Response time:\s*0\.0+\s*ms';
      IF NOT v_is_dns THEN
        UPDATE public.edge_retry_events
           SET outcome = 'non_retryable', error_name = 'timeout_after_send',
               error_message = 'pg_net timeout apos o envio; nao re-enfileirado para evitar duplicata'
         WHERE id = v_row.id;
        v_desistiu := v_desistiu + 1;
        CONTINUE;
      END IF;
    END IF;

    IF v_status IS NOT NULL AND v_status >= 400 AND v_status < 500 THEN
      UPDATE public.edge_retry_events
         SET outcome = 'non_retryable', status_code = v_status, error_name = 'http_4xx',
             error_message = 'edge function rejeitou a requisicao (status ' || v_status || ')'
       WHERE id = v_row.id;
      v_desistiu := v_desistiu + 1;
      CONTINUE;
    END IF;

    IF v_status IS NOT NULL AND v_status >= 500 AND v_status < 600 THEN
      SELECT r.content INTO v_body
        FROM net._http_response AS r
       WHERE r.id = v_row.request_id::bigint
       LIMIT 1;
      IF v_body ~* '(not configured|not set|nao configurad|missing (env|secret)|no_webhook|RESEND_API_KEY|SLACK_WEBHOOK_URL)' THEN
        UPDATE public.edge_retry_events
           SET outcome = 'non_retryable', status_code = v_status, error_name = 'http_5xx_config',
               error_message = left('falha de configuracao na edge function: ' || coalesce(v_body, ''), 500)
         WHERE id = v_row.id;
        v_desistiu := v_desistiu + 1;
        CONTINUE;
      END IF;
    END IF;

    IF v_row.attempt >= COALESCE(v_row.total_attempts, 3) THEN
      UPDATE public.edge_retry_events
         SET outcome = 'exhausted', status_code = v_status,
             error_name = CASE WHEN COALESCE(v_timed_out, false) THEN 'timeout_dns' ELSE 'http_5xx' END,
             error_message = COALESCE(v_error_msg, 'pg_net falhou (status=' || COALESCE(v_status::text, 'none') || ')')
       WHERE id = v_row.id;
      v_desistiu := v_desistiu + 1;
      CONTINUE;
    END IF;

    UPDATE public.edge_retry_events
       SET status_code = v_status,
           error_name = CASE WHEN COALESCE(v_timed_out, false) THEN 'retried_after_timeout_dns' ELSE 'retried_after_http_5xx' END,
           error_message = COALESCE(v_error_msg, 'pg_net falhou (status=' || COALESCE(v_status::text, 'none') || ')')
     WHERE id = v_row.id;

    PERFORM public.post_internal_edge_job(v_row.function_name, v_row.attempt + 1, COALESCE(v_row.total_attempts, 3));
    v_reenfileirado := v_reenfileirado + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'resolvidos', v_sucesso,
    'reenfileirados', v_reenfileirado,
    'desistiram', v_desistiu,
    'sem_resposta', v_sem_resposta
  );
END;
$function$;

-- Reconciliação a cada 2 min. Idempotente por nome: remove antes para não
-- duplicar job em reaplicação da migration.
DO $do$
DECLARE
  v_old_jobid bigint;
BEGIN
  SELECT jobid INTO v_old_jobid FROM cron.job WHERE jobname = 'retry-pending-internal-edge-jobs-2min';
  IF v_old_jobid IS NOT NULL THEN
    PERFORM cron.unschedule(v_old_jobid);
  END IF;
  PERFORM cron.schedule(
    'retry-pending-internal-edge-jobs-2min',
    '*/2 * * * *',
    $cron$SELECT public.retry_pending_internal_edge_jobs();$cron$
  );
END
$do$;

GRANT EXECUTE ON FUNCTION public.retry_pending_internal_edge_jobs() TO postgres;
REVOKE ALL ON FUNCTION public.post_internal_edge_job(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.retry_pending_internal_edge_jobs() FROM PUBLIC, anon, authenticated;
