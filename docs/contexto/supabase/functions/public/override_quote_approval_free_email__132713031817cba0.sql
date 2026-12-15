CREATE OR REPLACE FUNCTION public.override_quote_approval_free_email(p_evidence_id uuid, p_justificativa text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_ev  public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_admin_or_manager(v_uid) THEN
    RAISE EXCEPTION '[FORBIDDEN] Só o coordenador libera e-mail gratuito' USING ERRCODE = '42501';
  END IF;
  IF char_length(btrim(COALESCE(p_justificativa, ''))) < 10 THEN
    RAISE EXCEPTION '[JUSTIFICATIVA_OBRIGATORIA] Escreva a justificativa (mínimo 10 caracteres)' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = p_evidence_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[EVIDENCE_NOT_FOUND] Prova não encontrada' USING ERRCODE = 'P0002';
  END IF;
  IF NOT v_ev.is_free_email THEN
    RAISE EXCEPTION '[NOT_FREE_EMAIL] Esta prova já é de e-mail corporativo; não precisa liberação' USING ERRCODE = '22023';
  END IF;
  IF v_ev.override_by IS NOT NULL THEN
    RETURN jsonb_build_object('evidence_id', v_ev.id, 'override_by', v_ev.override_by, 'idempotent', true);
  END IF;

  UPDATE public.quote_client_approval_evidence
     SET override_by     = v_uid,
         override_reason = btrim(p_justificativa),
         override_at     = now()
   WHERE id = p_evidence_id;

  RETURN jsonb_build_object('evidence_id', p_evidence_id, 'override_by', v_uid, 'idempotent', false);
END;
$function$
