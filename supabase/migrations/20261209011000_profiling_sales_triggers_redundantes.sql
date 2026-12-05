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
