CREATE OR REPLACE FUNCTION public.update_user_mfa_settings(p_totp_enabled boolean DEFAULT NULL::boolean, p_sms_enabled boolean DEFAULT NULL::boolean, p_preferred_method text DEFAULT NULL::text, p_totp_secret text DEFAULT NULL::text, p_backup_codes text[] DEFAULT NULL::text[])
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
$function$
