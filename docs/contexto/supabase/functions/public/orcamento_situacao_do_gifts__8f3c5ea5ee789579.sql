CREATE OR REPLACE FUNCTION public.orcamento_situacao_do_gifts(p_external_quote_id text, p_status text, p_old_status text, p_ocorrido_em timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c_abertas constant text[] := ARRAY['lead', 'qualified', 'proposal', 'negotiation', 'prospecting', 'pending'];
  v_novo   text := lower(btrim(COALESCE(p_status, '')));
  v_antes  text := lower(btrim(COALESCE(p_old_status, '')));
  q        public.quotes%ROWTYPE;
  v_venda  text;
  v_etapa  text;
BEGIN
  IF NOT ((v_novo = 'pending' AND v_antes IN ('sent', 'viewed', 'expired'))
       OR (v_novo = 'draft' AND v_antes IN ('pending', 'rejected', 'expired'))) THEN
    RETURN jsonb_build_object('resultado', 'sem_efeito');
  END IF;
  -- Hora muito adiantada travaria todo aviso seguinte como "antigo".
  IF p_ocorrido_em IS NULL OR p_ocorrido_em > now() + interval '10 minutes' THEN
    RAISE EXCEPTION 'ocorrido_em_invalido' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO q FROM public.quotes WHERE external_quote_id = p_external_quote_id AND deleted_at IS NULL LIMIT 1 FOR UPDATE;
  IF q.id IS NULL THEN
    RETURN jsonb_build_object('resultado', 'orcamento_nao_encontrado');
  END IF;
  IF p_ocorrido_em <= GREATEST(q.gifts_situacao_em, q.sent_at) THEN
    RETURN jsonb_build_object('resultado', 'aviso_antigo', 'quote_id', q.id);
  END IF;
  IF q.status = 'draft' THEN
    UPDATE public.quotes SET gifts_situacao_em = p_ocorrido_em WHERE id = q.id;
    RETURN jsonb_build_object('resultado', 'ja_em_rascunho', 'quote_id', q.id);
  ELSIF q.status NOT IN ('sent', 'expired', 'rejected') THEN
    RETURN jsonb_build_object('resultado', 'nao_reabre', 'situacao', q.status, 'quote_id', q.id);
  END IF;

  SELECT s.status INTO v_venda FROM public.sales s WHERE s.id = q.sale_id FOR UPDATE;
  UPDATE public.quotes
     SET status = 'draft', rejection_reason = NULL, reaberto_em = now(), gifts_situacao_em = p_ocorrido_em
   WHERE id = q.id;

  -- O gatilho do orcamento nao tira cartao de Perdido. Volta so o que fechou porque este orcamento venceu ou
  -- foi recusado, para a etapa aberta de onde saiu.
  IF v_venda IN ('cancelled', 'lost') AND q.status IN ('expired', 'rejected') THEN
    v_etapa := COALESCE((SELECT t.from_stage FROM public.deal_stage_transitions t
                          WHERE t.sale_id = q.sale_id AND t.to_stage = v_venda AND t.from_stage = ANY (c_abertas)
                          ORDER BY t.entered_at DESC LIMIT 1), 'proposal');
    UPDATE public.sales SET status = v_etapa, loss_reason = NULL WHERE id = q.sale_id;
  END IF;

  UPDATE public.cadence_tasks SET status = 'skipped', notes = concat_ws(' ', notes, '[orcamento reaberto no Gifts]'), updated_at = now()
   WHERE status = 'pending' AND prospect_cadence_id IN (SELECT id FROM public.prospect_cadences WHERE quote_id = q.id AND status = 'active');
  UPDATE public.prospect_cadences SET status = 'cancelled', updated_at = now() WHERE quote_id = q.id AND status = 'active';

  IF q.client_id IS NOT NULL THEN
    INSERT INTO public.client_interactions (client_id, type, content, metadata)
    VALUES (q.client_id, 'proposal', 'Orçamento ' || COALESCE(q.quote_number, q.title) || ' reaberto no Promo Gifts',
            jsonb_build_object('quote_id', q.id, 'situacao_anterior', q.status, 'ocorrido_em', p_ocorrido_em));
  END IF;
  RETURN jsonb_build_object('resultado', 'reaberto', 'quote_id', q.id, 'situacao_anterior', q.status, 'etapa', v_etapa);
END;
$function$
