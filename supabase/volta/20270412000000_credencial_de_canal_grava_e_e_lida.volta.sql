-- Desfazer de 20270412000000_credencial_de_canal_grava_e_e_lida.sql
--
-- Devolve o separador ":". O cadastro de canal volta a falhar. Se ja houver canal cadastrado, exclua-o
-- antes: a limpeza antiga nao acha a chave nova e o segredo ficaria no cofre.
BEGIN;

CREATE OR REPLACE FUNCTION public.create_channel_credential(
  p_channel text,
  p_provider text,
  p_label text,
  p_from_number text,
  p_secrets jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_owner uuid := auth.uid();
  v_id    uuid;
  v_key   text;
  v_value text;
BEGIN
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_secrets IS NULL
     OR jsonb_typeof(p_secrets) <> 'object'
     OR p_secrets = '{}'::jsonb THEN
    RAISE EXCEPTION 'p_secrets precisa ser um objeto com ao menos um campo'
      USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.channel_credentials
    (owner_id, channel, provider, label, from_number, credentials, enabled)
  VALUES
    (v_owner, p_channel, p_provider, p_label, p_from_number, '{}'::jsonb, true)
  RETURNING id INTO v_id;

  FOR v_key, v_value IN SELECT key, value FROM jsonb_each_text(p_secrets) LOOP
    CONTINUE WHEN v_value IS NULL OR v_value = '';

    INSERT INTO public._internal_secrets (key, value)
    VALUES ('channel_credentials:' || v_id::text || ':' || v_key, v_value)
    ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_at = now();

    INSERT INTO public.integration_secret_refs (credential_id, owner_id, key, secret_ref)
    VALUES (
      v_id, v_owner, v_key,
      'internal:channel_credentials:' || v_id::text || ':' || v_key
    )
    ON CONFLICT (credential_id, key) DO UPDATE
      SET secret_ref = EXCLUDED.secret_ref, updated_at = now();
  END LOOP;

  RETURN v_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.channel_credentials_limpa_segredos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public._internal_secrets
  WHERE key LIKE 'channel_credentials:' || OLD.id::text || ':%';
  RETURN OLD;
END;
$function$;

COMMIT;
