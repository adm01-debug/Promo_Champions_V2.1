-- Etapa 094 (achado A-103): a coluna `credentials` de channel_credentials
-- guardava tokens de provedor (Twilio/Meta/Z-API/MessageBird/Evolution) em
-- texto puro, legíveis por qualquer sessão com SELECT na linha — inclusive um
-- gestor lendo a credencial de todos os vendedores. A tabela está vazia, então
-- o momento de fechar o caminho é agora, antes do primeiro provedor conectado.
--
-- O mecanismo seguro já existia e ficou opcional: `_shared/secret-refs.ts`
-- resolve `internal:<chave>` a partir de `_internal_secrets` (RLS deny-all) e
-- `env:<VAR>`, com precedência sobre o jsonb; `integration_secret_refs` guarda
-- só a referência. Nada nunca gravava nesse caminho, porque não havia um jeito
-- de cadastrar um canal pela tela. Esta migration:
--
--   1. tira a coluna `credentials` do alcance de `authenticated`/`anon`
--      (grant por coluna; metadados do canal continuam visíveis);
--   2. cria `create_channel_credential(...)`: cadastra o canal e grava cada
--      campo sensível em `_internal_secrets`, deixando no lugar apenas
--      `internal:<chave>` em `integration_secret_refs` — o token nunca passa
--      pelo jsonb nem volta para o navegador;
--   3. cria um gatilho de exclusão que remove os segredos internos do canal,
--      para o delete continuar limpo em qualquer caminho.
--
-- Compatibilidade: as edge functions leem com service_role (não afetadas pelo
-- grant) e continuam entendendo jsonb legado, então credenciais antigas — se
-- algum dia existirem — seguem funcionando.

REVOKE SELECT ON TABLE public.channel_credentials FROM authenticated, anon;

GRANT SELECT (
  id, owner_id, channel, provider, label, from_number, enabled,
  verified_at, created_at, updated_at
) ON TABLE public.channel_credentials TO authenticated;

CREATE OR REPLACE FUNCTION public.create_channel_credential(
  p_channel     text,
  p_provider    text,
  p_label       text,
  p_from_number text,
  p_secrets     jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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
$$;

COMMENT ON FUNCTION public.create_channel_credential(text, text, text, text, jsonb) IS
  'Cadastra canal e guarda os campos sensíveis em _internal_secrets; devolve o id. O jsonb credentials fica vazio e o navegador nunca recebe o token.';

REVOKE ALL ON FUNCTION public.create_channel_credential(text, text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_channel_credential(text, text, text, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.channel_credentials_limpa_segredos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public._internal_secrets
  WHERE key LIKE 'channel_credentials:' || OLD.id::text || ':%';
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_channel_credentials_limpa_segredos ON public.channel_credentials;
CREATE TRIGGER trg_channel_credentials_limpa_segredos
  AFTER DELETE ON public.channel_credentials
  FOR EACH ROW EXECUTE FUNCTION public.channel_credentials_limpa_segredos();
