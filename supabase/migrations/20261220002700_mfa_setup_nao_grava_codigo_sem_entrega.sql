-- D001: o codigo do MFA por SMS nunca saia do servidor.
--
-- `setup_sms_mfa` gravava um codigo em `sms_verification_codes` e parava ali
-- ("In production: send SMS via Twilio/etc with v_code"). A entrega real vive em
-- `mfa-sms-code` -> `gerar_codigo_sms_mfa`, que recusa gerar outro codigo nos 60
-- segundos seguintes ao ultimo. Como o setup acabara de gravar um, a function
-- respondia sempre `aguarde` e o SMS nunca era enviado.
--
-- Aqui o setup volta a fazer so o que lhe cabe: gravar o telefone. O codigo e
-- gerado e entregue por um unico caminho (`gerar_codigo_sms_mfa`), que ja
-- valida canal, telefone e intervalo de reenvio.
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
$function$;

COMMENT ON FUNCTION public.setup_sms_mfa(text) IS
  'Grava o telefone do MFA por SMS. Nao gera codigo: a geracao e a entrega ficam em gerar_codigo_sms_mfa/mfa-sms-code (D001).';
