CREATE OR REPLACE FUNCTION public.create_winloss_webhook_subscription(p_url text, p_events text[])
 RETURNS TABLE(id uuid, secret text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_secret text;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF NOT has_role(v_uid, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Apenas administradores podem criar webhooks.' USING ERRCODE = '42501';
  END IF;

  IF p_url IS NULL OR p_url !~ '^https?://' THEN
    RAISE EXCEPTION 'URL inválida.' USING ERRCODE = '22023';
  END IF;

  -- segredo CSPRNG (gen_random_bytes via pgcrypto), 32 bytes em hex = 64 chars
  v_secret := encode(gen_random_bytes(32), 'hex');

  INSERT INTO public.winloss_webhook_subscriptions (url, events, secret, created_by)
  VALUES (
    p_url,
    coalesce(p_events, ARRAY['critical_pattern', 'anomaly', 'perf_drop']),
    v_secret,
    v_uid
  )
  RETURNING winloss_webhook_subscriptions.id INTO v_id;

  RETURN QUERY SELECT v_id, v_secret;
END;
$function$
