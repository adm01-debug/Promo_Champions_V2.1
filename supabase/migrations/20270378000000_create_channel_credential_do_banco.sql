-- FUNCAO QUE SO EXISTIA NO BANCO DE PRODUCAO (31/12/2026).
--
-- `public.create_channel_credential` estava no banco e ausente do repositorio: nenhuma
-- migration a criava e `supabase/schema.sql` e gerado do banco, entao ela morreria
-- no primeiro `db reset` e o cadastro de canal multichannel (etapa 094,
-- `src/hooks/multichannel/useChannelCredentials.ts:41`, usado por
-- `ProviderConnectionDialog.tsx:42`) quebraria em todas as telas de canal.
--
-- O corpo abaixo e o de producao, copiado de `pg_get_functiondef` e conferido com
-- `PROTECOES/compara-funcoes` (nada some). Nao ha `create` de substituicao: o corpo
-- e o mesmo, e o `CREATE OR REPLACE` so devolve a funcao ao dono dela, o repositorio.
--
-- Guarda de seguranca que ela carrega e que nao pode ser perdida: o jsonb `credentials`
-- da linha fica vazio (`'{}'`) e cada campo sensivel vai para `_internal_secrets`,
-- com referencia em `integration_secret_refs`. O navegador nunca recebe o token.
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

-- Quem chama: o dono logado. Visitante nao.
REVOKE ALL ON FUNCTION public.create_channel_credential(text, text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_channel_credential(text, text, text, text, jsonb) TO authenticated, service_role;

COMMENT ON FUNCTION public.create_channel_credential(text, text, text, text, jsonb)
  IS 'Cadastra canal e guarda os campos sensiveis em _internal_secrets; devolve o id. O jsonb credentials fica vazio e o navegador nunca recebe o token.';
