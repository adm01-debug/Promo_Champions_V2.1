import React, { Suspense } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { MainLayout } from '@/components/templates/MainLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ErrorBoundary } from '@/components/errors/ErrorBoundary';
import { PageTransition } from '@/components/transitions/PageTransition';
import { SmartSkeleton } from '@/components/skeletons/SmartSkeleton';

import { RaceTransitionWrapper } from '@/components/race';
import {
  // Auth & System
  Auth,
  ResetPassword,
  NotFound,
  AccessDenied,
  Docs,
  // Dashboards
  SDRDashboard,
  CloserDashboard,
  DashboardCustom,
  VendedorDashboard,
  // CRM Core
  Vendas,
  Clientes,
  Produtos,
  Pipeline,
  KanbanClientes,
  MapaClientes,
  Calendario,
  Portfolio,
  // Prospecção & Atividades
  Atividades,
  Cadencias,
  QuoteCadencias,
  PoliticaFrete,
  PoliticaPrazo,
  Tarefas,
  DealsEsquecidos,
  ICP,
  FonteLeads,
  Playbooks,
  FollowUpInteligente,
  FollowUpAudit,
  Sequences,
  BulkComposer,
  SendTimeOptimization,
  EmailEngagementScoring,
  AccountBasedEngagement,
  AccountDetail,
  PowerDialer,
  LeadScoring,
  Multichannel,
  EmailTracking,
  Automacoes,
  ConversationalIntelligence,
  ConversationalIntelligenceHub,
  ConversationalIntelligenceRecordings,
  RevenueIntelligence,
  RevenueForecast,
  RevenueForecastV2,
  AccountBasedSelling,
  AutomationBuilder,
  AutomacaoInteligente,
  // Vendas & Comercial
  Orcamentos,
  AssinaturaDigital,
  Fornecedores,
  ComparadorPrecos,
  Comissoes,
  Agenda,
  AdminComissoes,
  CommissionRules,
  AdminPremiacoes,
  AdminAuditoriaPremiacoes,
  AdminFilaTarefasAutomaticas,
  AdminRegrasInatividade,
  AdminAlertasChurn,
  AdminHistoricoAlertasChurn,
  AdminSupressaoEmails,
  AdminSolicitacoesTitular,
  MinhasPremiacoes,
  ApprovalWorkflows,
  Webhooks,
  AuditLogs,
  SLATracking,
  LeadRouting,
  Workflows,
  // Analytics & BI
  Analytics,
  Relatorios,
  BIVendedor,
  BIGestor,
  BISDR,
  BICloser,
  RelatorioAtividades,
  RelatoriosEmail,
  RelatoriosExecutivos,
  ScheduledReports,
  CustomReports,
  ROIDashboard,
  ForecastPonderado,
  PrevisaoDemanda,
  FunnelAnalysis,
  InteligenciaPreditiva,
  TopProductsRanking,
  PriceEvolution,
  CategoryMetrics,
  HistoricalBenchmark,
  ClientHealthScore,
  CoachingInteligente,
  RevOpsHub,
  FunnelReport,
  CohortReport,
  EmbedReport,
  PurchaseIntelligence,
  DealIntelligence,
  WinLossIntelligence,
  ABCAnalysisPage,
  ClosingTimePage,
  DealVelocityPage,
  EvolutionCurvesPage,
  ObjectionsLibraryPage,
  WinLossAnalysisPage,
  EmailAnalyticsPage,
  GamifiedProfilePage,
  BadgesGalleryPage,
  Intelligence,
  BusinessIntelligencePage,
  // Gamificação & Social
  RankingCompetitivo,
  ArenaCompetitiva,
  RaceArena,
  RaceArenaCloser,
  RaceArenaSDR,
  RaceArenaAdmin,
  RaceArenaTV,
  RaceArenaGarage,
  RaceArenaCareer,
  DesafiosSemanais,
  HistoricoDesafiosDiarios,
  VictoryFeedPage,
  CompetitiveSeasonsAdmin,
  TeamActivityFeed,
  // Gestão
  Vendedores,
  Metas,
  MetasAtividades,
  Times,
  Territorios,
  Estoque,
  NPSDashboard,
  Deduplication,
  ImportExport,
  OnboardingTracking,
  InactivityTriggers,
  // Ferramentas & IA
  Assistente,
  MeuAssistente,
  Notificacoes,
  Configuracoes,
  SmartSearch,
  AskAnything,
  SemanticSearch,
  AIAgents,
  // Admin
  AdminDashboard,
  AdminTasksPage,
  AdminTelemetria,
  AdminSaudeSecrets,
  FeatureFlagsAdmin,
  SecurityDashboard,
  WebhooksDeadLettersAdmin,
  WebhookTimelinePage,
  WebhookAlertHistoryPage,
  WebhookAlertSettingsPage,
  AdminConexoesPage,
  AdminV4CallbacksPage,
  AdminCreditAnalysisPage,
  AdminQuoteSyncInboundPage,
  AdminDesignInboundPage,
  AdminQuoteConversionsPage,
  AdminSaudeOperacionalPage,
  AdminSegurancaPage,
  AdminCoachingConfigPage,
  AdminApostasPage,
  EmbeddedReportByTokenPage,
  AdminRegrasDePrecoPage,
  AdminCalendarioFeriadosPage,
  AdminExperimentosPage,
  AdminPlatformSLOPage,
  AdminWebVitalsPage,
  AdminRankingApiPlaygroundPage,
  AdminComercial,
  AlcadaDesconto,
  RegrasDoOrcamento,
  UsageAnalytics,
  Competencias,
  CustomerSuccessHubPage,
  SalesEnablementHubPage,
  PricingIntelligenceHubPage,
  TerritoryOptimizationHubPage,
  CustomerSuccess360Page,
  // Entry Point & Special Pages
  Index,
  RaceSpectator,
  OrderDetailPage,
  EnviosParciais,
  SalesReportPage,
  AcompanhamentoPedidos,
  AcompanhamentoPedidoDetalhe,
  MomentosCriticos,
  AlteracoesDePedido,
  Devolucoes,
} from './lazyPages';

// Helper to wrap admin-only routes
const Admin = React.memo(({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute requiredRole="admin">{children}</ProtectedRoute>
));
Admin.displayName = 'AdminWrapper';

const Manager = React.memo(({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute requireAdminOrManager>{children}</ProtectedRoute>
));
Manager.displayName = 'ManagerWrapper';

// Regra comercial (frete, prazo): gestor e Coordenador Comercial.
const GestorComercial = React.memo(({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute requiredRole={['admin', 'manager', 'coordenador_comercial']}>
    {children}
  </ProtectedRoute>
));
GestorComercial.displayName = 'GestorComercialWrapper';
// Admin, gestor ou Coordenador Comercial (TAREFA 14/12/2026: alcada de desconto).
const ComercialApprover = React.memo(({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute requireCommercialApproval>{children}</ProtectedRoute>
));
ComercialApprover.displayName = 'ComercialApproverWrapper';

// Regras do orçamento: quem gere a regra e a Coordenação do Financeiro, que decide a fila.
const FilaDoPedidoMinimo = React.memo(({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute
    requiredRole={['admin', 'manager', 'coordenador_comercial', 'coordenador_financeiro']}
  >
    {children}
  </ProtectedRoute>
));
FilaDoPedidoMinimo.displayName = 'FilaDoPedidoMinimoWrapper';

// Redireciona links legados /contas/:id para o detalhe de conta canônico.
const LegacyAccountRedirect = () => {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={id ? `/engagement/abm/${id}` : '/engagement/abm'} replace />;
};

export function AppRoutes() {
  return (
    <Suspense fallback={<SmartSkeleton />}>
      <Routes>
        {/* Public auth routes */}
        <Route path="/auth" element={<Auth />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Public embedded report route (no layout, no auth) */}
        <Route path="/embed/report/:token" element={<EmbedReport />} />

        {/* Race Arena TV — fullscreen, sem MainLayout (autenticação herdada via ProtectedRoute) */}
        <Route
          path="/race-arena/tv"
          element={
            <ProtectedRoute>
              <RaceArenaTV />
            </ProtectedRoute>
          }
        />

        {/* Race Arena Spectator — público, sem dados sensíveis */}
        <Route path="/race-arena/spectator/:seasonId" element={<RaceSpectator />} />

        {/* App routes within MainLayout — globally protected */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <MainLayout>
                <ErrorBoundary>
                  <Suspense fallback={null}>
                    <PageTransition>
                      <Routes>
                        {/* ─── Dashboards ────────────────────────────── */}
                        <Route
                          path="/"
                          element={<Navigate to="/dashboard/visao-geral" replace />}
                        />
                        <Route path="/dashboard" element={<Index />} />
                        <Route path="/dashboard/:section" element={<Index />} />
                        <Route path="/dashboard/*" element={<NotFound />} />

                        <Route path="/sdr" element={<SDRDashboard />} />
                        <Route path="/closer" element={<CloserDashboard />} />
                        <Route path="/dashboard-custom" element={<DashboardCustom />} />
                        <Route path="/vendedor/:id" element={<VendedorDashboard />} />

                        <Route path="/docs" element={<Docs />} />

                        {/* ─── CRM Core ─────────────────────────────── */}
                        <Route path="/vendas" element={<Vendas />} />
                        <Route path="/clientes" element={<Clientes />} />
                        <Route path="/produtos" element={<Produtos />} />
                        <Route path="/pipeline" element={<Pipeline />} />
                        <Route path="/kanban-clientes" element={<KanbanClientes />} />
                        <Route path="/mapa-clientes" element={<MapaClientes />} />
                        <Route path="/calendario" element={<Calendario />} />
                        <Route
                          path="/portfolio"
                          element={
                            <Manager>
                              <Portfolio />
                            </Manager>
                          }
                        />

                        {/* ─── Prospecção & Atividades ───────────────── */}
                        <Route path="/atividades" element={<Atividades />} />
                        <Route path="/cadencias" element={<Cadencias />} />
                        <Route
                          path="/cadencias-orcamentos"
                          element={<QuoteCadencias />}
                        />
                        <Route
                          path="/politica-frete"
                          element={
                            <GestorComercial>
                              <PoliticaFrete />
                            </GestorComercial>
                          }
                        />
                        <Route
                          path="/politica-prazo"
                          element={
                            <GestorComercial>
                              <PoliticaPrazo />
                            </GestorComercial>
                          }
                        />
                        <Route path="/tarefas" element={<Tarefas />} />
                        <Route
                          path="/deals-esquecidos"
                          element={
                            <Manager>
                              <DealsEsquecidos />
                            </Manager>
                          }
                        />
                        <Route
                          path="/icp"
                          element={
                            <Manager>
                              <ICP />
                            </Manager>
                          }
                        />
                        <Route
                          path="/fonte-leads"
                          element={
                            <Manager>
                              <FonteLeads />
                            </Manager>
                          }
                        />
                        <Route
                          path="/playbooks"
                          element={
                            <Manager>
                              <Playbooks />
                            </Manager>
                          }
                        />
                        <Route path="/follow-up" element={<FollowUpInteligente />} />
                        <Route
                          path="/follow-up/audit"
                          element={
                            <Manager>
                              <FollowUpAudit />
                            </Manager>
                          }
                        />
                        <Route path="/sequences" element={<Sequences />} />
                        <Route
                          path="/engagement/bulk-composer"
                          element={<BulkComposer />}
                        />
                        <Route
                          path="/engagement/send-time"
                          element={<SendTimeOptimization />}
                        />
                        <Route
                          path="/engagement/email-scoring"
                          element={<EmailEngagementScoring />}
                        />
                        <Route
                          path="/engagement/abm"
                          element={<AccountBasedEngagement />}
                        />
                        <Route
                          path="/engagement/abm/:accountId"
                          element={<AccountDetail />}
                        />
                        <Route path="/engagement/dialer" element={<PowerDialer />} />
                        <Route path="/lead-scoring" element={<LeadScoring />} />
                        <Route path="/multichannel" element={<Multichannel />} />
                        <Route path="/email-tracking" element={<EmailTracking />} />
                        <Route path="/automacoes" element={<Automacoes />} />
                        <Route
                          path="/conversational-intelligence"
                          element={<ConversationalIntelligence />}
                        />
                        <Route
                          path="/conversational-intelligence/gravacoes"
                          element={<ConversationalIntelligenceRecordings />}
                        />
                        <Route
                          path="/conversational-intelligence/insights"
                          element={<ConversationalIntelligenceHub />}
                        />
                        <Route path="/momentos-criticos" element={<MomentosCriticos />} />
                        <Route
                          path="/revenue-intelligence"
                          element={
                            <Manager>
                              <RevenueIntelligence />
                            </Manager>
                          }
                        />
                        <Route
                          path="/revenue-forecast"
                          element={
                            <Manager>
                              <RevenueForecast />
                            </Manager>
                          }
                        />
                        <Route
                          path="/revenue-forecast-v2"
                          element={
                            <Manager>
                              <RevenueForecastV2 />
                            </Manager>
                          }
                        />
                        <Route path="/abm" element={<AccountBasedSelling />} />
                        <Route
                          path="/workflow-builder"
                          element={
                            <Manager>
                              <AutomationBuilder />
                            </Manager>
                          }
                        />
                        <Route
                          path="/automacao-inteligente"
                          element={
                            <Manager>
                              <AutomacaoInteligente />
                            </Manager>
                          }
                        />
                        <Route
                          path="/coaching-inteligente"
                          element={
                            <Manager>
                              <CoachingInteligente />
                            </Manager>
                          }
                        />

                        {/* ─── Vendas & Comercial ────────────────────── */}
                        <Route path="/orcamentos" element={<Orcamentos />} />
                        <Route
                          path="/assinatura-digital"
                          element={
                            <Manager>
                              <AssinaturaDigital />
                            </Manager>
                          }
                        />
                        <Route
                          path="/fornecedores"
                          element={
                            <Manager>
                              <Fornecedores />
                            </Manager>
                          }
                        />
                        <Route
                          path="/comparador-precos"
                          element={
                            <Manager>
                              <ComparadorPrecos />
                            </Manager>
                          }
                        />
                        <Route path="/comissoes" element={<Comissoes />} />
                        <Route path="/agenda" element={<Agenda />} />
                        <Route
                          path="/admin/comissoes"
                          element={
                            <Manager>
                              <AdminComissoes />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/regras-comissao"
                          element={
                            <Manager>
                              <CommissionRules />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/premiacoes"
                          element={
                            <Manager>
                              <AdminPremiacoes />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/premiacoes/auditoria"
                          element={
                            <Manager>
                              <AdminAuditoriaPremiacoes />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/fila-tarefas-automaticas"
                          element={
                            <Manager>
                              <AdminFilaTarefasAutomaticas />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/regras-inatividade"
                          element={
                            <Manager>
                              <AdminRegrasInatividade />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/alertas-churn"
                          element={
                            <Manager>
                              <AdminAlertasChurn />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/alertas-churn/historico"
                          element={
                            <Manager>
                              <AdminHistoricoAlertasChurn />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/supressao-emails"
                          element={
                            <Admin>
                              <AdminSupressaoEmails />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/solicitacoes-titular"
                          element={
                            <Manager>
                              <AdminSolicitacoesTitular />
                            </Manager>
                          }
                        />
                        <Route path="/minhas-premiacoes" element={<MinhasPremiacoes />} />

                        <Route path="/aprovacoes" element={<ApprovalWorkflows />} />
                        <Route
                          path="/webhooks"
                          element={
                            <Manager>
                              <Webhooks />
                            </Manager>
                          }
                        />
                        {/* Trilha de auditoria é <Admin> e não <Manager>: a
                            RLS de audit_logs só libera SELECT para admin
                            (policy "Admins can view audit logs"), então o
                            gestor entrava na rota e via lista vazia, como se
                            não houvesse registro nenhum. Alinhado pelo lado
                            restritivo — trilha de auditoria é de admin. */}
                        <Route
                          path="/audit-logs"
                          element={
                            <Admin>
                              <AuditLogs />
                            </Admin>
                          }
                        />
                        <Route
                          path="/sla-tracking"
                          element={
                            <Manager>
                              <SLATracking />
                            </Manager>
                          }
                        />
                        <Route
                          path="/lead-routing"
                          element={
                            <Manager>
                              <LeadRouting />
                            </Manager>
                          }
                        />
                        <Route
                          path="/workflows"
                          element={
                            <Manager>
                              <Workflows />
                            </Manager>
                          }
                        />

                        {/* ─── Analytics & BI ────────────────────────── */}
                        <Route
                          path="/analytics"
                          element={
                            <Manager>
                              <Analytics />
                            </Manager>
                          }
                        />
                        <Route
                          path="/analytics/abc"
                          element={
                            <Manager>
                              <ABCAnalysisPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/analytics/closing-time"
                          element={
                            <Manager>
                              <ClosingTimePage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/analytics/deal-velocity"
                          element={
                            <Manager>
                              <DealVelocityPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/analytics/evolution"
                          element={
                            <Manager>
                              <EvolutionCurvesPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/analytics/objections"
                          element={
                            <Manager>
                              <ObjectionsLibraryPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/analytics/win-loss"
                          element={
                            <Manager>
                              <WinLossAnalysisPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/relatorios"
                          element={
                            <Manager>
                              <Relatorios />
                            </Manager>
                          }
                        />
                        <Route path="/bi-vendedor" element={<BIVendedor />} />
                        <Route path="/bi-sdr" element={<BISDR />} />
                        <Route path="/bi-closer" element={<BICloser />} />
                        <Route
                          path="/bi-gestor"
                          element={
                            <Manager>
                              <BIGestor />
                            </Manager>
                          }
                        />
                        <Route
                          path="/relatorio-atividades"
                          element={
                            <Manager>
                              <RelatorioAtividades />
                            </Manager>
                          }
                        />
                        <Route path="/relatorios-email" element={<RelatoriosEmail />} />
                        <Route
                          path="/analytics/emails"
                          element={
                            <Manager>
                              <EmailAnalyticsPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/relatorios-executivos"
                          element={
                            <Manager>
                              <RelatoriosExecutivos />
                            </Manager>
                          }
                        />
                        <Route
                          path="/relatorios-agendados"
                          element={
                            <Manager>
                              <ScheduledReports />
                            </Manager>
                          }
                        />
                        <Route path="/relatorios-custom" element={<CustomReports />} />
                        <Route
                          path="/relatorios-custom/link/:token"
                          element={<EmbeddedReportByTokenPage />}
                        />
                        <Route
                          path="/relatorios-custom/:id"
                          element={<CustomReports />}
                        />
                        <Route
                          path="/roi"
                          element={
                            <Manager>
                              <ROIDashboard />
                            </Manager>
                          }
                        />
                        <Route
                          path="/forecast"
                          element={
                            <Manager>
                              <ForecastPonderado />
                            </Manager>
                          }
                        />
                        <Route
                          path="/previsao-demanda"
                          element={
                            <Manager>
                              <PrevisaoDemanda />
                            </Manager>
                          }
                        />
                        <Route
                          path="/inteligencia-preditiva"
                          element={<InteligenciaPreditiva />}
                        />
                        <Route
                          path="/inteligencia-compras"
                          element={<PurchaseIntelligence />}
                        />
                        <Route path="/deal-intelligence" element={<DealIntelligence />} />
                        <Route
                          path="/win-loss-intelligence"
                          element={<WinLossIntelligence />}
                        />
                        <Route
                          path="/revops"
                          element={
                            <Manager>
                              <RevOpsHub />
                            </Manager>
                          }
                        />
                        <Route path="/inteligencia" element={<Intelligence />} />
                        <Route path="/funil" element={<FunnelAnalysis />} />
                        <Route
                          path="/ferramentas/bi"
                          element={
                            <Manager>
                              <BusinessIntelligencePage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/relatorios/vendas"
                          element={
                            <ProtectedRoute>
                              <SalesReportPage />
                            </ProtectedRoute>
                          }
                        />
                        <Route path="/top-produtos" element={<TopProductsRanking />} />
                        <Route
                          path="/evolucao-precos"
                          element={
                            <Manager>
                              <PriceEvolution />
                            </Manager>
                          }
                        />
                        <Route path="/metricas-categoria" element={<CategoryMetrics />} />
                        <Route path="/benchmarking" element={<HistoricalBenchmark />} />
                        <Route path="/health-score" element={<ClientHealthScore />} />
                        <Route
                          path="/customer-success"
                          element={
                            <Manager>
                              <CustomerSuccessHubPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/sales-enablement"
                          element={<SalesEnablementHubPage />}
                        />
                        <Route
                          path="/pricing-intelligence"
                          element={
                            <Manager>
                              <PricingIntelligenceHubPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/territory-optimization"
                          element={
                            <Manager>
                              <TerritoryOptimizationHubPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/customer-success-360"
                          element={
                            <Manager>
                              <CustomerSuccess360Page />
                            </Manager>
                          }
                        />
                        <Route path="/competencias" element={<Competencias />} />

                        {/* ─── Gamificação & Social ──────────────────── */}
                        <Route path="/ranking" element={<RankingCompetitivo />} />
                        <Route
                          path="/gamificacao/badges"
                          element={<BadgesGalleryPage />}
                        />
                        <Route path="/perfil-gamer" element={<GamifiedProfilePage />} />
                        <Route path="/arena" element={<ArenaCompetitiva />} />
                        <Route
                          path="/relatorios/funil"
                          element={
                            <Manager>
                              <FunnelReport />
                            </Manager>
                          }
                        />
                        <Route
                          path="/relatorios/cohort"
                          element={
                            <Manager>
                              <CohortReport />
                            </Manager>
                          }
                        />
                        <Route
                          path="/race-arena"
                          element={
                            <RaceTransitionWrapper>
                              <RaceArena />
                            </RaceTransitionWrapper>
                          }
                        />
                        <Route
                          path="/race-arena/closer"
                          element={
                            <Manager>
                              <RaceTransitionWrapper>
                                <RaceArenaCloser />
                              </RaceTransitionWrapper>
                            </Manager>
                          }
                        />
                        <Route
                          path="/race-arena/sdr"
                          element={
                            <Manager>
                              <RaceTransitionWrapper>
                                <RaceArenaSDR />
                              </RaceTransitionWrapper>
                            </Manager>
                          }
                        />
                        <Route
                          path="/race-arena/garage"
                          element={
                            <RaceTransitionWrapper>
                              <RaceArenaGarage />
                            </RaceTransitionWrapper>
                          }
                        />
                        <Route
                          path="/race-arena/career"
                          element={
                            <RaceTransitionWrapper>
                              <RaceArenaCareer />
                            </RaceTransitionWrapper>
                          }
                        />
                        <Route
                          path="/admin/race-arena"
                          element={
                            <Admin>
                              <RaceArenaAdmin />
                            </Admin>
                          }
                        />
                        <Route path="/desafios" element={<DesafiosSemanais />} />
                        <Route
                          path="/desafios-diarios"
                          element={<HistoricoDesafiosDiarios />}
                        />
                        <Route path="/victory-feed" element={<VictoryFeedPage />} />
                        <Route
                          path="/competitive-seasons"
                          element={
                            <Manager>
                              <CompetitiveSeasonsAdmin />
                            </Manager>
                          }
                        />
                        <Route path="/team-activity" element={<TeamActivityFeed />} />

                        {/* ─── Gestão ────────────────────────────────── */}
                        <Route
                          path="/vendedores"
                          element={
                            <Manager>
                              <Vendedores />
                            </Manager>
                          }
                        />
                        <Route
                          path="/metas"
                          element={
                            <Manager>
                              <Metas />
                            </Manager>
                          }
                        />
                        <Route path="/metas-atividades" element={<MetasAtividades />} />
                        <Route
                          path="/times"
                          element={
                            <Manager>
                              <Times />
                            </Manager>
                          }
                        />
                        <Route path="/territorios" element={<Territorios />} />
                        <Route
                          path="/estoque"
                          element={
                            <Manager>
                              <Estoque />
                            </Manager>
                          }
                        />
                        <Route path="/nps" element={<NPSDashboard />} />
                        <Route
                          path="/deduplicacao"
                          element={
                            <Manager>
                              <Deduplication />
                            </Manager>
                          }
                        />
                        <Route
                          path="/importar-exportar"
                          element={
                            <Manager>
                              <ImportExport />
                            </Manager>
                          }
                        />
                        <Route
                          path="/onboarding-tracking"
                          element={<OnboardingTracking />}
                        />
                        <Route
                          path="/gatilhos-inatividade"
                          element={
                            <Manager>
                              <InactivityTriggers />
                            </Manager>
                          }
                        />

                        {/* ─── Ferramentas & IA ──────────────────────── */}
                        <Route path="/assistente" element={<Assistente />} />
                        <Route path="/meu-assistente" element={<MeuAssistente />} />
                        <Route path="/perguntar" element={<AskAnything />} />
                        <Route path="/busca-inteligente" element={<SmartSearch />} />
                        <Route path="/busca" element={<SemanticSearch />} />
                        <Route path="/agentes" element={<AIAgents />} />
                        <Route path="/notificacoes" element={<Notificacoes />} />
                        <Route path="/configuracoes" element={<Configuracoes />} />

                        {/* ─── Admin ─────────────────────────────────── */}
                        <Route
                          path="/admin"
                          element={
                            <Admin>
                              <AdminDashboard />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/conexoes"
                          element={
                            <Admin>
                              <AdminConexoesPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/v4-callbacks"
                          element={
                            <Admin>
                              <AdminV4CallbacksPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/analise-credito"
                          element={
                            <Admin>
                              <AdminCreditAnalysisPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/quote-sync-inbound"
                          element={
                            <Admin>
                              <AdminQuoteSyncInboundPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/design-inbound"
                          element={
                            <Admin>
                              <AdminDesignInboundPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/quote-conversions"
                          element={
                            <Admin>
                              <AdminQuoteConversionsPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/saude-operacional"
                          element={
                            <Admin>
                              <AdminSaudeOperacionalPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/regras-de-preco"
                          element={
                            <Manager>
                              <AdminRegrasDePrecoPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/calendario-feriados"
                          element={
                            <Manager>
                              <AdminCalendarioFeriadosPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/experimentos"
                          element={
                            <Manager>
                              <AdminExperimentosPage />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/coaching-config"
                          element={
                            <Admin>
                              <AdminCoachingConfigPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/apostas"
                          element={
                            <Admin>
                              <AdminApostasPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/seguranca"
                          element={
                            <Admin>
                              <AdminSegurancaPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/platform-slo"
                          element={
                            <Admin>
                              <AdminPlatformSLOPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/web-vitals"
                          element={
                            <Admin>
                              <AdminWebVitalsPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/ranking-api"
                          element={
                            <Admin>
                              <AdminRankingApiPlaygroundPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/telemetria"
                          element={
                            <Manager>
                              <AdminTelemetria />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/saude-secrets"
                          element={
                            <Admin>
                              <AdminSaudeSecrets />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/comercial"
                          element={
                            <Manager>
                              <AdminComercial />
                            </Manager>
                          }
                        />
                        <Route
                          path="/admin/envios-parciais"
                          element={
                            <ComercialApprover>
                              <EnviosParciais />
                            </ComercialApprover>
                          }
                        />
                        <Route
                          path="/admin/alcada-desconto"
                          element={
                            <ComercialApprover>
                              <AlcadaDesconto />
                            </ComercialApprover>
                          }
                        />
                        <Route
                          path="/admin/regras-do-orcamento"
                          element={
                            <FilaDoPedidoMinimo>
                              <RegrasDoOrcamento />
                            </FilaDoPedidoMinimo>
                          }
                        />
                        <Route
                          path="/usage-analytics"
                          element={
                            <Admin>
                              <UsageAnalytics />
                            </Admin>
                          }
                        />
                        <Route
                          path="/feature-flags"
                          element={
                            <Admin>
                              <FeatureFlagsAdmin />
                            </Admin>
                          }
                        />
                        <Route
                          path="/seguranca"
                          element={
                            <Admin>
                              <SecurityDashboard />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/tarefas"
                          element={
                            <Admin>
                              <AdminTasksPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/webhooks-dead-letters"
                          element={
                            <Admin>
                              <WebhooksDeadLettersAdmin />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/webhooks-timeline"
                          element={
                            <Admin>
                              <WebhookTimelinePage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/webhooks-alert-history"
                          element={
                            <Admin>
                              <WebhookAlertHistoryPage />
                            </Admin>
                          }
                        />
                        <Route
                          path="/admin/webhooks-alert-settings"
                          element={
                            <Admin>
                              <WebhookAlertSettingsPage />
                            </Admin>
                          }
                        />

                        {/* ─── Meus Pedidos ──────────────────────────── */}
                        {/* Lista canônica é Acompanhamento de Pedidos */}
                        <Route
                          path="/meus-pedidos"
                          element={<Navigate to="/acompanhamento-pedidos" replace />}
                        />
                        <Route
                          path="/meus-pedidos/:id"
                          element={
                            <ProtectedRoute>
                              <OrderDetailPage />
                            </ProtectedRoute>
                          }
                        />

                        {/* ─── Links legados (detalhe por id) ────────── */}
                        <Route
                          path="/vendas/:id"
                          element={<Navigate to="/vendas" replace />}
                        />
                        <Route path="/contas/:id" element={<LegacyAccountRedirect />} />

                        {/* ─── Acompanhamento de Pedidos (full lifecycle) ─ */}
                        <Route
                          path="/acompanhamento-pedidos"
                          element={
                            <ProtectedRoute>
                              <AcompanhamentoPedidos />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/acompanhamento-pedidos/:id"
                          element={
                            <ProtectedRoute>
                              <AcompanhamentoPedidoDetalhe />
                            </ProtectedRoute>
                          }
                        />

                        <Route
                          path="/alteracoes-de-pedido"
                          element={
                            <ProtectedRoute>
                              <AlteracoesDePedido />
                            </ProtectedRoute>
                          }
                        />

                        <Route
                          path="/devolucoes"
                          element={
                            <ProtectedRoute>
                              <Devolucoes />
                            </ProtectedRoute>
                          }
                        />

                        {/* ─── System ────────────────────────────────── */}
                        <Route path="/acesso-negado" element={<AccessDenied />} />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </PageTransition>
                  </Suspense>
                </ErrorBoundary>
              </MainLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </Suspense>
  );
}
