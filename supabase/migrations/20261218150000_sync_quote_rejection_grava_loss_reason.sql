-- EX-07 (anexo ANDAMENTO-EXECUCAO.md do manual do ecossistema): rejeitar um
-- orçamento cancela a venda por este trigger, mas nunca grava `sales.loss_reason`
-- — a venda chega a 'cancelled' sem motivo, mesmo o motivo já exigido em
-- `quotes.rejection_reason` (rejeicaoDeOrcamento.ts, cartão RB-042) vindo do
-- mesmo vocabulário de `sales.loss_reason` (`ehMotivoDePerda`, compartilhado
-- com o MotivoDePerdaDialog do /pipeline). As análises de perda
-- (analyze-win-loss, ObjectionsLibraryPage, webhook win/loss) leem
-- `sales.loss_reason` e não `quotes.rejection_reason`: essa venda nunca entra
-- nessas análises.
--
-- Esta migration só adiciona a gravação de `loss_reason` quando o trigger
-- cancela a venda por rejeição de orçamento (NEW.status = 'rejected'); não
-- muda nenhuma outra regra da função (downgrade de estado terminal, mapeamento
-- de status, sincronização de amount) herdada de 20260718000001.
--
-- Decisão de escopo: não grava para `expired` (orçamento vencido não exige
-- motivo — `rejeicaoValida` só cobra motivo quando status = 'rejected'; exigir
-- um para 'expired' também seria mudar essa regra de negócio, fora deste
-- cartão). Não sobrescreve `loss_reason` já gravado por outro caminho (ex.:
-- MotivoDePerdaDialog no /pipeline): só escreve quando ainda está NULL, para
-- não disputar com quem chegou primeiro.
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

  -- Read the current sale status to decide whether to allow sync
  SELECT status INTO v_current_sale_status
  FROM public.sales
  WHERE id = NEW.sale_id;

  -- Terminal states must never be overwritten by a quote status change
  IF v_current_sale_status IN ('won', 'completed', 'cancelled') THEN
    RETURN NEW;
  END IF;

  v_pipeline_status := CASE
    WHEN NEW.status = 'draft'    THEN 'lead'
    WHEN NEW.status = 'sent'     THEN 'proposal'
    WHEN NEW.status = 'approved' THEN 'closed'
    WHEN NEW.status = 'rejected' THEN 'cancelled'
    WHEN NEW.status = 'expired'  THEN 'cancelled'
    ELSE v_current_sale_status  -- unknown quote status → leave sale status unchanged
  END;

  -- Only write when the status actually needs to change
  IF v_pipeline_status IS DISTINCT FROM v_current_sale_status THEN
    UPDATE public.sales
    SET
      status      = v_pipeline_status,
      amount      = NEW.total_value,
      loss_reason = CASE
        WHEN NEW.status = 'rejected' AND loss_reason IS NULL
          THEN NEW.rejection_reason
        ELSE loss_reason
      END,
      updated_at  = now()
    WHERE id = NEW.sale_id;
  ELSE
    -- Status unchanged — still sync the amount (and the loss_reason, se a
    -- rejeição chegou depois do motivo já estar em branco)
    UPDATE public.sales
    SET
      amount      = NEW.total_value,
      loss_reason = CASE
        WHEN NEW.status = 'rejected' AND loss_reason IS NULL
          THEN NEW.rejection_reason
        ELSE loss_reason
      END,
      updated_at  = now()
    WHERE id = NEW.sale_id;
  END IF;

  RETURN NEW;
END;
$function$;
