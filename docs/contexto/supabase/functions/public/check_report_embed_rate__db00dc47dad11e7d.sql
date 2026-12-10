CREATE OR REPLACE FUNCTION public.check_report_embed_rate(_token_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_limit  integer;
  v_window integer;
  v_usado  integer;
BEGIN
  SELECT t.rate_limit_per_minute, t.rate_limit_window_seconds
    INTO v_limit, v_window
  FROM public.report_embed_tokens t
  WHERE t.id = _token_id
  FOR UPDATE;

  IF NOT FOUND THEN RETURN false; END IF;

  -- Limpeza oportunista: o que passou de 10 janelas não serve mais.
  DELETE FROM public.report_embed_rate r
  WHERE r.token_id = _token_id
    AND r.hit_at < now() - make_interval(secs => v_window * 10);

  SELECT count(*) INTO v_usado
  FROM public.report_embed_rate r
  WHERE r.token_id = _token_id
    AND r.hit_at > now() - make_interval(secs => v_window);

  IF v_usado >= v_limit THEN
    RETURN false;
  END IF;

  INSERT INTO public.report_embed_rate (token_id) VALUES (_token_id);
  RETURN true;
END;
$function$
