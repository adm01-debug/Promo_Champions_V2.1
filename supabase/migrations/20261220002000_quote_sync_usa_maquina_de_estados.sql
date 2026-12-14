-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261220002000'
-- name='20261220002000_quote_sync_usa_maquina_de_estados', com `statements`
-- NULL (texto original da migration não ficou gravado). Este arquivo
-- documenta o estado atual via introspecção do catálogo ao vivo
-- (pg_get_functiondef, pg_get_triggerdef, information_schema), confirmado
-- em 2026-12-13. Não foi possível recuperar o DDL textual original.
--
-- OBJETO IDENTIFICADO: public.sync_quote_to_sale_status() — função do
-- trigger tr_sync_quote_to_sale (AFTER INSERT/UPDATE OF status, total_value
-- ON public.quotes), que replica o status da cotação para a venda vinculada
-- (sale_id). A tabela public.status_transitions e a função
-- public.is_valid_status_transition já existem desde
-- 20261001213000_status_transitions_state_machine.sql (não recriadas aqui).
-- O que esta versão muda é o PONTO DE USO: sync_quote_to_sale_status passa a
-- consultar is_valid_status_transition antes de rebaixar o status da venda —
-- antes disso (20260718000001_fix_sync_quote_no_status_downgrade.sql, a
-- última versão conhecida no repo) a função já evitava rebaixar estados
-- terminais por uma lista fixa (won/completed/closed/cancelled), mas não
-- consultava a máquina de estados. Com a máquina de estados existindo desde
-- 20261001213000, este sync ficou como a única escrita em public.sales que
-- não passava por ela — esta migration fecha essa lacuna: se a transição não
-- é válida, a função não rebaixa o status (só atualiza o amount) e registra
-- um WARNING, em vez de aplicar o novo status de qualquer jeito.
--
-- Idempotente: CREATE OR REPLACE FUNCTION + DROP TRIGGER IF EXISTS/CREATE
-- TRIGGER. Função SECURITY DEFINER pré-existente (justificativa vista no
-- próprio corpo: a cotação pode ser escrita por um usuário sem permissão de
-- UPDATE direto em public.sales — o trigger precisa decidir e propagar esse
-- update por conta própria). Grants conferidos ao vivo (proacl): só
-- postgres/service_role têm EXECUTE — PUBLIC/anon/authenticated nunca
-- tiveram (é função de trigger, não RPC chamada pelo client).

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

REVOKE ALL ON FUNCTION public.sync_quote_to_sale_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_quote_to_sale_status() TO service_role;

DROP TRIGGER IF EXISTS tr_sync_quote_to_sale ON public.quotes;
CREATE TRIGGER tr_sync_quote_to_sale
  AFTER INSERT OR UPDATE OF status, total_value ON public.quotes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_quote_to_sale_status();
