-- Conectar um canal (WhatsApp/SMS) com credencial falhava sempre: "Erro ao conectar".
--
-- A chave do segredo era `channel_credentials:<id>:<campo>`, e o separador ":" quebra em dois pontos:
--   1. integration_secret_refs_secret_ref_check (20261013153000) aceita um ":" so, o do esquema
--      (`internal:` ou `env:`). O cadastro inteiro era recusado.
--   2. `_shared/secret-refs.ts` separa a referencia por ":" e leria so `channel_credentials`, sem o id.
--      Mesmo gravada, a credencial nao seria achada no envio.
-- Medido em producao em 31/12/2026: 0 linhas em channel_credentials, integration_secret_refs e nas
-- chaves do cofre. Nao ha dado para converter.
--
-- Muda so o separador, para ".", que a trava e o leitor ja aceitam; a trava continua igual. A limpeza ao
-- excluir o canal acompanha. Corpo restante identico ao de 20270378000000 e 20261220002100; as
-- permissoes ficam, porque CREATE OR REPLACE nao mexe nelas.
BEGIN;
SET LOCAL lock_timeout = '5s';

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
    VALUES ('channel_credentials.' || v_id::text || '.' || v_key, v_value)
    ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_at = now();

    INSERT INTO public.integration_secret_refs (credential_id, owner_id, key, secret_ref)
    VALUES (
      v_id, v_owner, v_key,
      'internal:channel_credentials.' || v_id::text || '.' || v_key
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
  WHERE key LIKE 'channel_credentials.' || OLD.id::text || '.%';
  RETURN OLD;
END;
$function$;

COMMIT;
