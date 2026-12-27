-- Orcamento que vence sem resposta tambem sai com motivo de perda.
--
-- Decisao do dono (15/12/2026, item 37): sem o e-mail de aprovacao nao ha venda; o
-- orcamento segue na cadencia ate a validade e ai encerra como perdido. A 20270330000000
-- cobra o motivo de quem rejeita, mas o vencimento (rotina diaria ou Gifts) passava em
-- branco: em 26/12/2026, 132 de 132 vencidos estavam sem motivo.
--
-- 1. Ao virar 'expired' sem motivo, grava 'Sem resposta', um dos sete da lista.
-- 2. O motivo segue para a venda ligada, de onde saem os relatorios de perda. Motivo ja
--    gravado na venda nao e trocado.
--
-- Vale daqui para a frente: nenhum orcamento antigo e alterado.
--
-- Rollback: recriar private.tg_quotes_motivo_de_perda_da_lista da 20270330000000 e
-- public.sync_quote_to_sale_status da versao anterior (ver git).

BEGIN;

CREATE OR REPLACE FUNCTION private.tg_quotes_motivo_de_perda_da_lista()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_rejeitando boolean := NEW.status = 'rejected'
    AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'rejected');
  v_mudou boolean := TG_OP = 'INSERT'
    OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason;
BEGIN
  -- Passou da validade sem resposta: e perda, e o motivo e este (vale tambem para a
  -- rotina diaria e para o Gifts, que nao tem usuario logado).
  IF NEW.status = 'expired'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'expired')
     AND NULLIF(btrim(NEW.rejection_reason), '') IS NULL THEN
    NEW.rejection_reason := 'Sem resposta';
  END IF;
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF (v_rejeitando OR (v_mudou AND NULLIF(btrim(NEW.rejection_reason), '') IS NOT NULL))
     AND NOT private.eh_motivo_de_perda(NEW.rejection_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista para rejeitar o orcamento.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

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

COMMIT;
