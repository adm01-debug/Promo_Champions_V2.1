-- Reconciliação retroativa de migration já aplicada em produção.
--
-- Ledger: supabase_migrations.schema_migrations tem a versão
-- 20261220000800 ("alerter_de_error_logs") registrada, mas a coluna
-- `statements` está NULL para essa versão — não há DDL textual original
-- para recuperar. Este arquivo documenta, via introspecção direta do
-- catálogo ao vivo (information_schema.columns, pg_constraint, pg_indexes,
-- pg_policy, pg_proc + pg_get_functiondef, proacl), o estado atual dos
-- objetos do alerter de error_logs, confirmado em 2026-12-13.
--
-- Tabela public.error_logs já existia antes desta versão (criada em
-- migrations anteriores do repo) — não é recriada aqui.

-- Tabela de dedupe: marca quais error_logs já geraram alerta e quantos
-- admins foram notificados, para o cron/edge function não duplicar aviso.
CREATE TABLE IF NOT EXISTS public.error_log_alerts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  error_log_id uuid NOT NULL,
  severity text,
  category text,
  component text,
  notified_admin_count integer NOT NULL DEFAULT 0,
  alerted_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT error_log_alerts_pkey PRIMARY KEY (id),
  CONSTRAINT error_log_alerts_error_log_id_fkey FOREIGN KEY (error_log_id)
    REFERENCES public.error_logs(id) ON DELETE CASCADE,
  CONSTRAINT error_log_alerts_error_log_id_key UNIQUE (error_log_id)
);

ALTER TABLE public.error_log_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view error log alerts" ON public.error_log_alerts;
CREATE POLICY "Admins can view error log alerts"
  ON public.error_log_alerts
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Grants mínimos: authenticated recebe GRANT na tabela, mas RLS acima só
-- libera SELECT para admin (sem policy de insert/update/delete para
-- authenticated, o acesso de escrita fica bloqueado por padrão do RLS).
-- Igual ao padrão já usado em csp_violation_reports/error_logs no repo.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.error_log_alerts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.error_log_alerts TO service_role;

-- RPC usada pelo cron/edge function (service_role) para buscar error_logs
-- recentes que ainda não geraram alerta.
CREATE OR REPLACE FUNCTION public.fn_admin_get_new_error_logs(_since_minutes integer DEFAULT 60)
 RETURNS TABLE(id uuid, message text, severity text, category text, component text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

-- RPC usada pelo cron/edge function (service_role) para marcar os
-- error_logs como já alertados, evitando reenvio.
CREATE OR REPLACE FUNCTION public.fn_admin_mark_error_logs_alerted(_error_log_ids uuid[], _notified_admin_count integer DEFAULT 0)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

-- Grants mínimos: só service_role chama estas RPCs (confirmado via proacl
-- ao vivo: só postgres e service_role tinham EXECUTE, PUBLIC sem acesso).
REVOKE ALL ON FUNCTION public.fn_admin_get_new_error_logs(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_admin_mark_error_logs_alerted(uuid[], integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_admin_get_new_error_logs(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_mark_error_logs_alerted(uuid[], integer) TO service_role;
