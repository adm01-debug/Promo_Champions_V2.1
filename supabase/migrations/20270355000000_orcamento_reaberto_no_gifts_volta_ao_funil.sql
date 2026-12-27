-- types-drift: pre-migration
-- Orcamento que o vendedor reabre no Promo Gifts volta a rascunho aqui, e o cartao volta ao funil.
--
-- Causa: o aviso de mudanca de situacao do Gifts so atualizava o espelho quotes_inbound. O orcamento
-- continuava enviado ou vencido, os lembretes seguiam com a proposta velha e o cartao ficava em Perdido.
--
-- public.orcamento_situacao_do_gifts, chamada pela porta receive-quote-sync:
-- 1. "Reaberto" e pending vindo de sent, viewed ou expired, ou draft vindo de pending, rejected ou expired.
--    pending vindo de rascunho e proposta pronta e ainda nao enviada: nao muda nada aqui.
-- 2. So vale se o orcamento estiver enviado, vencido ou recusado no Champions, e se o aviso for mais novo que
--    o ultimo envio e que o ultimo aviso aplicado. Aprovado ou convertido nao volta atras.
-- 3. O orcamento vai a rascunho; a validade fica como estava. O cartao fechado porque o orcamento venceu ou
--    foi recusado volta para a etapa aberta em que estava; o que estava aberto fica onde esta.
-- 4. Os lembretes automaticos daquela proposta se encerram; quando a nova sair, comecam outros. A cadencia
--    parada por "pediu mudanca" fica parada: quem a recomeca e o reenvio (20270349000000).
-- 5. A linha do tempo do cliente registra a reabertura.
--
-- Nenhum orcamento que ja existe muda.
--
-- Rollback: DROP FUNCTION public.orcamento_situacao_do_gifts(text, text, text, timestamptz) e recriar
-- sync_quote_to_sale_status de 20270339000000. As colunas podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS gifts_situacao_em timestamptz,
  ADD COLUMN IF NOT EXISTS reaberto_em timestamptz;
COMMENT ON COLUMN public.quotes.gifts_situacao_em IS 'Hora, no Gifts, do ultimo aviso de situacao aplicado. Aviso mais velho que ela nao muda nada.';
COMMENT ON COLUMN public.quotes.reaberto_em IS 'Quando o orcamento voltou a rascunho porque foi reaberto no Gifts.';

-- Igual a de 20270339000000, com a linha do orcamento reaberto.
CREATE OR REPLACE FUNCTION public.sync_quote_to_sale_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pipeline_status TEXT;
  v_current_sale_status TEXT;
BEGIN
  IF NEW.sale_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT status INTO v_current_sale_status
  FROM public.sales
  WHERE id = NEW.sale_id;
  -- Estados terminais de ganho/perda nao sao rebaixados por cotacao.
  IF v_current_sale_status IN ('won', 'completed', 'closed', 'cancelled') THEN
    RETURN NEW;
  END IF;
  v_pipeline_status := CASE
    -- Reaberto no Gifts: o cartao fica na etapa em que estava, sem passar por Ativacao.
    WHEN NEW.status = 'draft' AND TG_OP = 'UPDATE' AND NEW.reaberto_em IS DISTINCT FROM OLD.reaberto_em THEN v_current_sale_status
    WHEN NEW.status = 'draft'    THEN 'lead'
    WHEN NEW.status = 'sent'     THEN 'proposal'
    WHEN NEW.status = 'approved' THEN 'closed'
    WHEN NEW.status = 'rejected' THEN 'cancelled'
    WHEN NEW.status = 'expired'  THEN 'cancelled'
    ELSE v_current_sale_status  -- status de cotacao desconhecido: nao mexe na venda
  END;
  -- So grava quando o orcamento se perde: 'rejected' traz o motivo escolhido e
  -- 'expired' vem com 'Sem resposta' (20270339000000). Um loss_reason ja gravado pelo MotivoDePerdaDialog nao
  -- e sobrescrito (quem chegou primeiro manda).
  IF v_pipeline_status IS DISTINCT FROM v_current_sale_status
     AND NOT public.is_valid_status_transition('sales', v_current_sale_status, v_pipeline_status) THEN
    RAISE WARNING 'sync_quote_to_sale_status: transicao recusada pela maquina de estados (% -> %), sale %',
      v_current_sale_status, v_pipeline_status, NEW.sale_id;
    UPDATE public.sales
    SET
      amount     = NEW.total_value,
      loss_reason = CASE
        WHEN NEW.status IN ('rejected', 'expired') AND loss_reason IS NULL
          THEN NEW.rejection_reason
        ELSE loss_reason
      END,
      updated_at = now()
    WHERE id = NEW.sale_id;
    RETURN NEW;
  END IF;
  UPDATE public.sales
  SET
    status     = v_pipeline_status,
    amount     = NEW.total_value,
    loss_reason = CASE
      WHEN NEW.status IN ('rejected', 'expired') AND loss_reason IS NULL
        THEN NEW.rejection_reason
      ELSE loss_reason
    END,
    updated_at = now()
  WHERE id = NEW.sale_id;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.orcamento_situacao_do_gifts(p_external_quote_id text, p_status text, p_old_status text, p_ocorrido_em timestamptz)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
$$;
COMMENT ON FUNCTION public.orcamento_situacao_do_gifts(text, text, text, timestamptz) IS
  'Aviso de situacao vindo do Gifts: reabre o orcamento enviado, vencido ou recusado e devolve o cartao ao funil. O resto nao muda nada.';

REVOKE ALL ON FUNCTION public.orcamento_situacao_do_gifts(text, text, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.orcamento_situacao_do_gifts(text, text, text, timestamptz) TO service_role;

COMMIT;
