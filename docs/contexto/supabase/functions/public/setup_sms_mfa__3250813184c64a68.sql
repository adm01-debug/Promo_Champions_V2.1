CREATE OR REPLACE FUNCTION public.setup_sms_mfa(p_phone text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'setup_sms_mfa exige usuario autenticado';
  END IF;

  IF p_phone IS NULL OR btrim(p_phone) = '' THEN
    RAISE EXCEPTION 'setup_sms_mfa exige telefone';
  END IF;

  INSERT INTO user_mfa_settings (user_id, phone_number, sms_enabled, preferred_method)
  VALUES (auth.uid(), btrim(p_phone), false, 'sms')
  ON CONFLICT (user_id) DO UPDATE SET
    phone_number = btrim(p_phone),
    sms_enabled = false,
    updated_at = now();

  RETURN true;
END;
$function$
