-- Etapa 35 do plano de QA (docs/qa/04-PLANO.md) — metade 2.
--
-- A metade 1 já está no repo e em produção: `vercel.json` serve a política
-- completa em `Content-Security-Policy-Report-Only` (default-src 'self';
-- script-src 'self'; worker-src 'self' blob:; frame-ancestors 'self'; …) tanto em
-- `/(.*)` quanto em `/embed/(.*)`. Confirmado por header real em
-- https://promo-champions-v2-1.vercel.app.
--
-- O que faltava: a política observa e não bloqueia, mas sem `report-uri` /
-- `Reporting-Endpoints` o browser descarta cada violação — não existe um único
-- registro histórico de quais diretivas quebrariam a aplicação se a CSP fosse
-- promovida para bloqueante. Esta migration cria o destino desses relatórios e a
-- edge function `csp-report` (supabase/functions/csp-report/index.ts) faz a
-- ingestão.
--
-- Agrupamento por `fingerprint` (página + diretiva + destino + arquivo de origem)
-- é a defesa contra flood: um cliente em loop incrementa `occurrences` da mesma
-- linha em vez de criar dado novo. `page_url` é gravada sem query string e sem
-- fragmento pela própria function, mantendo a cardinalidade limitada ao conjunto
-- de telas.

-- 1. Tabela ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.csp_violation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fingerprint TEXT NOT NULL UNIQUE,
  page_url TEXT NOT NULL,
  document_uri TEXT,
  blocked_uri TEXT,
  violated_directive TEXT,
  effective_directive TEXT,
  disposition TEXT,
  source_file TEXT,
  line_number INTEGER,
  sample TEXT,
  user_agent TEXT,
  occurrences INTEGER NOT NULL DEFAULT 1,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT csp_violation_reports_occurrences_positivas CHECK (occurrences > 0),
  CONSTRAINT csp_violation_reports_page_url_preenchida CHECK (length(btrim(page_url)) > 0)
);

COMMENT ON TABLE public.csp_violation_reports IS
  'Relatorios de violacao da CSP em modo Report-Only (etapa 35). Uma linha por fingerprint; occurrences conta repeticoes.';
COMMENT ON COLUMN public.csp_violation_reports.fingerprint IS
  'page_url|directive|blocked_uri|source_file — chave de agrupamento calculada na edge function csp-report.';

CREATE INDEX IF NOT EXISTS idx_csp_violation_reports_last_seen
  ON public.csp_violation_reports (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_csp_violation_reports_directive
  ON public.csp_violation_reports (effective_directive);

-- 2. RLS ---------------------------------------------------------------------
ALTER TABLE public.csp_violation_reports ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.csp_violation_reports FROM anon;
GRANT SELECT ON TABLE public.csp_violation_reports TO authenticated;
GRANT ALL ON TABLE public.csp_violation_reports TO service_role;

DROP POLICY IF EXISTS "Admins leem relatorios de csp" ON public.csp_violation_reports;
CREATE POLICY "Admins leem relatorios de csp"
  ON public.csp_violation_reports
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 3. Ingestao (edge function csp-report, service_role) ------------------------
CREATE OR REPLACE FUNCTION public.fn_csp_report_ingest(p_payload JSONB)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.fn_csp_report_ingest(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_csp_report_ingest(JSONB) TO service_role;

-- 4. Leitura para o painel admin --------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_admin_csp_violations(
  _limit INTEGER DEFAULT 100,
  _since TIMESTAMPTZ DEFAULT now() - INTERVAL '30 days'
)
RETURNS TABLE (
  id UUID,
  page_url TEXT,
  effective_directive TEXT,
  blocked_uri TEXT,
  source_file TEXT,
  occurrences INTEGER,
  first_seen_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  sample TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.fn_admin_csp_violations(INTEGER, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_admin_csp_violations(INTEGER, TIMESTAMPTZ) TO authenticated, service_role;

-- 5. Retencao ---------------------------------------------------------------
-- Sem purge a tabela fica para sempre; 90 dias cobre a janela de decisao de
-- promover a CSP para bloqueante sem acumular historico inutil.
CREATE OR REPLACE FUNCTION public.fn_csp_reports_purge(_dias INTEGER DEFAULT 90)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.fn_csp_reports_purge(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_csp_reports_purge(INTEGER) TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('csp-reports-purge-diario')
    WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'csp-reports-purge-diario');
    PERFORM cron.schedule(
      'csp-reports-purge-diario',
      '20 4 * * *',
      'SELECT public.fn_csp_reports_purge(90);'
    );
  END IF;
END;
$$;
