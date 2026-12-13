-- Etapa 247 do plano de QA: a trigger quote -> sale passa a usar a máquina de
-- estados (`public.is_valid_status_transition`) em vez de decidir sozinha.
--
-- Antes: `sync_quote_to_sale_status` tinha duas regras de status próprias —
-- uma lista de estados terminais (won/completed/closed/cancelled) e um CASE
-- que traduzia o status da cotação para o status da venda. As transições
-- produzidas pelo CASE nunca eram confrontadas com `status_transitions`, então
-- qualquer mudança futura no vocabulário (um status novo em sales) passaria
-- por aqui sem revisão.
--
-- Depois: a proteção de estado terminal continua (uma cotação não rebaixa
-- venda ganha), e a transição não-terminal é validada pela fonte única. Se a
-- máquina recusar, o status da venda fica como está, o valor é sincronizado
-- normalmente e o evento aparece como WARNING no log do Postgres — nenhum
-- rebaixamento silencioso.
--
-- Semântica preservada: hoje o CASE só produz lead/proposal/closed/cancelled,
-- e a máquina aceita todas essas transições a partir dos estados não-terminais
-- (estados abertos transitam livremente entre si e para qualquer terminal).
-- Logo esta migration não altera nenhum resultado atual — ela troca a regra
-- duplicada pela fonte única.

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

  -- Estados terminais de ganho/perda não são rebaixados por cotação.
  IF v_current_sale_status IN ('won', 'completed', 'closed', 'cancelled') THEN
    RETURN NEW;
  END IF;

  v_pipeline_status := CASE
    WHEN NEW.status = 'draft'    THEN 'lead'
    WHEN NEW.status = 'sent'     THEN 'proposal'
    WHEN NEW.status = 'approved' THEN 'closed'
    WHEN NEW.status = 'rejected' THEN 'cancelled'
    WHEN NEW.status = 'expired'  THEN 'cancelled'
    ELSE v_current_sale_status  -- status de cotação desconhecido: não mexe na venda
  END;

  IF v_pipeline_status IS DISTINCT FROM v_current_sale_status
     AND NOT public.is_valid_status_transition('sales', v_current_sale_status, v_pipeline_status) THEN
    RAISE WARNING 'sync_quote_to_sale_status: transicao recusada pela maquina de estados (% -> %), sale %',
      v_current_sale_status, v_pipeline_status, NEW.sale_id;

    UPDATE public.sales
    SET
      amount     = NEW.total_value,
      updated_at = now()
    WHERE id = NEW.sale_id;

    RETURN NEW;
  END IF;

  UPDATE public.sales
  SET
    status     = v_pipeline_status,
    amount     = NEW.total_value,
    updated_at = now()
  WHERE id = NEW.sale_id;

  RETURN NEW;
END;
$function$;
