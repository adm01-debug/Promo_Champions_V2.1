-- ============================================================================
-- Classificacao de 24/11/2026 (etapa 206): 22 tabelas marcadas "Apagar" em
-- docs/DEAD_TABLES.md, secao D. Criterio original: 0 linhas, sem produtor
-- (function/trigger/cron) e sem leitor em src/, supabase/functions/ ou tests/.
--
-- REVISAO 2026-12-12 - ESTA MIGRATION ESTA DESARMADA, NAO DROPA NADA.
--
-- 1. A decisao do dono registrada em docs/DEAD_TABLES.md secao E ("nada e
--    descartado, tudo ganha uso") revogou a lista da secao D. A secao D virou
--    historico; nao e mais fila de execucao.
--
-- 2. Todas as 22 ganharam PRODUTOR ou LEITOR em codigo de aplicacao depois da
--    classificacao:
--      20261215143417_g4_preco_estoque_experimentos_cadencia.sql
--        -> pricing_rules (AdminRegrasDePrecoPage/useRegrasDePreco),
--           product_stock_log (ProductStockHistoryDialog/useProductStockLog),
--           experiments + experiment_variants + experiment_assignments
--           (AdminExperimentosPage/useExperiments).
--      20261216100000_produtores_telemetria_e_stats_de_cadencia.sql
--        -> cria refresh_cadence_advanced_stats() e
--           capture_salesperson_telemetry(), com cron diario e botao do gestor;
--           docs/DEAD_TABLES.md:176 registra a reativacao.
--      20261216110000_ab_tests_registro_de_decisoes.sql
--        -> da funcao real a ab_tests (registro de decisoes de teste).
--      Leitura ativa: CadenceMetricsPanel, TelemetriaDoVendedorCard,
--      CalibracaoPorEtapaPanel, InspecoesDePipelineCard, SinaisDeRiscoCard,
--      InsightsDeIaCard, QualificacaoMqlCard, CohortAnalysesPanel,
--      ProductUsageEventsPanel, AdminCoachingConfigPage,
--      AdminExperimentosPage, useCriticalMoments, useRacePreferencesSync,
--      useSDRPerformanceSettings.
--
-- 3. Medicao real em producao durante a aplicacao desta cadeia: so tinham linha
--    as duas que ganharam produtor (cadence_advanced_stats=2,
--    salesperson_performance_telemetry=168). A guarda da versao anterior pegou
--    exatamente isso e abortou antes de qualquer DROP - funcionou como devia.
--
-- Remover tabela morta de verdade segue o procedimento da secao C do
-- DEAD_TABLES.md (30 dias de observacao) e nasce como migration propria, com
-- lista curta e medicao nova. Nao reaproveita esta classificacao.
--
-- Esta versao nunca chegou ao ledger: a anterior abortou na guarda e nao foi
-- registrada, por isso a reescrita e legitima. Se ja estiver aplicada, o corpo
-- abaixo e inerte.
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'drop_tabelas_orfas: desarmado - as 22 tabelas da classificacao de 24/11/2026 ganharam produtor/leitor (DEAD_TABLES.md secao E); nada foi removido';
END $$;