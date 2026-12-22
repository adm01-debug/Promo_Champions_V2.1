CREATE OR REPLACE FUNCTION public.gerar_codigo_sms_mfa()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_phone text;
  v_tem_canal boolean;
  v_ultimo timestamptz;
  v_code text;
BEGIN
  SELECT phone_number INTO v_phone
    FROM user_mfa_settings
   WHERE user_id = auth.uid();

  IF v_phone IS NULL OR btrim(v_phone) = '' THEN
    RETURN jsonb_build_object('status', 'telefone_ausente');
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM channel_credentials cc
     WHERE cc.owner_id = auth.uid()
       AND cc.provider = 'twilio'
       AND cc.enabled = true
  ) INTO v_tem_canal;

  -- Sem canal de SMS nao ha envio possivel: devolve estado real em vez de
  -- gravar um codigo que nunca chegara.
  IF NOT v_tem_canal THEN
    RETURN jsonb_build_object('status', 'sem_canal_sms');
  END IF;

  SELECT created_at INTO v_ultimo
    FROM sms_verification_codes
   WHERE user_id = auth.uid()
   ORDER BY created_at DESC
   LIMIT 1;

  IF v_ultimo IS NOT NULL AND v_ultimo > now() - interval '60 seconds' THEN
    RETURN jsonb_build_object(
      'status', 'aguarde',
      'retry_after_seconds',
      ceil(60 - extract(epoch FROM (now() - v_ultimo)))::integer
    );
  END IF;

  v_code := lpad(floor(random() * 1000000)::text, 6, '0');

  INSERT INTO sms_verification_codes (user_id, phone_number, code, expires_at)
  VALUES (auth.uid(), v_phone, v_code, now() + interval '10 minutes');

  RETURN jsonb_build_object(
    'status', 'enviado',
    'phone_number', v_phone,
    'code', v_code
  );
END;
$function$
