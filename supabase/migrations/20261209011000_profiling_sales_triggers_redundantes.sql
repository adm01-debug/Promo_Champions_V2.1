-- F3065: profiling do UPDATE de sales e remoção das chamadas redundantes.
--
-- Medição real (EXPLAIN ANALYZE, 2026-12-06): 40 triggers em public.sales,
-- UPDATE de uma linha = 87,6 ms (era relatado 388 ms com a base maior).
-- Os maiores custos eram chamadas duplicadas no mesmo UPDATE:
--   trg_refresh_ranking_on_sale_change (28,6 ms, FOR EACH STATEMENT) e
--   tr_sync_territory (11,8 ms) + update_territories_on_sale (15,7 ms)
--   -> private.update_territory_conquests() rodava 2x (40,0 ms somados).
--   tr_update_client_ltv / tr_update_client_total_value / tr_update_client_value
--   calculavam o mesmo agregado de cliente 3x.
-- O relatório completo fica em docs/execucao/PROFILING_SALES_2026-12-06.md.

-- 1) Ranking competitivo: um refresh por statement já cobre o conjunto de linhas.
DROP TRIGGER IF EXISTS trg_refresh_ranking_on_sale_change ON public.sales;

-- 2) Conquista de territórios: manter apenas private.trigger_update_territories,
--    que chama a mesma função; o outro trigger chamava a mesma rotina de novo.
DROP TRIGGER IF EXISTS update_territories_on_sale ON public.sales;

-- 3) O ranking precisa continuar atualizando ao fim de qualquer INSERT/UPDATE/DELETE
--    em sales (sem ele as posições ficam defasadas até o próximo cron).
CREATE OR REPLACE FUNCTION private.refresh_ranking_after_sales_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $fn$
BEGIN
  IF NOT pg_trigger_depth() > 1 THEN
    PERFORM private.refresh_competitive_ranking();
  END IF;
  RETURN NULL;
END;
$fn$;

REVOKE ALL ON FUNCTION private.refresh_ranking_after_sales_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_refresh_ranking_apos_venda ON public.sales;
CREATE TRIGGER trg_refresh_ranking_apos_venda
  AFTER INSERT OR UPDATE OR DELETE ON public.sales
  FOR EACH STATEMENT
  EXECUTE FUNCTION private.refresh_ranking_after_sales_change();

-- 4) clients.total_value: UM caminho so, e ele precisa enxergar venda fechada.
--
-- Medido em producao (05/12/2026): tres triggers AFTER INSERT OR UPDATE em
-- sales somavam NEW.amount em clients.total_value com o mesmo guard - uma
-- venda fechada creditava o cliente 3x. E o guard testava status='completed',
-- que o CHECK de sales permite mas NENHUMA venda usa:
--   won 464 (R$ 3.295.455,73) | cancelled 172 | lost 103 | pending 90
--   closed 86 (R$ 442.388,11) | lead 42
-- Resultado: clients.total_value zerado em 101/101 clientes, e com isso
-- src/hooks/useLeadScoring.ts:216 dava nota minima (source=5) a TODO cliente.
--
-- Cada campo tem dominio proprio, medido no banco:
--   sales.status      text       -> won 464, cancelled 172, lost 103, pending 90,
--                                   closed 86, lead 42 (NAO tem 'completed')
--   sales.deal_status deal_status -> completed 550, lost 275, pending 132
-- O guard antigo usava so `status='completed'`: valor permitido pelo CHECK,
-- inexistente nos dados. Este usa status IN ('won','closed')
-- OR deal_status='completed'.
DROP TRIGGER IF EXISTS tr_update_client_ltv ON public.sales;
DROP TRIGGER IF EXISTS tr_update_client_total_value ON public.sales;
DROP TRIGGER IF EXISTS tr_update_client_value ON public.sales;

CREATE OR REPLACE FUNCTION private.sync_client_total_value()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_fechada_antes boolean;
  v_fechada_agora boolean;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_fechada_antes := (TG_OP = 'DELETE' OR NEW.client_id IS DISTINCT FROM OLD.client_id)
      AND (OLD.status IN ('won', 'closed') OR OLD.deal_status = 'completed');
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    v_fechada_agora := NEW.status IN ('won', 'closed') OR NEW.deal_status = 'completed';
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF v_fechada_antes THEN
      UPDATE public.clients
         SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
             updated_at = now()
       WHERE id = OLD.client_id;
    END IF;
    RETURN NULL;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.client_id IS DISTINCT FROM OLD.client_id THEN
    -- Venda mudou de cliente: devolve ao antigo, credita no novo.
    IF v_fechada_antes THEN
      UPDATE public.clients
         SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
             updated_at = now()
       WHERE id = OLD.client_id;
    END IF;
    IF v_fechada_agora THEN
      UPDATE public.clients
         SET total_value = COALESCE(total_value, 0) + NEW.amount,
             updated_at = now()
       WHERE id = NEW.client_id;
    END IF;
    RETURN NULL;
  END IF;

  IF v_fechada_antes AND NOT v_fechada_agora THEN
    UPDATE public.clients
       SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
           updated_at = now()
     WHERE id = OLD.client_id;
  ELSIF v_fechada_agora AND NOT v_fechada_antes THEN
    UPDATE public.clients
       SET total_value = COALESCE(total_value, 0) + NEW.amount,
           updated_at = now()
     WHERE id = NEW.client_id;
  ELSIF v_fechada_agora AND v_fechada_antes AND NEW.amount <> OLD.amount THEN
    UPDATE public.clients
       SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount + NEW.amount),
           updated_at = now()
     WHERE id = NEW.client_id;
  END IF;

  RETURN NULL;
END;
$fn$;

REVOKE ALL ON FUNCTION private.sync_client_total_value() FROM PUBLIC;

CREATE TRIGGER tr_sync_client_total_value
  AFTER INSERT OR DELETE OR UPDATE OF status, deal_status, amount, client_id ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_client_total_value();

-- Corrige o acumulado historico: recalcula do zero a partir das vendas.
UPDATE public.clients c
   SET total_value = COALESCE((
         SELECT sum(s.amount)
           FROM public.sales s
          WHERE s.client_id = c.id
            AND (s.status IN ('won', 'closed') OR s.deal_status = 'completed')
       ), 0),
       updated_at = now()
 WHERE COALESCE(c.total_value, 0) <> COALESCE((
         SELECT sum(s.amount)
           FROM public.sales s
          WHERE s.client_id = c.id
            AND (s.status IN ('won', 'closed') OR s.deal_status = 'completed')
       ), 0);
