CREATE OR REPLACE FUNCTION public.register_voice_recording_consent(p_phone text, p_evidence text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
