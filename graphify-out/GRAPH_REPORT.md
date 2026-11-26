# Graph Report - champ (2026-11-26)

## Corpus Check

- 3615 files · ~2,511,140 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 29 file(s) not represented in the graph (top: (none) 16, .toml 6, .lock 2)

## Summary

- 451 nodes · 824 edges · 176 communities (6 shown, 170 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness

- Built from commit: `3111a4e8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)

- MomentosCriticos.tsx
- useCriticalMoments.ts
- sidebarMenuData.ts
- useCriticalMoments.test.tsx
- MomentosCriticos
- AppRoutes
- lazyPages.ts
- ABCAnalysisPage
- AccessDenied
- AccountBasedEngagement
- AccountBasedSelling
- AccountDetail
- AcompanhamentoPedidoDetalhe
- AcompanhamentoPedidos
- AdminComercial
- AdminConexoesPage
- AdminDesignInboundPage
- AdminPlatformSLOPage
- AdminQuoteConversionsPage
- AdminQuoteSyncInboundPage
- AdminV4CallbacksPage
- AdminWebVitalsPage
- RaceArenaAdmin
- WebhookAlertHistoryPage
- WebhookAlertSettingsPage
- WebhooksDeadLettersAdmin
- WebhookTimelinePage
- AdminAlertasChurn
- AdminAuditoriaPremiacoes
- AdminComissoes
- AdminDashboard
- AdminFilaTarefasAutomaticas
- AdminHistoricoAlertasChurn
- AdminPremiacoes
- AdminRegrasInatividade
- AdminSolicitacoesTitular
- AdminSupressaoEmails
- AdminTasksPage
- AdminTelemetria
- Agenda
- AIAgents
- Analytics
- ApprovalWorkflows
- ArenaCompetitiva
- AskAnything
- AssinaturaDigital
- Assistente
- Atividades
- AuditLogs
- Auth
- AutomacaoInteligente
- Automacoes
- AutomationBuilder
- BadgesGalleryPage
- BICloser
- BIGestor
- BISDR
- Bitrix24
- BIVendedor
- BulkComposer
- BusinessIntelligencePage
- Cadencias
- Calendario
- CategoryMetrics
- Clientes
- ClientHealthScore
- CloserDashboard
- ClosingTimePage
- CoachingInteligente
- CohortReport
- Comissoes
- CommissionRules
- ComparadorPrecos
- Competencias
- CompetitiveSeasonsAdmin
- Configuracoes
- ConversationalIntelligenceRecordings
- ConversationalIntelligence
- CustomerSuccess360Page
- CustomerSuccessHubPage
- CustomReports
- DashboardCustom
- DealIntelligence
- DealVelocityPage
- DesafiosSemanais
- Docs
- EmailAnalyticsPage
- EmailEngagementScoring
- EmailTracking
- EmbedReport
- Estoque
- EvolutionCurvesPage
- FollowUpAudit
- FonteLeads
- ForecastPonderado
- Fornecedores
- FunnelAnalysis
- FunnelReport
- GamifiedProfilePage
- HistoricalBenchmark
- HistoricoDesafiosDiarios
- ICP
- ImportExport
- InactivityTriggers
- Index
- InteligenciaPreditiva
- Intelligence
- KanbanClientes
- LeadRouting
- LeadScoring
- MapaClientes
- Metas
- MetasAtividades
- MeuAssistente
- MinhasPremiacoes
- Multichannel
- NotFound
- Notificacoes
- NPSDashboard
- ObjectionsLibraryPage
- OnboardingTracking
- Orcamentos
- OrderDetailPage
- Pipeline
- Playbooks
- Portfolio
- PowerDialer
- PrevisaoDemanda
- PriceEvolution
- PricingIntelligenceHubPage
- Produtos
- PurchaseIntelligence
- QuoteCadencias
- RaceArenaCloser
- RaceArenaGarage
- RaceArena
- RaceArenaSDR
- RaceArenaTV
- RaceSpectator
- RankingCompetitivo
- RelatorioAtividades
- Relatorios
- RelatoriosEmail
- RelatoriosExecutivos
- ResetPassword
- RevenueForecast
- RevenueForecastV2
- RevenueIntelligence
- RevOpsHub
- ROIDashboard
- SalesEnablementHubPage
- SalesReportPage
- ScheduledReports
- SDRDashboard
- SecurityDashboard
- SemanticSearch
- SendTimeOptimization
- Sequences
- SLATracking
- SmartSearch
- Tarefas
- TeamActivityFeed
- Territorios
- TerritoryOptimizationHubPage
- Times
- TopProductsRanking
- UsageAnalytics
- Vendas
- VendedorDashboard
- Vendedores
- VictoryFeedPage
- Webhooks
- WinLossAnalysisPage
- WinLossIntelligence
- Workflows

## God Nodes (most connected - your core abstractions)

1. `AppRoutes()` - 177 edges
2. `MomentosCriticos()` - 8 edges
3. `momentStatusLabel()` - 4 edges
4. `useCriticalMomentActions()` - 4 edges
5. `Index` - 4 edges
6. `Auth` - 4 edges
7. `ResetPassword` - 4 edges
8. `NotFound` - 4 edges
9. `AccessDenied` - 4 edges
10. `Docs` - 4 edges

## Surprising Connections (you probably didn't know these)

- `AppRoutes()` --calls--> `ABCAnalysisPage` [EXTRACTED]
  src/routes/AppRoutes.tsx → src/routes/lazyPages.ts
- `AppRoutes()` --calls--> `AccessDenied` [EXTRACTED]
  src/routes/AppRoutes.tsx → src/routes/lazyPages.ts
- `AppRoutes()` --calls--> `AccountBasedEngagement` [EXTRACTED]
  src/routes/AppRoutes.tsx → src/routes/lazyPages.ts
- `AppRoutes()` --calls--> `AccountBasedSelling` [EXTRACTED]
  src/routes/AppRoutes.tsx → src/routes/lazyPages.ts
- `AppRoutes()` --calls--> `AccountDetail` [EXTRACTED]
  src/routes/AppRoutes.tsx → src/routes/lazyPages.ts

## Import Cycles

- None detected.

## Communities (176 total, 170 thin omitted)

### Community 1 - "useCriticalMoments.ts"

Cohesion: 0.11
Nodes (14): CriticalMoment, CriticalMomentRow, CriticalMomentsFilters, CriticalMomentsResult, MOMENT_STATUS_FILTERS, MOMENT_STATUS_LABELS, MOMENT_TYPE_LABELS, MomentSeverity (+6 more)

### Community 2 - "sidebarMenuData.ts"

Cohesion: 0.12
Nodes (12): adminOnlyItems, closerGroupedItems, closerMainItems, gestaoGroupedItems, gestaoMainItems, MenuGroup, MenuItem, sdrGroupedItems (+4 more)

### Community 4 - "useCriticalMoments.test.tsx"

Cohesion: 0.17
Nodes (5): MomentRow, momentRows, notificationRows, recordingRows, salespersonRows

### Community 5 - "MomentosCriticos"

Cohesion: 0.29
Nodes (8): formatMomentTimestamp(), momentStatusLabel(), momentTypeLabel(), severityMeta(), useCriticalMomentActions(), useCriticalMoments(), Kpi(), MomentosCriticos()

### Community 6 - "AppRoutes"

Cohesion: 0.25
Nodes (6): Admin, AppRoutes(), LegacyAccountRedirect(), Manager, Deduplication, RaceArenaCareer

### Community 7 - "lazyPages.ts"

Cohesion: 0.25
Nodes (4): FeatureFlagsAdmin, FollowUpInteligente, PrefetchableComponent, PrefetchImport

## Knowledge Gaps

- **170 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `AppRoutes()` connect `AppRoutes` to `MomentosCriticos.tsx`, `AppRoutes.tsx`, `lazyPages.ts`, `ABCAnalysisPage`, `AccessDenied`, `AccountBasedEngagement`, `AccountBasedSelling`, `AccountDetail`, `AcompanhamentoPedidoDetalhe`, `AcompanhamentoPedidos`, `AdminComercial`, `AdminConexoesPage`, `AdminDesignInboundPage`, `AdminPlatformSLOPage`, `AdminQuoteConversionsPage`, `AdminQuoteSyncInboundPage`, `AdminV4CallbacksPage`, `AdminWebVitalsPage`, `RaceArenaAdmin`, `WebhookAlertHistoryPage`, `WebhookAlertSettingsPage`, `WebhooksDeadLettersAdmin`, `WebhookTimelinePage`, `AdminAlertasChurn`, `AdminAuditoriaPremiacoes`, `AdminComissoes`, `AdminDashboard`, `AdminFilaTarefasAutomaticas`, `AdminHistoricoAlertasChurn`, `AdminPremiacoes`, `AdminRegrasInatividade`, `AdminSolicitacoesTitular`, `AdminSupressaoEmails`, `AdminTasksPage`, `AdminTelemetria`, `Agenda`, `AIAgents`, `Analytics`, `ApprovalWorkflows`, `ArenaCompetitiva`, `AskAnything`, `AssinaturaDigital`, `Assistente`, `Atividades`, `AuditLogs`, `Auth`, `AutomacaoInteligente`, `Automacoes`, `AutomationBuilder`, `BadgesGalleryPage`, `BICloser`, `BIGestor`, `BISDR`, `Bitrix24`, `BIVendedor`, `BulkComposer`, `BusinessIntelligencePage`, `Cadencias`, `Calendario`, `CategoryMetrics`, `Clientes`, `ClientHealthScore`, `CloserDashboard`, `ClosingTimePage`, `CoachingInteligente`, `CohortReport`, `Comissoes`, `CommissionRules`, `ComparadorPrecos`, `Competencias`, `CompetitiveSeasonsAdmin`, `Configuracoes`, `ConversationalIntelligenceRecordings`, `ConversationalIntelligence`, `CustomerSuccess360Page`, `CustomerSuccessHubPage`, `CustomReports`, `DashboardCustom`, `DealIntelligence`, `DealVelocityPage`, `DesafiosSemanais`, `Docs`, `EmailAnalyticsPage`, `EmailEngagementScoring`, `EmailTracking`, `EmbedReport`, `Estoque`, `EvolutionCurvesPage`, `FollowUpAudit`, `FonteLeads`, `ForecastPonderado`, `Fornecedores`, `FunnelAnalysis`, `FunnelReport`, `GamifiedProfilePage`, `HistoricalBenchmark`, `HistoricoDesafiosDiarios`, `ICP`, `ImportExport`, `InactivityTriggers`, `Index`, `InteligenciaPreditiva`, `Intelligence`, `KanbanClientes`, `LeadRouting`, `LeadScoring`, `MapaClientes`, `Metas`, `MetasAtividades`, `MeuAssistente`, `MinhasPremiacoes`, `Multichannel`, `NotFound`, `Notificacoes`, `NPSDashboard`, `ObjectionsLibraryPage`, `OnboardingTracking`, `Orcamentos`, `OrderDetailPage`, `Pipeline`, `Playbooks`, `Portfolio`, `PowerDialer`, `PrevisaoDemanda`, `PriceEvolution`, `PricingIntelligenceHubPage`, `Produtos`, `PurchaseIntelligence`, `QuoteCadencias`, `RaceArenaCloser`, `RaceArenaGarage`, `RaceArena`, `RaceArenaSDR`, `RaceArenaTV`, `RaceSpectator`, `RankingCompetitivo`, `RelatorioAtividades`, `Relatorios`, `RelatoriosEmail`, `RelatoriosExecutivos`, `ResetPassword`, `RevenueForecast`, `RevenueForecastV2`, `RevenueIntelligence`, `RevOpsHub`, `ROIDashboard`, `SalesEnablementHubPage`, `SalesReportPage`, `ScheduledReports`, `SDRDashboard`, `SecurityDashboard`, `SemanticSearch`, `SendTimeOptimization`, `Sequences`, `SLATracking`, `SmartSearch`, `Tarefas`, `TeamActivityFeed`, `Territorios`, `TerritoryOptimizationHubPage`, `Times`, `TopProductsRanking`, `UsageAnalytics`, `Vendas`, `VendedorDashboard`, `Vendedores`, `VictoryFeedPage`, `Webhooks`, `WinLossAnalysisPage`, `WinLossIntelligence`, `Workflows`?**
  _High betweenness centrality (0.201) - this node is a cross-community bridge._
- **Should `MomentosCriticos.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `Index` connect `Index` to `AppRoutes.tsx`, `AppRoutes`, `lazyPages.ts`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Should `useCriticalMoments.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Auth` connect `Auth` to `AppRoutes.tsx`, `AppRoutes`, `lazyPages.ts`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Should `sidebarMenuData.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
