CREATE OR REPLACE FUNCTION public.cadencia_motivo_de_parada(_prospect_cadence_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_pc public.prospect_cadences%ROWTYPE;
  v_cad public.cadences%ROWTYPE;
  v_status text;
  v_deal text;
  v_email text;
BEGIN
  SELECT * INTO v_pc FROM public.prospect_cadences WHERE id = _prospect_cadence_id;
  IF NOT FOUND THEN
    RETURN 'inscricao_inexistente';
  END IF;
  IF v_pc.status <> 'active' THEN
    RETURN 'cadencia_' || v_pc.status;
  END IF;

  SELECT * INTO v_cad FROM public.cadences WHERE id = v_pc.cadence_id;

  IF v_pc.sale_id IS NOT NULL THEN
    -- A main trata como ganho status won/completed/closed ou deal_status completed.
    SELECT s.status::text, s.deal_status::text
      INTO v_status, v_deal
      FROM public.sales s WHERE s.id = v_pc.sale_id;
    IF v_cad.stop_on_won AND (v_status IN ('won', 'completed', 'closed') OR v_deal = 'completed') THEN
      RETURN 'ganhou';
    END IF;
    IF v_cad.stop_on_lost AND (v_status IN ('lost', 'cancelled') OR v_deal = 'lost') THEN
      RETURN 'perdeu';
    END IF;
  END IF;

  IF v_pc.quote_id IS NOT NULL THEN
    SELECT q.status::text INTO v_status FROM public.quotes q WHERE q.id = v_pc.quote_id;
    IF v_cad.stop_on_won AND v_status IN ('won', 'accepted', 'converted', 'approved') THEN
      RETURN 'ganhou';
    END IF;
    IF v_cad.stop_on_lost AND v_status IN ('rejected', 'expired') THEN
      RETURN 'perdeu';
    END IF;
  END IF;

  IF v_cad.stop_on_unsubscribe THEN
    SELECT c.email INTO v_email
      FROM public.quotes q
      JOIN public.clients c ON c.id = q.client_id
     WHERE q.id = v_pc.quote_id;

    IF v_email IS NULL AND v_pc.sale_id IS NOT NULL THEN
      SELECT c.email INTO v_email
        FROM public.sales s
        JOIN public.clients c ON c.id = s.client_id
       WHERE s.id = v_pc.sale_id;
    END IF;

    IF v_email IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.email_opt_outs eo WHERE lower(eo.email) = lower(v_email)
    ) THEN
      RETURN 'descadastrou';
    END IF;
  END IF;

  RETURN NULL;
END;
$function$
