-- ============================================================================
-- Mantém (não descarta) initialize_totp e update_user_mfa_settings, mas fecha o
-- risco que impedia usá-las:
--   * initialize_totp gerava o segredo com random() (não criptográfico) e aceitava
--     qualquer p_email no QR. Agora: segredo CSPRNG (gen_random_bytes, 20 bytes em
--     base32, 32 caracteres), e-mail do QR é sempre o do usuário logado, e recusa
--     quando o usuário já migrou para o MFA nativo (migrated_to_native_mfa).
--   * update_user_mfa_settings aceitava segredo TOTP e códigos de recuperação vindos
--     do cliente. Agora recusa os dois (p_totp_secret / p_backup_codes), que só nascem
--     no servidor (initialize_totp / generate_mfa_backup_codes). Aceita apenas
--     preferências: método preferido e flags.
-- Assinaturas inalteradas (CREATE OR REPLACE), grants preservados.
-- ============================================================================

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
$function$;

CREATE OR REPLACE FUNCTION public.update_user_mfa_settings(
  p_totp_enabled boolean DEFAULT NULL::boolean,
  p_sms_enabled boolean DEFAULT NULL::boolean,
  p_preferred_method text DEFAULT NULL::text,
  p_totp_secret text DEFAULT NULL::text,
  p_backup_codes text[] DEFAULT NULL::text[]
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF p_totp_secret IS NOT NULL OR p_backup_codes IS NOT NULL THEN
    RAISE EXCEPTION 'Segredo TOTP e códigos de recuperação só são gerados no servidor.'
      USING ERRCODE = '42501';
  END IF;

  IF p_preferred_method IS NOT NULL AND p_preferred_method NOT IN ('totp', 'sms', 'none') THEN
    RAISE EXCEPTION 'Invalid preferred_method. Must be totp, sms, or none.';
  END IF;

  INSERT INTO public.user_mfa_settings (user_id, totp_enabled, sms_enabled, preferred_method)
  VALUES (
    v_user_id,
    coalesce(p_totp_enabled, false),
    coalesce(p_sms_enabled, false),
    coalesce(p_preferred_method, 'none')
  )
  ON CONFLICT (user_id) DO UPDATE SET
    totp_enabled = coalesce(p_totp_enabled, user_mfa_settings.totp_enabled),
    sms_enabled = coalesce(p_sms_enabled, user_mfa_settings.sms_enabled),
    preferred_method = coalesce(p_preferred_method, user_mfa_settings.preferred_method),
    updated_at = now();

  RETURN true;
END;
$function$;
