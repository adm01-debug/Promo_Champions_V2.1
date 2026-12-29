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
$function$
