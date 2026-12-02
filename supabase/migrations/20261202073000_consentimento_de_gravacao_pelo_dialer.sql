-- Consentimento de gravação de voz registrável pelo discador.
--
-- POR QUE
--
-- `supabase/functions/twilio-call-twiml/index.ts:137-150` só liga a gravação
-- quando `public.has_phone_consent(telefone, 'voice_recording')` responde
-- true; sem consentimento o Dial sai `do-not-record`. Correto pela LGPD — mas
-- **nenhuma tela do sistema registrava esse consentimento**: `grep -rln
-- "voice_recording\|consent_records" src/` só achava o types.ts gerado, e
-- `select count(*) from public.consent_records` em produção = 0. Resultado: a
-- gravação de chamada estava permanentemente desligada, sem caminho para ligar.
--
-- A RLS de `consent_records` também não resolvia: as policies deixam o próprio
-- titular (`subject_id = auth.uid()` ou e-mail do JWT) e admin/gestor
-- (`is_admin_or_manager`) escreverem — o vendedor que está na ligação, não. E é
-- ele quem ouve o "pode gravar?".
--
-- COMO
--
-- Duas RPCs SECURITY DEFINER, uma para registrar e uma para revogar, as duas
-- resolvendo o titular pelo MESMO critério que a has_phone_consent usa
-- (`canonical_phone_key`), para não existir caminho em que a UI diz
-- "consentido" e a function de voz discorda:
--
-- * `register_voice_recording_consent` grava um `consent_records` por cliente
--   que o telefone resolve, porque a has_phone_consent exige que NENHUM titular
--   com aquele telefone esteja sem consentimento (consentir por proxy gravaria
--   a chamada de quem nunca aceitou). Idempotente: cliente que já tem registro
--   ativo é ignorado, não duplicado.
-- * `revoke_voice_recording_consent` carimba `revoked_at` nos registros ativos
--   daquele telefone — a LGPD exige a retirada ser tão fácil quanto o
--   consentimento, e sem isso o "sim" de hoje valeria para sempre.
--
-- Quem pode chamar: admin/gestor ou vendedor cadastrado (`salespeople` com
-- `auth_user_id = auth.uid()`). `anon` não executa. O `granted_by` fica com o
-- auth.uid() de quem registrou e o `metadata` guarda o telefone usado e como o
-- consentimento foi obtido, para auditoria.
--
-- Verificação depois de aplicar:
--   select p.proname, p.prosecdef,
--          has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth,
--          has_function_privilege('anon', p.oid, 'EXECUTE') AS anon, now() AS server_time
--     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public'
--      and p.proname in ('register_voice_recording_consent','revoke_voice_recording_consent');

CREATE OR REPLACE FUNCTION public.register_voice_recording_consent(
  p_phone    text,
  p_evidence text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid       uuid := auth.uid();
  v_clientes  integer := 0;
  v_novos     integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'nao_autenticado';
  END IF;

  IF NOT (
    public.is_admin_or_manager(v_uid)
    OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = v_uid)
  ) THEN
    RAISE EXCEPTION 'sem_permissao_para_registrar_consentimento';
  END IF;

  IF p_phone IS NULL
     OR COALESCE(public.canonical_phone_key(p_phone), '') = '' THEN
    RAISE EXCEPTION 'telefone_invalido';
  END IF;

  WITH titulares AS (
    SELECT cl.id
      FROM public.clients cl
     WHERE cl.phone IS NOT NULL
       AND cl.deleted_at IS NULL
       AND public.canonical_phone_key(cl.phone) = public.canonical_phone_key(p_phone)
  ), novos AS (
    INSERT INTO public.consent_records
      (subject_client_id, purpose, legal_basis, source, granted_by, metadata)
    SELECT t.id, 'voice_recording', 'consent', 'dialer:click_to_call', v_uid,
           jsonb_build_object(
             'phone', p_phone,
             'phone_key', public.canonical_phone_key(p_phone),
             'evidence', COALESCE(p_evidence, 'consentimento verbal registrado pelo vendedor no discador')
           )
      FROM titulares t
     WHERE NOT EXISTS (
       SELECT 1 FROM public.consent_records c
        WHERE c.subject_client_id = t.id
          AND c.purpose = 'voice_recording'
          AND c.revoked_at IS NULL
     )
    RETURNING 1
  )
  SELECT (SELECT count(*) FROM titulares), (SELECT count(*) FROM novos)
    INTO v_clientes, v_novos;

  RETURN jsonb_build_object(
    'clientes', v_clientes,
    'novos', v_novos,
    'consentido', public.has_phone_consent(p_phone, 'voice_recording')
  );
END;
$$;

COMMENT ON FUNCTION public.register_voice_recording_consent(text, text) IS
  'Registra consentimento de gravação de voz (consent_records, purpose=voice_recording) para TODOS os clientes que o telefone resolve por canonical_phone_key — mesmo critério da has_phone_consent. Idempotente. Chamável por admin/gestor ou vendedor cadastrado; devolve clientes, novos e se o telefone já está consentido.';

CREATE OR REPLACE FUNCTION public.revoke_voice_recording_consent(p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid        uuid := auth.uid();
  v_revogados  integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'nao_autenticado';
  END IF;

  IF NOT (
    public.is_admin_or_manager(v_uid)
    OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = v_uid)
  ) THEN
    RAISE EXCEPTION 'sem_permissao_para_revogar_consentimento';
  END IF;

  IF p_phone IS NULL
     OR COALESCE(public.canonical_phone_key(p_phone), '') = '' THEN
    RAISE EXCEPTION 'telefone_invalido';
  END IF;

  WITH revogados AS (
    UPDATE public.consent_records c
       SET revoked_at = now(),
           updated_at = now(),
           metadata   = c.metadata || jsonb_build_object('revoked_by', v_uid)
     WHERE c.purpose = 'voice_recording'
       AND c.revoked_at IS NULL
       AND c.subject_client_id IN (
         SELECT cl.id FROM public.clients cl
          WHERE cl.phone IS NOT NULL
            AND cl.deleted_at IS NULL
            AND public.canonical_phone_key(cl.phone) = public.canonical_phone_key(p_phone)
       )
    RETURNING 1
  )
  SELECT count(*) INTO v_revogados FROM revogados;

  RETURN jsonb_build_object(
    'revogados', v_revogados,
    'consentido', public.has_phone_consent(p_phone, 'voice_recording')
  );
END;
$$;

COMMENT ON FUNCTION public.revoke_voice_recording_consent(text) IS
  'Carimba revoked_at nos consentimentos ativos de gravação de voz do telefone (LGPD: retirada tão fácil quanto o consentimento). Chamável por admin/gestor ou vendedor cadastrado.';

REVOKE ALL ON FUNCTION public.register_voice_recording_consent(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_voice_recording_consent(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_voice_recording_consent(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.revoke_voice_recording_consent(text) TO authenticated, service_role;
