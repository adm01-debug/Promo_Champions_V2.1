CREATE OR REPLACE FUNCTION public.tg_quotes_guard_client_approval()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_aprovados constant text[] := ARRAY['approved', 'accepted', 'won', 'converted'];
  v_ev        public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF NOT (NEW.status = ANY (v_aprovados)) THEN
    RETURN NEW;
  END IF;
  -- Já estava aprovado: approved -> converted, ou update de outra coluna.
  IF TG_OP = 'UPDATE' AND OLD.status = ANY (v_aprovados) THEN
    RETURN NEW;
  END IF;

  IF NEW.approval_evidence_id IS NULL THEN
    RAISE EXCEPTION '[APPROVAL_EVIDENCE_REQUIRED] Aprovação do cliente só vale com o e-mail corporativo dele anexado como prova (RN-24).'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = NEW.approval_evidence_id;

  IF NOT FOUND OR v_ev.quote_id IS DISTINCT FROM NEW.id THEN
    RAISE EXCEPTION '[APPROVAL_EVIDENCE_MISMATCH] A prova informada não é deste orçamento.'
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_ev.is_free_email AND v_ev.override_by IS NULL THEN
    RAISE EXCEPTION '[FREE_EMAIL_NEEDS_OVERRIDE] E-mail gratuito (%) não formaliza aprovação; o coordenador precisa liberar com justificativa.', v_ev.sender_domain
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.approval_channel := 'email';
  NEW.approved_at := COALESCE(NEW.approved_at, now());
  IF auth.uid() IS NOT NULL THEN
    NEW.approved_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$function$
