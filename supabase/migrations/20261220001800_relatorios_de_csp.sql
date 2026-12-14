-- Reconciliação retroativa de migration já aplicada em produção.
--
-- Ledger: supabase_migrations.schema_migrations tem a versão
-- 20261220001800 ("relatorios_de_csp") registrada, mas a coluna `statements`
-- está NULL para essa versão — não há DDL textual original para recuperar.
-- Este arquivo documenta, via introspecção direta do catálogo ao vivo
-- (information_schema.columns, pg_constraint, pg_indexes, pg_policy,
-- pg_proc + pg_get_functiondef, proacl), o estado atual dos objetos de
-- relatório de violação de CSP (Content-Security-Policy), confirmado em
-- 2026-12-13.

-- Um relatório por violação única (fingerprint), com contador de
-- ocorrências em vez de uma linha por report recebido do navegador.
CREATE TABLE IF NOT EXISTS public.csp_violation_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  fingerprint text NOT NULL,
  page_url text NOT NULL,
  document_uri text,
  blocked_uri text,
  violated_directive text,
  effective_directive text,
  disposition text,
  source_file text,
  line_number integer,
  sample text,
  user_agent text,
  occurrences integer NOT NULL DEFAULT 1,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT csp_violation_reports_pkey PRIMARY KEY (id),
  CONSTRAINT csp_violation_reports_fingerprint_key UNIQUE (fingerprint),
  CONSTRAINT csp_violation_reports_occurrences_positivas CHECK (occurrences > 0),
  CONSTRAINT csp_violation_reports_page_url_preenchida CHECK (length(btrim(page_url)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_csp_violation_reports_last_seen
  ON public.csp_violation_reports USING btree (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_csp_violation_reports_directive
  ON public.csp_violation_reports USING btree (effective_directive);

ALTER TABLE public.csp_violation_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins leem relatorios de csp" ON public.csp_violation_reports;
CREATE POLICY "Admins leem relatorios de csp"
  ON public.csp_violation_reports
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Grants mínimos: authenticated recebe GRANT na tabela, mas RLS acima só
-- libera SELECT para admin; ingestão e purge passam pelas RPCs abaixo.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.csp_violation_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.csp_violation_reports TO service_role;

-- Ingestão de report CSP (chamada pela edge function que recebe o
-- report-uri do navegador). Faz upsert por fingerprint, incrementando
-- occurrences em vez de duplicar linha.
CREATE OR REPLACE FUNCTION public.fn_csp_report_ingest(p_payload jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _id UUID;
  _fingerprint TEXT := NULLIF(btrim(COALESCE(p_payload->>'fingerprint', '')), '');
  _page_url TEXT := NULLIF(btrim(COALESCE(p_payload->>'page_url', '')), '');
BEGIN
  -- So a edge function grava. `has_role` exige `_user_id = auth.uid()` e
  -- auth.uid() e NULL nesse contexto, por isso a primeira condicao e explicita.
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  IF _fingerprint IS NULL OR _page_url IS NULL THEN
    RAISE EXCEPTION 'fingerprint e page_url sao obrigatorios' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.csp_violation_reports (
    fingerprint, page_url, document_uri, blocked_uri, violated_directive,
    effective_directive, disposition, source_file, line_number, sample, user_agent
  )
  VALUES (
    _fingerprint,
    _page_url,
    NULLIF(btrim(COALESCE(p_payload->>'document_uri', '')), ''),
    NULLIF(btrim(COALESCE(p_payload->>'blocked_uri', '')), ''),
    NULLIF(btrim(COALESCE(p_payload->>'violated_directive', '')), ''),
    NULLIF(btrim(COALESCE(p_payload->>'effective_directive', '')), ''),
    NULLIF(btrim(COALESCE(p_payload->>'disposition', '')), ''),
    NULLIF(btrim(COALESCE(p_payload->>'source_file', '')), ''),
    CASE
      WHEN (p_payload->>'line_number') ~ '^\d+$' THEN (p_payload->>'line_number')::INTEGER
      ELSE NULL
    END,
    NULLIF(btrim(COALESCE(p_payload->>'sample', '')), ''),
    NULLIF(btrim(COALESCE(p_payload->>'user_agent', '')), '')
  )
  ON CONFLICT (fingerprint) DO UPDATE SET
    occurrences = public.csp_violation_reports.occurrences + 1,
    last_seen_at = now(),
    user_agent = COALESCE(EXCLUDED.user_agent, public.csp_violation_reports.user_agent),
    source_file = COALESCE(EXCLUDED.source_file, public.csp_violation_reports.source_file),
    line_number = COALESCE(EXCLUDED.line_number, public.csp_violation_reports.line_number)
  RETURNING id INTO _id;

  RETURN _id;
END;
$function$;

-- Leitura para o painel admin (dashboard de segurança).
CREATE OR REPLACE FUNCTION public.fn_admin_csp_violations(_limit integer DEFAULT 100, _since timestamp with time zone DEFAULT (now() - '30 days'::interval))
 RETURNS TABLE(id uuid, page_url text, effective_directive text, blocked_uri text, source_file text, occurrences integer, first_seen_at timestamp with time zone, last_seen_at timestamp with time zone, sample text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT r.id,
         r.page_url,
         r.effective_directive,
         r.blocked_uri,
         r.source_file,
         r.occurrences,
         r.first_seen_at,
         r.last_seen_at,
         r.sample
  FROM public.csp_violation_reports r
  WHERE r.last_seen_at >= COALESCE(_since, now() - INTERVAL '30 days')
  ORDER BY r.occurrences DESC, r.last_seen_at DESC
  LIMIT GREATEST(COALESCE(_limit, 100), 1);
END;
$function$;

-- Purge de reports antigos (retenção), chamada por cron/admin.
CREATE OR REPLACE FUNCTION public.fn_csp_reports_purge(_dias integer DEFAULT 90)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _removidas INTEGER;
BEGIN
  IF COALESCE(auth.role(), 'anon') IS DISTINCT FROM 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.csp_violation_reports
  WHERE last_seen_at < now() - make_interval(days => GREATEST(COALESCE(_dias, 90), 1));

  GET DIAGNOSTICS _removidas = ROW_COUNT;
  RETURN _removidas;
END;
$function$;

-- Grants mínimos confirmados via proacl ao vivo:
-- fn_admin_csp_violations: authenticated + service_role (chamada direto do painel admin).
-- fn_csp_report_ingest / fn_csp_reports_purge: só service_role (edge function / cron).
REVOKE ALL ON FUNCTION public.fn_csp_report_ingest(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_admin_csp_violations(integer, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_csp_reports_purge(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_csp_report_ingest(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_csp_violations(integer, timestamptz) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_csp_reports_purge(integer) TO service_role;
