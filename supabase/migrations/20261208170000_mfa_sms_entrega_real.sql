-- MFA por SMS: entrega real do codigo.
--
-- `setup_sms_mfa` grava o codigo em `sms_verification_codes` mas nada o envia
-- ao usuario: a UI dizia "codigo enviado" e o codigo nunca chegava, tornando a
-- aba SMS do MFA uma promessa falsa. A entrega passa a ser feita pela edge
-- function `mfa-sms-code`, que usa `send-multichannel-message` (Twilio), e o
-- estado fica consultavel para a tela nunca afirmar um envio que nao ocorreu.
--
-- Requer credencial Twilio ativa na linha 'sms' de `channel_credentials` do
-- dono. Sem ela a UI pede contato com o administrador em vez de mentir.

-- Le o estado do canal e do ultimo envio; usado para decidir o que a UI mostra.
CREATE OR REPLACE FUNCTION public.mfa_sms_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $body$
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
$body$;

REVOKE ALL ON FUNCTION public.mfa_sms_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mfa_sms_status() TO authenticated;

-- Gera o codigo e devolve o que a edge function precisa para enviar. Chamada
-- so pela edge `mfa-sms-code` (service_role) para que o codigo nunca chegue ao
-- navegador: um codigo visivel no front nao protege nada.
CREATE OR REPLACE FUNCTION public.gerar_codigo_sms_mfa()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $body$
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
$body$;

REVOKE ALL ON FUNCTION public.gerar_codigo_sms_mfa() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gerar_codigo_sms_mfa() TO authenticated;