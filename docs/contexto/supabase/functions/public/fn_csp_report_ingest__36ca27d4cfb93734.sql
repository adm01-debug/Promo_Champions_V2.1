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
$function$
