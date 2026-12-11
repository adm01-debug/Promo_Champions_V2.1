-- ============================================================================
-- Remove refresh_materialized_views() e reindex_tables() — funções v1 de
-- manutenção que citam objetos inexistentes neste banco. Achado: F3243/F3245
-- da auditoria consolidada de 05/12/2026 (docs/auditoria/auditoria-
-- consolidada-2026-12-05/itens.csv), reconfirmado em 10/12/2026.
--
-- CAUSA
-- Nenhum cron.job agenda estas duas (a única referência a cron.schedule para
-- elas está COMENTADA, desde 2026-01-04: migrations 20260104181000:100 e
-- 20260104184000:64). E mesmo se fossem chamadas, abortariam:
--   refresh_materialized_views() faz REFRESH MATERIALIZED VIEW CONCURRENTLY
--     em mv_sales_performance, mv_monthly_revenue, mv_product_performance,
--     mv_client_ltv, mv_pipeline_health. mv_sales_performance não existe
--     neste banco (confirmado contra o catálogo de produção pela auditoria).
--   reindex_tables() faz REINDEX TABLE/ANALYZE em public.deals, que nunca
--     existiu neste repositório (mesma causa raiz documentada em
--     20261211100000_remove_funcoes_que_citam_tabela_deals.sql).
--
-- SEM CHAMADOR
-- Nenhuma chamada real em src/, supabase/functions/, cron.job, trigger ou
-- outra função do banco — só a própria definição e o comentário morto do
-- cron.schedule.
--
-- RISCO
-- Nenhuma mudança de tabela, coluna, policy, índice ou dado. As duas só
-- fazem REFRESH/REINDEX/ANALYZE (sem retorno de valor, sem escrita em
-- tabela de aplicação); nunca rodaram porque nunca foram agendadas.
-- ============================================================================

DROP FUNCTION IF EXISTS public.refresh_materialized_views();
DROP FUNCTION IF EXISTS public.reindex_tables();

-- Guarda: se alguma sobreviver, a migration falha em vez de passar em
-- silêncio deixando função quebrada no schema.
DO $$
DECLARE
  v_restantes text;
BEGIN
  SELECT string_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', ', ')
    INTO v_restantes
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname IN ('refresh_materialized_views', 'reindex_tables');

  IF v_restantes IS NOT NULL THEN
    RAISE EXCEPTION 'funcoes v1 de manutencao quebradas ainda existem em public: %', v_restantes;
  END IF;
END $$;
