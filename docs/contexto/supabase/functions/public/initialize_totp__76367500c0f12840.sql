CREATE OR REPLACE FUNCTION public.initialize_totp(p_email text)
 RETURNS TABLE(qr_url text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_secret text := '';
  v_chars constant text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  v_bytes bytea;
  v_i integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_mfa_settings
    WHERE user_id = v_uid AND migrated_to_native_mfa
  ) THEN
    RAISE EXCEPTION 'Usuário já usa o MFA nativo; configure o autenticador pelo MFA nativo.'
      USING ERRCODE = 'P0001';
  END IF;

  -- o e-mail do QR é o do usuário logado, nunca o texto recebido
  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;
  v_email := coalesce(v_email, p_email);

  v_bytes := gen_random_bytes(32);
  FOR v_i IN 0..31 LOOP
    v_secret := v_secret || substr(v_chars, (get_byte(v_bytes, v_i) % 32) + 1, 1);
  END LOOP;

  INSERT INTO public.user_mfa_settings (user_id, totp_secret, totp_enabled, preferred_method)
  VALUES (v_uid, v_secret, false, 'totp')
  ON CONFLICT (user_id) DO UPDATE SET
    totp_secret = v_secret,
    totp_enabled = false,
    updated_at = now();

  RETURN QUERY SELECT
    'otpauth://totp/SalesArena:' || v_email || '?secret=' || v_secret
      || '&issuer=SalesArena&algorithm=SHA1&digits=6&period=30';
END;
$function$
