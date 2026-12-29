CREATE OR REPLACE FUNCTION public.register_quote_client_approval(p_quote_id uuid, p_evidence_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid       uuid := auth.uid();
  v_aprovados constant text[] := ARRAY['approved', 'accepted', 'won', 'converted'];
  v_quote     public.quotes%ROWTYPE;
  v_ev        public.quote_client_approval_evidence%ROWTYPE;
  v_ja_espera boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_quote
    FROM public.quotes
   WHERE id = p_quote_id AND deleted_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento não encontrado' USING ERRCODE = 'P0002';
  END IF;

  -- Defesa em profundidade além da RLS.
  IF NOT public.is_admin_or_manager(v_uid)
     AND v_quote.created_by IS DISTINCT FROM public.get_current_salesperson_id() THEN
    RAISE EXCEPTION '[FORBIDDEN] Só o vendedor do orçamento ou a gestão registram a aprovação' USING ERRCODE = '42501';
  END IF;

  v_ja_espera := v_quote.aprovacao_em_espera IS NOT NULL AND v_quote.approval_evidence_id = p_evidence_id;
  IF v_quote.status = ANY (v_aprovados) THEN
    IF v_quote.approval_evidence_id = p_evidence_id THEN
      RETURN jsonb_build_object('quote_id', v_quote.id, 'status', v_quote.status,
                                'evidence_id', p_evidence_id, 'idempotent', true);
    END IF;
    RAISE EXCEPTION '[ALREADY_APPROVED] Orçamento já está %', v_quote.status USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = p_evidence_id;
  IF NOT FOUND OR v_ev.quote_id IS DISTINCT FROM p_quote_id THEN
    RAISE EXCEPTION '[APPROVAL_EVIDENCE_MISMATCH] A prova informada não é deste orçamento.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_ev.is_free_email AND v_ev.override_by IS NULL THEN
    RAISE EXCEPTION '[FREE_EMAIL_NEEDS_OVERRIDE] E-mail gratuito (%) não formaliza aprovação; o coordenador precisa liberar com justificativa.', v_ev.sender_domain
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.quotes
     SET status               = 'approved',
         approved_at          = now(),
         approved_by          = v_uid,
         approval_channel     = 'email',
         approval_evidence_id = p_evidence_id
   WHERE id = p_quote_id
  RETURNING * INTO v_quote;

  RETURN jsonb_build_object(
    'quote_id', p_quote_id,
    'status', CASE WHEN v_quote.aprovacao_em_espera IS NOT NULL THEN 'aguardando_valor' WHEN v_quote.status = 'sent' THEN 'aprovar_de_novo' ELSE 'approved' END,
    'evidence_id', p_evidence_id,
    'approved_by', v_uid,
    'override', v_ev.override_by IS NOT NULL,
    'idempotent', v_ja_espera AND v_quote.aprovacao_em_espera IS NOT NULL
  );
END;
$function$
