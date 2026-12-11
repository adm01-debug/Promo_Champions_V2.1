-- ============================================================================
-- Faz os 4 jobs que gravam em maintenance_log também gravar quando falham.
-- Achado: F4300 da auditoria consolidada de 05/12/2026 (itens.csv) —
-- "maintenance_log: 3559 linhas, count(error_message)=0".
--
-- CAUSA
-- As 4 funções abaixo (admin_reset_query_stats, detect_slow_queries,
-- fn_cleanup_webhook_dedupe, purge_old_telemetry) só fazem o INSERT em
-- maintenance_log DEPOIS do trabalho, sem bloco de exceção. Se qualquer
-- coisa no meio falhar (extensão ausente, tabela renomeada, erro de
-- permissão), a transação da função aborta e NENHUMA linha é gravada —
-- nem sucesso, nem falha. Não é só "error_message sempre vazio": uma falha
-- não deixa rastro algum em maintenance_log hoje. O cron (pg_cron) registra
-- a falha em cron.job_run_details, mas quem olha só maintenance_log (painel
-- de saúde operacional) não vê nada.
--
-- public.purge_telemetry_retention() não é alterada: ela nunca escreveu em
-- maintenance_log (não é bug desta etapa, é outra função, possivelmente já
-- substituída por purge_old_telemetry — fora do escopo aqui).
--
-- O QUE MUDA
-- Cada função passa a envolver o trabalho num bloco BEGIN/EXCEPTION: no
-- sucesso, grava 'completed' como antes; na falha, grava 'failed' com
-- error_message = SQLERRM e RETORNA normalmente (ão relança a exceção).
--
-- Por qué não relançar: testei a versão com RE-RAISE primeiro e ela não
-- funciona — PL/pgSQL não tem transação autôroma. Se a função relança a
-- exceção depois do INSERT de falha, o chamador (cron, RPC) recebe erro e
-- a transação inteira do statement aborta, desfazendo TAMBÉM o INSERT que
-- acabou de gravar o 'failed' dentro do bloco EXCEPTION — maintenance_log
-- continua vazio, exatamente o bug que esta migration deveria corrigir
-- (�onfirmado rodando contra Postgres local: 0 linhas gravadas com
-- RE-RAISE, 1 linha 'failed' sem RE-RAISE). Trade-off aceito: pg_cron deixa
-- de marcar a execução como falha em cron.job_run_details, mas
-- maintenance_log — a fonte que o painel de saúde operacional lê — passa a
-- mostrar a falha, que é exatamente o que o achado F4300 pede.
--
-- RISCO
-- Nenhuma mudança de assinatura, tabela ou política. Comportamento de
-- sucesso idêntico. Comportamento de falha: antes, nada em
-- maintenance_log e exceção sobe para o chamador; depois, uma linha
-- 'failed' com a mensagem do erro, sem subir exceção (ver justificativa
-- acima) — quem monitora via cron.job_run_details deixa de ver essas 4
-- falhas ali, mas passa a vê-las em maintenance_log.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_reset_query_stats()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  BEGIN
    PERFORM extensions.pg_stat_statements_reset();
    INSERT INTO public.maintenance_log(job_name, status, completed_at, metadata)
    VALUES ('pg_stat_statements_reset', 'completed', now(),
            jsonb_build_object('reset_by', auth.uid()));
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.maintenance_log(job_name, status, completed_at, error_message, metadata)
    VALUES ('pg_stat_statements_reset', 'failed', now(), SQLERRM,
            jsonb_build_object('reset_by', auth.uid()));
  END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.detect_slow_queries(_mean_ms double precision DEFAULT 500, _min_calls bigint DEFAULT 100)
 RETURNS TABLE(inserted integer, updated integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  ins integer := 0;
  upd integer := 0;
  r record;
  h text;
BEGIN
  IF _mean_ms <= 0 OR _min_calls <= 0 THEN
    RAISE EXCEPTION 'thresholds_must_be_positive' USING ERRCODE = '22023';
  END IF;

  BEGIN
    FOR r IN
      SELECT
        left(pss.query, 500) AS query_text,
        pss.calls,
        pss.total_exec_time,
        pss.mean_exec_time,
        pss.max_exec_time
      FROM extensions.pg_stat_statements AS pss
      JOIN pg_catalog.pg_database AS d
        ON d.oid = pss.dbid
       AND d.datname = current_database()
      WHERE pss.mean_exec_time >= _mean_ms
        AND pss.calls >= _min_calls
        AND pss.query !~* '^(SET |BEGIN|COMMIT|ROLLBACK|SHOW |DEALLOCATE|DISCARD|VACUUM|ANALYZE|LISTEN|NOTIFY)'
        AND pss.query NOT ILIKE '%pg_stat_statements%'
        AND pss.query NOT ILIKE '%pg_catalog.%'
      ORDER BY pss.mean_exec_time DESC
      LIMIT 50
    LOOP
      h := encode(extensions.digest(r.query_text, 'sha1'), 'hex');

      INSERT INTO public.slow_query_alerts(
        query_hash, query_preview, mean_exec_ms, max_exec_ms,
        calls, total_exec_ms, threshold_mean_ms, threshold_min_calls
      )
      VALUES (
        h, r.query_text, r.mean_exec_time, r.max_exec_time,
        r.calls, r.total_exec_time, _mean_ms, _min_calls
      )
      ON CONFLICT (query_hash) WHERE acknowledged_at IS NULL
      DO UPDATE SET
        last_detected_at = now(),
        detection_count = public.slow_query_alerts.detection_count + 1,
        mean_exec_ms = EXCLUDED.mean_exec_ms,
        max_exec_ms = EXCLUDED.max_exec_ms,
        calls = EXCLUDED.calls,
        total_exec_ms = EXCLUDED.total_exec_ms;

      IF FOUND THEN
        IF (
          SELECT detection_count = 1
          FROM public.slow_query_alerts
          WHERE query_hash = h AND acknowledged_at IS NULL
        ) THEN
          ins := ins + 1;
        ELSE
          upd := upd + 1;
        END IF;
      END IF;
    END LOOP;

    INSERT INTO public.maintenance_log(
      job_name, status, completed_at, rows_affected, metadata
    ) VALUES (
      'detect_slow_queries',
      'completed',
      now(),
      ins + upd,
      jsonb_build_object(
        'inserted', ins,
        'updated', upd,
        'threshold_mean_ms', _mean_ms,
        'threshold_min_calls', _min_calls
      )
    );
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.maintenance_log(
      job_name, status, completed_at, error_message, metadata
    ) VALUES (
      'detect_slow_queries',
      'failed',
      now(),
      SQLERRM,
      jsonb_build_object(
        'threshold_mean_ms', _mean_ms,
        'threshold_min_calls', _min_calls
      )
    );
  END;

  inserted := ins;
  updated := upd;
  RETURN NEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_cleanup_webhook_dedupe()
 RETURNS TABLE(deleted_count bigint, oldest_kept timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_deleted bigint;
  v_oldest timestamptz;
  v_started timestamptz := clock_timestamp();
BEGIN
  BEGIN
    WITH deleted AS (
      DELETE FROM public.webhook_inbound_dedupe
      WHERE received_at < (now() - INTERVAL '90 days')
      RETURNING id
    )
    SELECT count(*) INTO v_deleted FROM deleted;

    SELECT min(received_at) INTO v_oldest FROM public.webhook_inbound_dedupe;

    INSERT INTO public.maintenance_log (
      job_name, started_at, completed_at, rows_affected, status, metadata
    ) VALUES (
      'fn_cleanup_webhook_dedupe',
      v_started,
      clock_timestamp(),
      v_deleted,
      'completed',
      jsonb_build_object(
        'oldest_kept', v_oldest,
        'invoked_by', session_user,
        'current_user', current_user,
        'cutoff', (now() - INTERVAL '90 days')
      )
    );
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.maintenance_log (
      job_name, started_at, completed_at, status, error_message, metadata
    ) VALUES (
      'fn_cleanup_webhook_dedupe',
      v_started,
      clock_timestamp(),
      'failed',
      SQLERRM,
      jsonb_build_object(
        'invoked_by', session_user,
        'current_user', current_user,
        'cutoff', (now() - INTERVAL '90 days')
      )
    );
  END;

  RETURN QUERY SELECT v_deleted, v_oldest;
END;
$function$;

CREATE OR REPLACE FUNCTION public.purge_old_telemetry(_retention_days integer DEFAULT 90)
 RETURNS TABLE(table_name text, rows_deleted bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  targets jsonb := '[
    {"t":"web_vitals_samples",       "c":"created_at"},
    {"t":"access_denied_logs",       "c":"created_at"},
    {"t":"page_analytics",           "c":"created_at"},
    {"t":"geo_access_logs",          "c":"created_at"},
    {"t":"rate_limit_logs",          "c":"created_at"},
    {"t":"integration_logs",         "c":"timestamp"},
    {"t":"login_attempts",           "c":"created_at"},
    {"t":"mfa_verification_attempts","c":"created_at"},
    {"t":"bitrix24_sync_logs",       "c":"created_at"},
    {"t":"email_tracking_events",    "c":"created_at"},
    {"t":"duplicate_block_logs",     "c":"created_at"},
    {"t":"quote_sync_inbound_log",   "c":"created_at"},
    {"t":"webhook_inbound_dedupe",   "c":"created_at"},
    {"t":"query_telemetry",          "c":"created_at"},
    {"t":"error_logs",               "c":"created_at"}
  ]'::jsonb;
  rec jsonb;
  n bigint;
  total bigint := 0;
  per_table jsonb := '{}'::jsonb;
  cutoff timestamptz := now() - make_interval(days => _retention_days);
BEGIN
  IF _retention_days < 7 THEN
    RAISE EXCEPTION 'refusing to purge with retention < 7 days (got %)', _retention_days;
  END IF;

  BEGIN
    FOR rec IN SELECT * FROM jsonb_array_elements(targets) LOOP
      EXECUTE format(
        'WITH d AS (DELETE FROM public.%I WHERE %I < $1 RETURNING 1) SELECT count(*) FROM d',
        rec->>'t', rec->>'c'
      ) INTO n USING cutoff;
      table_name := rec->>'t';
      rows_deleted := n;
      total := total + n;
      per_table := per_table || jsonb_build_object(rec->>'t', n);
      RETURN NEXT;
    END LOOP;

    INSERT INTO public.maintenance_log(job_name, status, completed_at, rows_affected, metadata)
    VALUES ('purge_old_telemetry', 'completed', now(), total,
            jsonb_build_object('retention_days', _retention_days,
                               'cutoff', cutoff,
                               'per_table', per_table));
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.maintenance_log(job_name, status, completed_at, error_message, metadata)
    VALUES ('purge_old_telemetry', 'failed', now(), SQLERRM,
            jsonb_build_object('retention_days', _retention_days,
                               'cutoff', cutoff,
                               'per_table_before_failure', per_table));
  END;
END;
$function$;
