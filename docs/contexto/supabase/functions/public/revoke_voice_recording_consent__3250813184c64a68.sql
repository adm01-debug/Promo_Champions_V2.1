CREATE OR REPLACE FUNCTION public.revoke_voice_recording_consent(p_phone text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
