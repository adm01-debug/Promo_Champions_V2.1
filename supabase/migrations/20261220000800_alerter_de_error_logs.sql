-- Etapa 151 — `error_logs` tem quem grave e agora tem quem leia.
--
-- Antes: src/lib/errorTracking.ts inseria em `error_logs` e nenhum processo
-- consultava a tabela. O usuário via "a equipe já foi notificada" e ninguém
-- era notificado. Esta migration fecha o lado do banco:
--   1. `error_log_alerts` — dedupe do que já virou alerta.
--   2. `fn_admin_get_new_error_logs` — o que chegou na janela e nunca foi alertado.
--   3. `fn_admin_mark_error_logs_alerted` — fecha o ciclo depois da notificação.
--   4. allowlist + cron de `error-log-alerter` a cada 10 min.
--
-- Autenticação das RPCs: o chamador é a edge function (service_role). `has_role`
-- já libera service_role explicitamente (20261005160000_restrict_role_helpers_to_self),
-- então a checagem abaixo não bloqueia o cron e impede uso por usuário comum.

-- 1. Dedupe ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.error_log_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  error_log_id UUID NOT NULL REFERENCES public.error_logs(id) ON DELETE CASCADE,
  severity TEXT,
  category TEXT,
  component TEXT,
  notified_admin_count INTEGER NOT NULL DEFAULT 0,
  alerted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT error_log_alerts_error_log_id_key UNIQUE (error_log_id)
);

CREATE INDEX IF NOT EXISTS idx_error_log_alerts_alerted_at
  ON public.error_log_alerts (alerted_at DESC);

-- `error_logs` só é consultada por janela de tempo; sem índice o cron faz seq scan.
CREATE INDEX IF NOT EXISTS idx_error_logs_created_at
  ON public.error_logs (created_at DESC);

GRANT SELECT ON public.error_log_alerts TO authenticated;
GRANT ALL ON public.error_log_alerts TO service_role;

ALTER TABLE public.error_log_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view error log alerts" ON public.error_log_alerts;
CREATE POLICY "Admins can view error log alerts"
  ON public.error_log_alerts
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 2. Leitura ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_admin_get_new_error_logs(_since_minutes INTEGER DEFAULT 60)
RETURNS TABLE (
  id UUID,
  message TEXT,
  severity TEXT,
  category TEXT,
  component TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- `has_role` (versão de 20261005160000) exige `_user_id = auth.uid()`, e
  -- `auth.uid()` é NULL quando quem chama é service_role (edge function). Sem a
  -- primeira condição a RPC passa a negar acesso ao próprio cron no instante em
  -- que aquela migration for aplicada — por isso a guarda explícita aqui.
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied';
  END IF;

  RETURN QUERY
  SELECT e.id,
         e.message,
         e.severity,
         e.category,
         e.component,
         e.created_at
  FROM public.error_logs e
  WHERE e.created_at > now() - make_interval(mins => _since_minutes)
    AND NOT EXISTS (
      SELECT 1 FROM public.error_log_alerts a WHERE a.error_log_id = e.id
    )
  ORDER BY e.created_at DESC
  LIMIT 1000;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_admin_get_new_error_logs(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_admin_get_new_error_logs(INTEGER) TO service_role;

-- 3. Marcação ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_admin_mark_error_logs_alerted(
  _error_log_ids UUID[],
  _notified_admin_count INTEGER DEFAULT 0
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _marked INTEGER;
BEGIN
  -- `has_role` (versão de 20261005160000) exige `_user_id = auth.uid()`, e
  -- `auth.uid()` é NULL quando quem chama é service_role (edge function). Sem a
  -- primeira condição a RPC passa a negar acesso ao próprio cron no instante em
  -- que aquela migration for aplicada — por isso a guarda explícita aqui.
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied';
  END IF;
  IF _error_log_ids IS NULL OR array_length(_error_log_ids, 1) IS NULL THEN
    RETURN 0;
  END IF;

  INSERT INTO public.error_log_alerts (error_log_id, severity, category, component, notified_admin_count)
  SELECT e.id, e.severity, e.category, e.component, GREATEST(COALESCE(_notified_admin_count, 0), 0)
  FROM public.error_logs e
  WHERE e.id = ANY(_error_log_ids)
  ON CONFLICT (error_log_id) DO NOTHING;

  GET DIAGNOSTICS _marked = ROW_COUNT;
  RETURN _marked;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_admin_mark_error_logs_alerted(UUID[], INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_admin_mark_error_logs_alerted(UUID[], INTEGER) TO service_role;

-- 4. Correção do alerter vizinho ---------------------------------------------
-- `cron-failure-alerter` chama esta RPC com service_role. A guarda original
-- `has_role(auth.uid(),'admin')` devolve FALSE nesse contexto na versão vigente
-- de `has_role` (20261005160000_restrict_role_helpers_to_self) — provado em
-- Postgres descartável. Produção ainda responde `[]` porque aquela migration não
-- foi aplicada; aplicada sem esta correção, o job passaria a falhar todo tick.
CREATE OR REPLACE FUNCTION public.fn_admin_get_new_cron_failures(_since_minutes INTEGER DEFAULT 30)
RETURNS TABLE (
  jobid BIGINT,
  jobname TEXT,
  status TEXT,
  return_message TEXT,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, cron
AS $$
BEGIN
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied';
  END IF;

  RETURN QUERY
  SELECT jrd.jobid,
         j.jobname,
         jrd.status,
         jrd.return_message,
         jrd.start_time,
         jrd.end_time
  FROM cron.job_run_details jrd
  LEFT JOIN cron.job j ON j.jobid = jrd.jobid
  WHERE jrd.status <> 'succeeded'
    AND jrd.start_time > now() - make_interval(mins => _since_minutes)
    AND NOT EXISTS (
      SELECT 1 FROM public.cron_failure_alerts a
      WHERE a.jobid = jrd.jobid AND a.start_time = jrd.start_time
    )
  ORDER BY jrd.start_time DESC
  LIMIT 200;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_admin_get_new_cron_failures(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_admin_get_new_cron_failures(INTEGER) TO service_role;

-- 5. Agendamento ------------------------------------------------------------
-- trigger_internal_edge_job valida o nome contra esta tabela (não contra array
-- hardcoded), então incluir aqui é o que autoriza o cron.
INSERT INTO public.internal_edge_job_allowlist (function_name, note)
VALUES ('error-log-alerter', 'Etapa 151: lê error_logs e escala erros críticos aos admins')
ON CONFLICT (function_name) DO NOTHING;

DO $$
BEGIN
  PERFORM cron.unschedule('error-log-alerter-10min')
  WHERE EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'error-log-alerter-10min'
  );
  PERFORM cron.schedule(
    'error-log-alerter-10min',
    '*/10 * * * *',
    'SELECT public.trigger_internal_edge_job(''error-log-alerter'');'
  );
END;
$$;