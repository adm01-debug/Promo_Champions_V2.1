-- EX-07 (regressao): rejeitar um orcamento cancelava a venda SEM gravar o motivo.
--
-- A 20261218150000_sync_quote_rejection_grava_loss_reason.sql acrescentou a
-- gravacao de `sales.loss_reason` a partir de `quotes.rejection_reason`, e a
-- 20261220002000_quote_sync_usa_maquina_de_estados.sql reescreveu a funcao por
-- inteiro para consultar is_valid_status_transition -- e derrubou o trecho:
-- as duas ramificacoes do UPDATE ficaram so com status/amount.
--
-- Medido em producao: position('rejection_reason' in pg_get_functiondef(...))
-- = 0. Toda venda cancelada por rejeicao de orcamento chegava a 'cancelled'
-- com loss_reason NULL, e por isso ficava fora de analyze-win-loss,
-- ObjectionsLibraryPage e do webhook win/loss -- os tres leem sales.loss_reason,
-- nao quotes.rejection_reason.
--
-- Esta migration devolve o comportamento da 20261218150000 preservando o que a
-- 20261220002000 trouxe (a maquina de estados). Nenhuma outra regra muda.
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
    WHEN NEW.status = 'draft'    THEN 'lead'
    WHEN NEW.status = 'sent'     THEN 'proposal'
    WHEN NEW.status = 'approved' THEN 'closed'
    WHEN NEW.status = 'rejected' THEN 'cancelled'
    WHEN NEW.status = 'expired'  THEN 'cancelled'
    ELSE v_current_sale_status  -- status de cotacao desconhecido: nao mexe na venda
  END;
  -- So grava quando a rejeicao e de orcamento (status = 'rejected'); 'expired'
  -- nao exige motivo, e um loss_reason ja gravado pelo MotivoDePerdaDialog nao
  -- e sobrescrito (quem chegou primeiro manda).
  IF v_pipeline_status IS DISTINCT FROM v_current_sale_status
     AND NOT public.is_valid_status_transition('sales', v_current_sale_status, v_pipeline_status) THEN
    RAISE WARNING 'sync_quote_to_sale_status: transicao recusada pela maquina de estados (% -> %), sale %',
      v_current_sale_status, v_pipeline_status, NEW.sale_id;
    UPDATE public.sales
    SET
      amount     = NEW.total_value,
      loss_reason = CASE
        WHEN NEW.status = 'rejected' AND loss_reason IS NULL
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
      WHEN NEW.status = 'rejected' AND loss_reason IS NULL
        THEN NEW.rejection_reason
      ELSE loss_reason
    END,
    updated_at = now()
  WHERE id = NEW.sale_id;
  RETURN NEW;
END;
$function$;