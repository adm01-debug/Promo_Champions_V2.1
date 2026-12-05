CREATE OR REPLACE FUNCTION public.mfa_sms_status()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_phone text;
  v_enabled boolean;
  v_tem_canal boolean;
  v_ultimo timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthorized' USING ERRCODE = '42501';
  END IF;

  SELECT phone_number, coalesce(sms_enabled, false)
    INTO v_phone, v_enabled
    FROM user_mfa_settings
   WHERE user_id = v_uid;

  SELECT EXISTS (
    SELECT 1
      FROM channel_credentials cc
     WHERE cc.owner_id = v_uid
       AND cc.provider = 'twilio'
       AND cc.enabled = true
  ) INTO v_tem_canal;

  SELECT created_at INTO v_ultimo
    FROM sms_verification_codes
   WHERE user_id = v_uid
   ORDER BY created_at DESC
   LIMIT 1;

  -- Reenvio so depois de 60s; antes disso a UI mostra a contagem.
  RETURN jsonb_build_object(
    'sms_enabled', v_enabled,
    'phone_number', v_phone,
    'channel_ready', v_tem_canal,
    'retry_after_seconds', greatest(
      0,
      ceil(coalesce(
        60 - extract(epoch FROM (now() - v_ultimo)),
        0
      ))::integer
    )
  );
END;
$function$
