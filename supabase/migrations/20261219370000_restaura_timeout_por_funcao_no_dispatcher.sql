-- ============================================================================
-- Devolve o timeout por funcao ao dispatcher de jobs internos.
--
-- CAUSA (regressao medida pelo gate SQL Suites em 12/12/2026)
-- A migration 20261219310000_restaura_retry_do_trigger_internal_edge_job
-- recriou public.post_internal_edge_job copiando o corpo de
-- 20261124130000_reconcilia_retry_edge_jobs.sql, que e anterior a
-- 20261124160000_timeout_por_funcao_no_dispatcher.sql. Com isso a linha
--   timeout_milliseconds := public.internal_edge_job_timeout_ms(p_function_name)
-- foi perdida: o net.http_post voltou ao default de 5 s e as quatro funcoes
-- que sofrem timeout_dns em producao (cron-failure-alerter, wal-health-alert,
-- send-alert-notifications, access-denied-alerts) voltam a estourar antes de
-- completar o handshake. A funcao de apoio internal_edge_job_timeout_ms
-- continua existindo e correta — so deixou de ser chamada, o que deixa o bug
-- ativo com aparencia de corrigido.
--
-- O QUE ESTA MIGRATION FAZ
-- CREATE OR REPLACE de post_internal_edge_job identica a 20261219310000
-- (retry/bookkeeping preservados, nao reescritos) com a unica diferenca de
-- passar timeout_milliseconds ao net.http_post, como em 20261124160000.
--
-- RISCO
-- Nenhuma mudanca de tabela, coluna, policy ou cron. Semantica identica para
-- as funcoes que o helper mapeia em 5000 ms; ganho de margem para as quatro
-- mapeadas em 60000 ms.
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
    body := jsonb_build_object('scheduled_at', now()),
    timeout_milliseconds := public.internal_edge_job_timeout_ms(p_function_name)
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

REVOKE ALL ON FUNCTION public.post_internal_edge_job(text, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.post_internal_edge_job(text, integer, integer) FROM anon;
REVOKE ALL ON FUNCTION public.post_internal_edge_job(text, integer, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.post_internal_edge_job(text, integer, integer) TO service_role;