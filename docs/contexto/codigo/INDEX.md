# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `58cab963272657f1eae22447b7bd11d6b1a906ba` (2027-01-02T11:02:57-03:00).

## Como usar (leia antes de planejar ou executar qualquer tarefa)
1. **Tela/rota/menu** → `rotas.json` (url/vista/menu → arquivo → hooks → tabelas → edges; `rotas_http_backend` para APIs) e `modulos.json` (módulo inteiro + dependências entre módulos).
2. **Hook/serviço/lógica** → `hooks.json`, `logica.json` (quem usa, o que toca, se tem teste).
3. **Edge function / serverless** → `edge-functions.json` (verify_jwt, tabelas, env, quem chama, órfãs).
4. **Banco** → `banco.json` (colunas, RLS, policies, índices, FKs, triggers, cron jobs, buckets, drift migration×types, uso no código) — visão do código; para o banco vivo use o MCP.
5. **Antes de criar arquivo** → `convencoes.json` (onde ficam as coisas, nomenclatura, alias), `componentes.json` (nomes duplicados, órfãos), `grafo.json` (hubs, ciclos de import) e `grafo-graphify.json` (grafo por AST: comunidades, símbolos mais chamados, comunidade de cada arquivo).
6. **CI/scripts/deploy/env/integrações/permissões/flags** → `ferramentas.json` e `scripts.json`.
7. **Antes de abrir PR** → `testes.json` (o que tem e não tem teste, onde os testes ficam), `baseline.json` (alertas, TODOs, hotspots, últimos commits).
Os JSONs são grandes: filtre com `grep`/`jq` pelo caminho/arquivo/tabela da sua tarefa; não carregue tudo.

## Stack
- linguagens: TypeScript (3558), SQL (1232), Markdown (322), JavaScript (100), JSON (41), YAML (37), Shell (8), Python (6)
- linguagem_principal: TypeScript
- framework: React
- backend_http: n/d
- bundler: Vite
- roteador: react-router
- banco: Supabase
- testes: vitest, playwright
- ui: tailwind, radix/shadcn
- estado: react-query
- gerenciador_pacotes: npm
- node: 22
- python: n/d
- deploy: vercel
- monorepo: n/d
- pastas_fonte: src

## Números
| item | qtd |
|---|---|
| arquivos_total | 5359 |
| arquivos_codigo | 3662 |
| linhas_codigo | 599713 |
| rotas | 190 |
| rotas_http_backend | 12 |
| vistas_por_id | 0 |
| itens_menu | 187 |
| modulos | 208 |
| componentes | 1463 |
| hooks | 603 |
| edge_functions | 191 |
| tabelas | 477 |
| migrations | 1061 |
| cron_jobs | 81 |
| testes | 889 |
| workflows | 35 |
| scripts | 92 |
| docs_md | 322 |

## Onde ficam as coisas
- telas: src/pages (185)
- componentes: src/components (1260), src/pages (194), src/contexts (7)
- hooks: src/hooks (582), src/components (13), src/contexts (6)
- servicos_logica: src/lib (104), src/services (6), src/config (4)
- testes: co-localizado (*.test) (677), tests/ (61), outro (25)
- edge_functions: supabase/functions
- migrations: supabase/migrations
- scripts: scripts/graphify (9), scripts/ci (6), scripts/inventario (5)
- docs: docs (56), (raiz) (12), .github (2)
- nomenclatura: {"componentes":"PascalCase (97%)","hooks":"use + PascalCase","servicos":"camelCase (98%)","edge_functions":"kebab-case (99%)","tabelas":"snake_case (89%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| components/achievements | 0 | 0 | 5 | 8 | 0 | 5 |
| components/activities | 0 | 0 | 24 | 30 | 3 | 19 |
| components/admin | 0 | 0 | 86 | 89 | 9 | 56 |
| components/agents | 0 | 0 | 5 | 3 | 0 | 1 |
| components/analytics | 0 | 0 | 57 | 43 | 4 | 29 |
| components/assistant | 0 | 0 | 14 | 19 | 6 | 18 |
| components/atoms | 0 | 0 | 6 | 2 | 0 | 1 |
| components/auth | 0 | 0 | 7 | 14 | 2 | 10 |
| components/bi | 0 | 0 | 30 | 11 | 0 | 5 |
| components/cadences | 0 | 0 | 25 | 68 | 4 | 28 |
| components/clients | 0 | 0 | 20 | 21 | 4 | 17 |
| components/closer | 0 | 0 | 8 | 14 | 2 | 12 |
| components/coaching | 0 | 0 | 27 | 26 | 5 | 11 |
| components/competitive | 0 | 0 | 40 | 52 | 2 | 47 |
| components/conversation-intelligence | 0 | 0 | 6 | 3 | 1 | 1 |
| components/conversational | 0 | 0 | 68 | 75 | 18 | 40 |
| components/customer-success | 0 | 0 | 22 | 39 | 10 | 16 |
| components/dashboard | 0 | 0 | 59 | 128 | 12 | 87 |
| components/deal-intelligence | 0 | 0 | 49 | 38 | 10 | 26 |
| components/deal-workspace | 0 | 0 | 8 | 22 | 2 | 13 |
| components/dialer | 0 | 0 | 8 | 21 | 4 | 16 |
| components/email | 0 | 0 | 10 | 20 | 5 | 10 |
| components/engagement | 0 | 0 | 20 | 32 | 8 | 19 |
| components/executive-briefing | 0 | 0 | 6 | 11 | 3 | 8 |
| components/follow-up | 0 | 0 | 7 | 1 | 0 | 1 |
| components/forecast | 0 | 0 | 7 | 1 | 1 | 2 |
| components/gamification | 0 | 0 | 26 | 39 | 3 | 21 |
| components/goals | 0 | 0 | 6 | 3 | 0 | 3 |
| components/icp | 0 | 0 | 5 | 8 | 0 | 3 |
| components/intelligence | 0 | 0 | 10 | 10 | 3 | 6 |
| components/lead-routing | 0 | 0 | 7 | 7 | 0 | 4 |
| components/lead-scoring | 0 | 0 | 13 | 5 | 1 | 8 |
| components/multichannel | 0 | 0 | 11 | 21 | 5 | 10 |
| components/navigation | 0 | 0 | 9 | 477 | 40 | 200 |
| components/nlq | 0 | 0 | 5 | 1 | 1 | 0 |
| components/orders | 0 | 0 | 18 | 37 | 2 | 14 |
| components/pipeline | 0 | 0 | 34 | 85 | 6 | 40 |
| components/pipeline-pulse | 0 | 0 | 7 | 2 | 1 | 1 |
| components/playbooks | 0 | 0 | 6 | 8 | 0 | 3 |
| components/portfolio | 0 | 0 | 11 | 19 | 0 | 7 |
| components/pricing | 0 | 0 | 14 | 10 | 1 | 6 |
| components/purchase-intelligence | 0 | 0 | 13 | 7 | 1 | 9 |
| components/quotes | 0 | 0 | 10 | 60 | 4 | 21 |
| components/race | 0 | 0 | 106 | 63 | 5 | 25 |
| components/ranking | 0 | 0 | 5 | 10 | 3 | 7 |
| components/reporting | 0 | 0 | 19 | 39 | 3 | 17 |
| components/reports | 0 | 0 | 14 | 13 | 2 | 13 |
| components/revenue-intelligence | 0 | 0 | 37 | 69 | 19 | 38 |
| components/sales | 0 | 0 | 20 | 66 | 6 | 36 |
| components/sdr | 0 | 0 | 26 | 38 | 5 | 30 |
| components/security | 0 | 0 | 25 | 28 | 6 | 22 |
| components/semantic | 0 | 0 | 5 | 10 | 2 | 7 |
| components/sequences | 0 | 0 | 21 | 42 | 10 | 22 |
| components/settings | 0 | 0 | 29 | 40 | 7 | 31 |
| components/shared | 0 | 0 | 10 | 15 | 2 | 13 |
| components/skeletons | 0 | 0 | 5 | 1 | 0 | 0 |
| components/tasks | 0 | 0 | 8 | 26 | 5 | 15 |
| components/ui | 0 | 0 | 45 | 5 | 0 | 0 |
| components/vendedor | 0 | 0 | 11 | 18 | 2 | 16 |
| components/vendedores | 0 | 0 | 13 | 4 | 0 | 2 |
| components/win-loss | 0 | 0 | 63 | 55 | 8 | 29 |
| contexts | 0 | 0 | 7 | 11 | 2 | 6 |
| hooks | 0 | 0 | 160 | 242 | 26 | 123 |
| hooks/activities | 0 | 0 | 5 | 6 | 0 | 4 |
| hooks/admin | 0 | 0 | 24 | 80 | 6 | 48 |
| hooks/admin-tasks | 0 | 0 | 6 | 0 | 0 | 5 |
| hooks/assistant | 0 | 0 | 5 | 4 | 1 | 2 |
| hooks/bi | 0 | 0 | 19 | 18 | 2 | 20 |
| hooks/cadences | 0 | 0 | 22 | 63 | 2 | 18 |
| hooks/coaching | 0 | 0 | 5 | 9 | 4 | 9 |
| hooks/comercial | 0 | 0 | 5 | 36 | 1 | 12 |
| hooks/conversational | 0 | 0 | 19 | 53 | 12 | 22 |
| hooks/crm | 0 | 0 | 8 | 9 | 1 | 5 |
| hooks/customer-success | 0 | 0 | 11 | 33 | 2 | 15 |
| hooks/dashboard | 0 | 0 | 12 | 16 | 2 | 18 |
| hooks/deal-intelligence | 0 | 0 | 10 | 2 | 9 | 18 |
| hooks/deal-workspace | 0 | 0 | 6 | 20 | 2 | 12 |
| hooks/email | 0 | 0 | 12 | 15 | 3 | 3 |
| hooks/engagement | 0 | 0 | 7 | 25 | 6 | 12 |
| hooks/gamification | 0 | 0 | 24 | 48 | 2 | 30 |
| hooks/orders | 0 | 0 | 11 | 23 | 0 | 7 |
| hooks/pipeline | 0 | 0 | 5 | 5 | 0 | 5 |
| hooks/race | 0 | 0 | 50 | 65 | 5 | 25 |
| hooks/reporting | 0 | 0 | 12 | 28 | 3 | 10 |
| hooks/reports | 0 | 0 | 6 | 17 | 2 | 11 |
| hooks/revenue | 0 | 0 | 6 | 21 | 4 | 13 |
| hooks/sales | 0 | 0 | 21 | 45 | 5 | 38 |
| hooks/security | 0 | 0 | 5 | 18 | 0 | 12 |
| hooks/semantic | 0 | 0 | 5 | 5 | 0 | 0 |
| hooks/sequences | 0 | 0 | 11 | 33 | 7 | 15 |
| hooks/suppliers | 0 | 0 | 5 | 7 | 0 | 5 |
| hooks/win-loss | 0 | 0 | 57 | 39 | 6 | 18 |
| lib | 0 | 0 | 51 | 30 | 4 | 19 |
| lib/pipeline | 0 | 0 | 8 | 0 | 0 | 0 |
| lib/security | 0 | 0 | 5 | 0 | 1 | 0 |
| lib/supabase | 0 | 0 | 6 | 0 | 0 | 0 |
| lib/winloss | 0 | 0 | 6 | 0 | 0 | 3 |
| pages | 141 | 162 | 172 | 1071 | 122 | 365 |
| pages/admin | 24 | 25 | 25 | 200 | 12 | 99 |
| services | 0 | 0 | 6 | 0 | 2 | 13 |

## Rotas (url → arquivo)
- `/*` [tela] → src/pages/Vendas.tsx (protegida)
- `/*` [tela] → src/pages/NotFound.tsx
- `/abm` [tela] → src/pages/AccountBasedSelling.tsx
- `/acesso-negado` [tela] → src/pages/AccessDenied.tsx
- `/acompanhamento-pedidos` [tela] → src/pages/AcompanhamentoPedidos.tsx (protegida)
- `/acompanhamento-pedidos/:id` [tela] → src/pages/AcompanhamentoPedidoDetalhe.tsx (protegida)
- `/admin` [tela] → src/pages/AdminDashboard.tsx (protegida)
- `/admin/alcada-desconto` [tela] → src/pages/admin/AlcadaDesconto.tsx
- `/admin/alertas-churn` [tela] → src/pages/AdminAlertasChurn.tsx (protegida)
- `/admin/alertas-churn/historico` [tela] → src/pages/AdminHistoricoAlertasChurn.tsx (protegida)
- `/admin/analise-credito` [tela] → src/pages/admin/AdminCreditAnalysisPage.tsx (protegida)
- `/admin/apostas` [tela] → src/pages/admin/AdminApostasPage.tsx (protegida)
- `/admin/calendario-feriados` [tela] → src/pages/admin/AdminCalendarioFeriadosPage.tsx (protegida)
- `/admin/coaching-config` [tela] → src/pages/admin/AdminCoachingConfigPage.tsx (protegida)
- `/admin/comercial` [tela] → src/pages/admin/AdminComercial.tsx (protegida)
- `/admin/comissoes` [tela] → src/pages/AdminComissoes.tsx (protegida)
- `/admin/conexoes` [tela] → src/pages/admin/AdminConexoesPage.tsx (protegida)
- `/admin/design-inbound` [tela] → src/pages/admin/AdminDesignInboundPage.tsx (protegida)
- `/admin/envios-parciais` [tela] → src/pages/admin/EnviosParciais.tsx
- `/admin/experimentos` [tela] → src/pages/admin/AdminExperimentosPage.tsx (protegida)
- `/admin/fila-tarefas-automaticas` [tela] → src/pages/AdminFilaTarefasAutomaticas.tsx (protegida)
- `/admin/platform-slo` [tela] → src/pages/admin/AdminPlatformSLOPage.tsx (protegida)
- `/admin/premiacoes` [tela] → src/pages/AdminPremiacoes.tsx (protegida)
- `/admin/premiacoes/auditoria` [tela] → src/pages/AdminAuditoriaPremiacoes.tsx (protegida)
- `/admin/quote-conversions` [tela] → src/pages/admin/AdminQuoteConversionsPage.tsx (protegida)
- `/admin/quote-sync-inbound` [tela] → src/pages/admin/AdminQuoteSyncInboundPage.tsx (protegida)
- `/admin/race-arena` [tela] → src/pages/admin/RaceArenaAdmin.tsx (protegida)
- `/admin/ranking-api` [tela] → src/pages/admin/AdminRankingApiPlaygroundPage.tsx (protegida)
- `/admin/regras-comissao` [tela] → src/pages/CommissionRules.tsx
- `/admin/regras-de-preco` [tela] → src/pages/admin/AdminRegrasDePrecoPage.tsx (protegida)
- `/admin/regras-do-orcamento` [tela] → src/pages/admin/RegrasDoOrcamento.tsx
- `/admin/regras-inatividade` [tela] → src/pages/AdminRegrasInatividade.tsx (protegida)
- `/admin/saude-operacional` [tela] → src/pages/admin/AdminSaudeOperacionalPage.tsx (protegida)
- `/admin/saude-secrets` [tela] → src/pages/AdminSaudeSecrets.tsx (protegida)
- `/admin/seguranca` [tela] → src/pages/admin/AdminSegurancaPage.tsx (protegida)
- `/admin/solicitacoes-titular` [tela] → src/pages/AdminSolicitacoesTitular.tsx (protegida)
- `/admin/supressao-emails` [tela] → src/pages/AdminSupressaoEmails.tsx (protegida)
- `/admin/tarefas` [tela] → src/pages/AdminTasksPage.tsx (protegida)
- `/admin/telemetria` [tela] → src/pages/AdminTelemetria.tsx (protegida)
- `/admin/v4-callbacks` [tela] → src/pages/admin/AdminV4CallbacksPage.tsx (protegida)
- `/admin/web-vitals` [tela] → src/pages/admin/AdminWebVitalsPage.tsx (protegida)
- `/admin/webhooks-alert-history` [tela] → src/pages/admin/WebhookAlertHistoryPage.tsx (protegida)
- `/admin/webhooks-alert-settings` [tela] → src/pages/admin/WebhookAlertSettingsPage.tsx (protegida)
- `/admin/webhooks-dead-letters` [tela] → src/pages/admin/WebhooksDeadLettersAdmin.tsx (protegida)
- `/admin/webhooks-timeline` [tela] → src/pages/admin/WebhookTimelinePage.tsx (protegida)
- `/agenda` [tela] → src/pages/Agenda.tsx
- `/agentes` [tela] → src/pages/AIAgents.tsx
- `/alteracoes-de-pedido` [tela] → src/pages/AlteracoesDePedido.tsx (protegida)
- `/analytics` [tela] → src/pages/Analytics.tsx
- `/analytics/abc` [tela] → src/pages/ABCAnalysisPage.tsx
- `/analytics/closing-time` [tela] → src/pages/ClosingTimePage.tsx
- `/analytics/deal-velocity` [tela] → src/pages/DealVelocityPage.tsx
- `/analytics/emails` [tela] → src/pages/EmailAnalyticsPage.tsx
- `/analytics/evolution` [tela] → src/pages/EvolutionCurvesPage.tsx
- `/analytics/objections` [tela] → src/pages/ObjectionsLibraryPage.tsx
- `/analytics/win-loss` [tela] → src/pages/WinLossAnalysisPage.tsx
- `/aprovacoes` [tela] → src/pages/ApprovalWorkflowsPage.tsx
- `/arena` [tela] → src/pages/ArenaCompetitiva.tsx
- `/assinatura-digital` [tela] → src/pages/AssinaturaDigital.tsx
- `/assistente` [tela] → src/pages/Assistente.tsx
- `/atividades` [tela] → src/pages/Atividades.tsx
- `/audit-logs` [tela] → src/pages/AuditLogsPage.tsx (protegida)
- `/auth` [tela] → src/pages/Auth.tsx (protegida)
- `/automacao-inteligente` [tela] → src/pages/AutomacaoInteligente.tsx
- `/automacoes` [tela] → src/pages/Automacoes.tsx
- `/benchmarking` [tela] → src/pages/HistoricalBenchmark.tsx
- `/bi-closer` [tela] → src/pages/BICloser.tsx
- `/bi-gestor` [tela] → src/pages/BIGestor.tsx
- `/bi-sdr` [tela] → src/pages/BISDR.tsx
- `/bi-vendedor` [tela] → src/pages/BIVendedor.tsx
- `/busca` [tela] → src/pages/SemanticSearch.tsx
- `/busca-inteligente` [tela] → src/pages/SmartSearch.tsx
- `/cadencias` [tela] → src/pages/Cadencias.tsx
- `/cadencias-orcamentos` [tela] → src/pages/QuoteCadencesPage.tsx
- `/calendario` [tela] → src/pages/Calendario.tsx
- `/clientes` [tela] → src/pages/Clientes.tsx
- `/coaching-inteligente` [tela] → src/pages/CoachingInteligente.tsx
- `/comissoes` [tela] → src/pages/Comissoes.tsx
- `/comparador-precos` [tela] → src/pages/ComparadorPrecos.tsx
- `/competencias` [tela] → src/pages/Competencias.tsx
- `/competitive-seasons` [tela] → src/pages/CompetitiveSeasonsAdmin.tsx (protegida)
- `/configuracoes` [tela] → src/pages/Configuracoes.tsx
- `/contas/:id` [tela] → **ARQUIVO NÃO RESOLVIDO**
- `/conversational-intelligence` [tela] → src/pages/ConversationalIntelligenceHub.tsx
- `/conversational-intelligence/gravacoes` [tela] → src/pages/ConversationalIntelligence.tsx
- `/conversational-intelligence/insights` [tela] → src/pages/ConversationalIntelligenceHub.tsx
- `/customer-success` [tela] → src/pages/CustomerSuccessHub.tsx
- `/customer-success-360` [tela] → src/pages/CustomerSuccess360.tsx
- `/deal-intelligence` [tela] → src/pages/DealIntelligence.tsx
- `/deals-esquecidos` [tela] → src/pages/DealsEsquecidos.tsx
- `/deduplicacao` [tela] → src/pages/Deduplication.tsx
- `/desafios` [tela] → src/pages/DesafiosSemanais.tsx
- `/desafios-diarios` [tela] → src/pages/HistoricoDesafiosDiarios.tsx
- `/devolucoes` [tela] → src/pages/Devolucoes.tsx (protegida)
- `/email-tracking` [tela] → src/pages/EmailTracking.tsx
- `/embed/report/:token` [tela] → src/pages/EmbedReportPage.tsx
- `/engagement/abm` [tela] → src/pages/AccountBasedEngagement.tsx
- `/engagement/abm/:accountId` [tela] → src/pages/AccountDetail.tsx
- `/engagement/bulk-composer` [tela] → src/pages/BulkComposer.tsx
- `/engagement/dialer` [tela] → src/pages/PowerDialer.tsx
- `/engagement/email-scoring` [tela] → src/pages/EmailEngagementScoring.tsx
- `/engagement/send-time` [tela] → src/pages/SendTimeOptimization.tsx
- `/estoque` [tela] → src/pages/Estoque.tsx
- `/evolucao-precos` [tela] → src/pages/PriceEvolution.tsx
- `/feature-flags` [tela] → src/pages/FeatureFlagsAdmin.tsx (protegida)
- `/ferramentas/bi` [tela] → src/pages/BusinessIntelligencePage.tsx
- `/follow-up` [tela] → src/pages/FollowUpInteligente.tsx
- `/follow-up/audit` [tela] → src/pages/FollowUpAudit.tsx
- `/fonte-leads` [tela] → src/pages/FonteLeads.tsx
- `/forecast` [tela] → src/pages/ForecastPonderado.tsx
- `/fornecedores` [tela] → src/pages/Fornecedores.tsx
- `/funil` [tela] → src/pages/FunnelAnalysis.tsx
- `/gamificacao/badges` [tela] → src/pages/BadgesGalleryPage.tsx
- `/gatilhos-inatividade` [tela] → src/pages/InactivityTriggers.tsx
- `/health-score` [tela] → src/pages/ClientHealthScore.tsx
- `/icp` [tela] → src/pages/ICP.tsx
- `/importar-exportar` [tela] → src/pages/ImportExport.tsx
- `/inteligencia` [tela] → src/pages/Intelligence.tsx
- `/inteligencia-compras` [tela] → src/pages/PurchaseIntelligence.tsx
- `/inteligencia-preditiva` [tela] → src/pages/InteligenciaPreditiva.tsx
- `/kanban-clientes` [tela] → src/pages/KanbanClientes.tsx
- `/lead-routing` [tela] → src/pages/LeadRoutingPage.tsx
- `/lead-scoring` [tela] → src/pages/LeadScoring.tsx
- `/mapa-clientes` [tela] → src/pages/MapaClientes.tsx
- `/metas` [tela] → src/pages/Metas.tsx
- `/metas-atividades` [tela] → src/pages/MetasAtividades.tsx
- `/metricas-categoria` [tela] → src/pages/CategoryMetrics.tsx
- `/meu-assistente` [tela] → src/pages/MeuAssistente.tsx
- `/meus-pedidos` [redirect] → **ARQUIVO NÃO RESOLVIDO**
- `/meus-pedidos/:id` [tela] → src/pages/OrderDetailPage.tsx (protegida)
- `/minhas-premiacoes` [tela] → src/pages/MinhasPremiacoes.tsx
- `/momentos-criticos` [tela] → src/pages/MomentosCriticos.tsx
- `/multichannel` [tela] → src/pages/Multichannel.tsx
- `/notificacoes` [tela] → src/pages/Notificacoes.tsx
- `/nps` [tela] → src/pages/NPSDashboard.tsx
- `/onboarding-tracking` [tela] → src/pages/OnboardingTracking.tsx
- `/orcamentos` [tela] → src/pages/Orcamentos.tsx
- `/perfil-gamer` [tela] → src/pages/GamifiedProfilePage.tsx
- `/perguntar` [tela] → src/pages/AskAnything.tsx
- `/pipeline` [tela] → src/pages/Pipeline.tsx
- `/playbooks` [tela] → src/pages/Playbooks.tsx
- `/politica-frete` [tela] → src/pages/PoliticaFrete.tsx
- `/politica-prazo` [tela] → src/pages/PoliticaPrazo.tsx
- `/portfolio` [tela] → src/pages/Portfolio.tsx
- `/previsao-demanda` [tela] → src/pages/PrevisaoDemanda.tsx
- `/pricing-intelligence` [tela] → src/pages/PricingIntelligenceHub.tsx
- `/produtos` [tela] → src/pages/Produtos.tsx
- `/race-arena` [tela] → src/pages/RaceArenaHub.tsx
- `/race-arena/career` [tela] → src/pages/RaceArenaCareer.tsx
- `/race-arena/closer` [tela] → src/pages/RaceArenaCloser.tsx
- `/race-arena/garage` [tela] → src/pages/RaceArenaGarage.tsx
- `/race-arena/sdr` [tela] → src/pages/RaceArenaSDR.tsx
- `/race-arena/spectator/:seasonId` [tela] → src/pages/RaceSpectator.tsx
- `/race-arena/tv` [tela] → src/pages/RaceArenaTV.tsx (protegida)
- `/ranking` [tela] → src/pages/RankingCompetitivo.tsx
- `/relatorio-atividades` [tela] → src/pages/RelatorioAtividades.tsx
- `/relatorios` [tela] → src/pages/Relatorios.tsx
- `/relatorios-agendados` [tela] → src/pages/ScheduledReports.tsx
- `/relatorios-custom` [tela] → src/pages/CustomReports.tsx
- `/relatorios-custom/:id` [tela] → src/pages/CustomReports.tsx
- `/relatorios-custom/link/:token` [tela] → src/pages/EmbeddedReportByTokenPage.tsx
- `/relatorios-email` [tela] → src/pages/RelatoriosEmail.tsx
- `/relatorios-executivos` [tela] → src/pages/RelatoriosExecutivos.tsx
- `/relatorios/cohort` [tela] → src/pages/CohortReportPage.tsx
- `/relatorios/funil` [tela] → src/pages/FunnelReportPage.tsx
- `/relatorios/vendas` [tela] → src/pages/SalesReportPage.tsx (protegida)
- `/reset-password` [tela] → src/pages/ResetPassword.tsx
- `/revenue-forecast` [tela] → src/pages/RevenueForecast.tsx
- `/revenue-forecast-v2` [tela] → src/pages/RevenueForecastV2.tsx
- `/revenue-intelligence` [tela] → src/pages/RevenueIntelligence.tsx
- `/revops` [tela] → src/pages/RevOpsHub.tsx
- `/roi` [tela] → src/pages/ROIDashboard.tsx
- `/sales-enablement` [tela] → src/pages/SalesEnablementHub.tsx
- `/seguranca` [tela] → src/pages/SecurityDashboard.tsx (protegida)
- `/sequences` [tela] → src/pages/SequencesPage.tsx
- `/sla-tracking` [tela] → src/pages/SLATrackingPage.tsx
- `/tarefas` [tela] → src/pages/Tarefas.tsx
- `/team-activity` [tela] → src/pages/TeamActivityFeed.tsx
- `/territorios` [tela] → src/pages/Territorios.tsx
- `/territory-optimization` [tela] → src/pages/TerritoryOptimizationHub.tsx
- `/times` [tela] → src/pages/Times.tsx
- `/top-produtos` [tela] → src/pages/TopProductsRanking.tsx
- `/usage-analytics` [tela] → src/pages/UsageAnalytics.tsx (protegida)
- `/vendas/:id` [redirect] → **ARQUIVO NÃO RESOLVIDO**
- `/vendedores` [tela] → src/pages/Vendedores.tsx
- `/victory-feed` [tela] → src/pages/VictoryFeedPage.tsx
- `/webhooks` [tela] → src/pages/WebhooksPage.tsx
- `/win-loss-intelligence` [tela] → src/pages/WinLossIntelligence.tsx
- `/workflow-builder` [tela] → src/pages/AutomationBuilder.tsx
- `/workflows` [tela] → src/pages/WorkflowsPage.tsx

## Rotas HTTP de backend
- `GET /{t}` → scripts/ai-context/cenarios.mjs
- `GET /a` → scripts/ai-context/cenarios.mjs
- `GET /a` → scripts/ai-context/cenarios.mjs
- `POST /b` → scripts/ai-context/cenarios.mjs
- `POST /b` → scripts/ai-context/cenarios.mjs
- `DELETE /c` → scripts/ai-context/cenarios.mjs
- `PUT /d` → scripts/ai-context/cenarios.mjs
- `GET /items` → scripts/ai-context/gerar.unit.mjs
- `GET /u` → scripts/ai-context/cenarios.mjs
- `GET /users` → scripts/ai-context/cenarios.mjs
- `POST /users/:id` → scripts/ai-context/cenarios.mjs
- `GET /x` → scripts/ai-context/cenarios.mjs

## Vistas por id (menu/ViewRouter → arquivo)
- (nenhum)

## Edge functions
- `access-denied-alerts` (verify_jwt=false) — tabelas: access_denied_logs, email_logs, notification_preferences, salespeople, security_alert_history, security_alert_settings, user_roles; chamada por 1 arquivo(s) do front
- `account-engagement-aggregator` (verify_jwt=false) — tabelas: account_contacts, accounts, email_engagement_scores; chamada por 1 arquivo(s) do front
- `activity-goal-alerts` — tabelas: _internal_secrets, activities, activity_goals, email_logs, notification_preferences, salespeople; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `admin-conversion-trail` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `admin-invite-user` — tabelas: user_roles; chamada por 1 arquivo(s) do front
- `aggregate-coaching-scorecard` (verify_jwt=false) — tabelas: call_coaching_scorecards, call_conversation_metrics, call_critical_moments, call_objection_analysis, call_question_analysis, call_recordings, call_sentiment_timeline, salespeople, salesperson_coaching_aggregates; chamada por 2 arquivo(s) do front
- `ai-agent-orchestrator` — tabelas: activities, agenda_events, ai_agent_actions, ai_agent_runs, client_portfolio, lead_scores, salespeople; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `ai-copilot` — tabelas: activities, sales, salespeople, tasks; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `ai-email-composer` (verify_jwt=false) — tabelas: account_contacts, clients, sales; chamada por 3 arquivo(s) do front
- `analyze-call` (verify_jwt=false) — tabelas: call_insights, call_recordings, call_transcripts; chamada por 1 arquivo(s) do front
- `analyze-conversation` (verify_jwt=false) — tabelas: conversation_analyses; chamada por 1 arquivo(s) do front
- `analyze-conversation-metrics` (verify_jwt=false) — tabelas: call_conversation_metrics, call_recordings; chamada por 2 arquivo(s) do front
- `analyze-objection-handling` (verify_jwt=false) — tabelas: call_objection_analysis, call_objections, call_recordings, objection_library; chamada por 2 arquivo(s) do front
- `analyze-pipeline-coverage` — tabelas: _internal_secrets, pipeline_coverage_recommendations, pipeline_coverage_snapshots, sales, sales_goals; chamada por 1 arquivo(s) do front
- `analyze-question-quality` (verify_jwt=false) — tabelas: call_question_analysis, call_questions, call_recordings; chamada por 2 arquivo(s) do front
- `analyze-sentiment-timeline` (verify_jwt=false) — tabelas: call_recordings, call_sentiment_timeline; chamada por 2 arquivo(s) do front
- `analyze-skill-gaps` (verify_jwt=false) — tabelas: coaching_opportunities, salespeople, skill_assessments, skill_development_tracks; chamada por 1 arquivo(s) do front
- `analyze-stage-conversion` (verify_jwt=false) — tabelas: deal_stage_history, sales, stage_bottleneck_insights, stage_conversion_metrics; chamada por 1 arquivo(s) do front
- `analyze-win-loss` (verify_jwt=false) — tabelas: _internal_secrets, sales, win_loss_analyses; chamada por 3 arquivo(s) do front
- `auto-enroll-cadence` (verify_jwt=false) — tabelas: cadence_enrollment_rules, cadence_steps, cadence_tasks, prospect_cadences, sales; chamada por 1 arquivo(s) do front
- `auto-reassign-inactive` — tabelas: client_portfolio, portfolio_settings, sales, salespeople; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `automation-suggestions` (verify_jwt=false) — tabelas: automation_runs, automation_workflows, sales; chamada por 1 arquivo(s) do front
- `behavioral-analysis` (verify_jwt=false) — tabelas: automation_runs; chamada por 1 arquivo(s) do front
- `broadcast-sale-notification` (verify_jwt=false) — tabelas: _internal_secrets, sale_notifications_audit, sales, salespeople, user_roles; chamada por 0 arquivo(s) do front, por SQL/cron
- `calculate-committee-coverage` — tabelas: deal_committee_coverage, deal_stakeholders, sales, salespeople; chamada por 1 arquivo(s) do front
- `calculate-deal-health` (verify_jwt=false) — tabelas: activities, call_critical_moments, call_recordings, coaching_actions, competitor_mentions, deal_health_scores, sales, salespeople; chamada por 1 arquivo(s) do front
- `calibrate-win-probability` — tabelas: _internal_secrets, deal_probability_scores, sales, win_probability_calibrations; chamada por 1 arquivo(s) do front
- `campaign-health-alert` (verify_jwt=false) — tabelas: _internal_secrets, campaign_health_alerts, email_bulk_drafts, email_bulk_jobs, email_opt_outs, notifications; chamada por 0 arquivo(s) do front, por SQL/cron
- `challenge-expiration-alerts` — tabelas: _internal_secrets, achievements, challenge_progress, salespeople, weekly_challenges; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `check-lead-sla` — tabelas: _internal_secrets, activities, app_config, email_logs, sales; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `check-quote-expiration` — tabelas: _internal_secrets, notifications, quotes; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `check-v4-callback-alerts` (verify_jwt=false) — tabelas: _internal_secrets, v4_callback_alert_settings, v4_callback_alerts, v4_callback_dead_letters; chamada por 0 arquivo(s) do front
- `coaching-impact-summary` — tabelas: coaching_impact_metrics; chamada por 1 arquivo(s) do front
- `coaching-intelligence` (verify_jwt=false) — tabelas: activities, sales, sales_goals, salespeople; chamada por 1 arquivo(s) do front
- `coaching-session-prep` (verify_jwt=false) — tabelas: activities, call_coaching_scorecards, sales, salespeople; chamada por 1 arquivo(s) do front
- `collect-race-powerup` (verify_jwt=false) — tabelas: race_badges, race_events, race_leaderboard_view, race_powerups, salespeople; chamada por 1 arquivo(s) do front
- `compute-forecast-accuracy` — tabelas: forecast_accuracy, forecast_confidence_scores, forecast_snapshots, sales; chamada por 1 arquivo(s) do front
- `conversational-intelligence` — tabelas: call_insights, call_recordings; chamada por 1 arquivo(s) do front
- `create-stagnant-tasks` (verify_jwt=false) — tabelas: _internal_secrets, notification_preferences, sales, tasks; chamada por 1 arquivo(s) do front
- `credit-dispatch` (verify_jwt=false) — tabelas: _internal_secrets; chamada por 0 arquivo(s) do front
- `cron-failure-alerter` (verify_jwt=false) — tabelas: _internal_secrets, notifications, user_roles; chamada por 0 arquivo(s) do front
- `csat-ces-trigger` (verify_jwt=false) — tabelas: accounts, csat_ces_surveys; chamada por 1 arquivo(s) do front
- `csp-report` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `customer-success-360` — tabelas: accounts, clients, csat_ces_surveys, expansion_opportunities, onboarding_journeys, order_items, orders, product_usage_summary, products, qbr_schedule, quotes, renewals, sales, support_tickets; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `customer-success-hub` — tabelas: account_activities, accounts, support_tickets; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `deal-probability` (verify_jwt=false) — tabelas: deal_outcomes, deal_stage_history, sales; chamada por 1 arquivo(s) do front
- `deal-risk-digest` (verify_jwt=false) — tabelas: _internal_secrets, deal_health_scores, notifications, salespeople; chamada por 0 arquivo(s) do front
- `demand-forecast` (verify_jwt=false) — tabelas: demand_forecasts, inventory_levels, products, sales; chamada por 1 arquivo(s) do front
- `detect-at-risk-deals` (verify_jwt=false) — tabelas: activities, deal_stage_history, sales; chamada por 1 arquivo(s) do front
- `detect-client-churn-alerts` (verify_jwt=false) — tabelas: _internal_secrets, churn_alert_settings, client_churn_alerts_state, notifications, sales, salespeople, tasks; chamada por 1 arquivo(s) do front
- `detect-coaching-opportunities` (verify_jwt=false) — tabelas: activities, coaching_opportunities, coaching_skill_benchmarks, sales, salespeople; chamada por 1 arquivo(s) do front
- `detect-competitor-mentions` (verify_jwt=false) — tabelas: call_recordings, competitor_mentions, competitors_registry; chamada por 2 arquivo(s) do front
- `detect-critical-moments` (verify_jwt=false) — tabelas: call_critical_moments, call_recordings, call_sentiment_timeline; chamada por 2 arquivo(s) do front
- `detect-stuck-deals` (verify_jwt=false) — tabelas: deal_stage_transitions, deal_velocity_alerts, stage_velocity_baselines; chamada por 0 arquivo(s) do front
- `detect-winloss-at-risk` (verify_jwt=false) — tabelas: sales, win_loss_patterns; chamada por 1 arquivo(s) do front
- `dialer-queue-builder` (verify_jwt=false) — tabelas: dialer_queue_items, dialer_queues, email_engagement_scores, sales; chamada por 1 arquivo(s) do front
- `diarize-call-recording` (verify_jwt=false) — tabelas: call_recordings; chamada por 1 arquivo(s) do front
- `dispatch-webhook` (verify_jwt=false) — tabelas: webhook_deliveries, webhooks; chamada por 1 arquivo(s) do front
- `dispatch-webhook-retry` (verify_jwt=false) — tabelas: _internal_secrets, webhook_deliveries, webhooks; chamada por 0 arquivo(s) do front
- `edge-retry-threshold-alert` (verify_jwt=false) — tabelas: _internal_secrets, edge_retry_events; chamada por 1 arquivo(s) do front
- `elevenlabs-stt` — tabelas: -; chamada por 1 arquivo(s) do front
- `elevenlabs-tts` — tabelas: -; chamada por 1 arquivo(s) do front
- `elevenlabs-voice` — tabelas: -; chamada por 1 arquivo(s) do front
- `email-bulk-retry` (verify_jwt=false) — tabelas: _internal_secrets, churn_alert_settings, email_bulk_drafts; chamada por 1 arquivo(s) do front
- `email-bulk-send` (verify_jwt=false) — tabelas: churn_alert_settings, email_bulk_drafts, email_bulk_jobs; chamada por 1 arquivo(s) do front
- `email-composer-bulk` (verify_jwt=false) — tabelas: activities, clients, email_bulk_drafts, email_bulk_jobs, sales; chamada por 1 arquivo(s) do front
- `email-engagement-scorer` (verify_jwt=false) — tabelas: _internal_secrets, email_engagement_scores, email_tracking_events; chamada por 1 arquivo(s) do front
- `email-unsubscribe` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `engagement-score-recompute` (verify_jwt=false) — tabelas: _internal_secrets; chamada por 1 arquivo(s) do front
- `enrich-lead` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `error-log-alerter` (verify_jwt=false) — tabelas: _internal_secrets, notifications, user_roles; chamada por 0 arquivo(s) do front
- `eventos-despachante` (verify_jwt=false) — tabelas: _internal_secrets; chamada por 0 arquivo(s) do front
- `eventos-inbox` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front, por SQL/cron
- `execute-workflow` (verify_jwt=false) — tabelas: activities, agenda_events, automation_runs, automation_workflows, sales, salespeople; chamada por 1 arquivo(s) do front
- `expansion-detector` (verify_jwt=false) — tabelas: _internal_secrets, accounts, expansion_opportunities, expansion_playbooks, product_usage_summary; chamada por 1 arquivo(s) do front
- `export-winloss-pdf` (verify_jwt=false) — tabelas: win_loss_analyses; chamada por 1 arquivo(s) do front
- `external-db-bridge` (verify_jwt=false) — tabelas: query_telemetry; chamada por 1 arquivo(s) do front
- `extract-coaching-actions` (verify_jwt=false) — tabelas: call_insights, call_recordings, coaching_actions; chamada por 2 arquivo(s) do front
- `extract-committee-from-call` (verify_jwt=false) — tabelas: call_recordings, committee_extraction_runs, deal_stakeholders, sales; chamada por 1 arquivo(s) do front
- `extract-deal-stakeholders` — tabelas: call_recordings, deal_stakeholders, sales, salespeople; chamada por 1 arquivo(s) do front
- `forecast-narrative` (verify_jwt=false) — tabelas: ai_narrative_cache, forecast_narrative_dead_letters, revenue_forecasts; chamada por 0 arquivo(s) do front
- `generate-coaching-actions` — tabelas: _internal_secrets, call_recordings, coaching_actions; chamada por 0 arquivo(s) do front
- `generate-executive-briefing` (verify_jwt=false) — tabelas: executive_briefings; chamada por 1 arquivo(s) do front
- `generate-loss-coaching` — tabelas: coaching_sessions, win_loss_analyses; chamada por 1 arquivo(s) do front
- `generate-revenue-forecast` — tabelas: forecast_deal_contributions, revenue_forecasts, sales, sales_goals, stage_probabilities; chamada por 1 arquivo(s) do front
- `generate-urgent-client-tasks` (verify_jwt=false) — tabelas: _internal_secrets, auto_task_queue_settings, sales, salespeople, tasks; chamada por 1 arquivo(s) do front
- `geocode-proxy` — tabelas: geocode_cache; chamada por 1 arquivo(s) do front
- `get-client-ip` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `health` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `helpdesk-sync` (verify_jwt=false) — tabelas: _internal_secrets, account_contacts, support_tickets; chamada por 1 arquivo(s) do front
- `inbound-email-webhook` (verify_jwt=false) — tabelas: clients, email_tracking_events, inbound_reply_events, salespeople, sequence_step_executions; chamada por 0 arquivo(s) do front
- `ip-gate` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `lead-scoring` — tabelas: deal_stage_history, lead_scores, sales, tasks; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `log-web-vitals` (verify_jwt=false) — tabelas: web_vitals_samples; chamada por 1 arquivo(s) do front
- `mfa-sms-code` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `mine-win-loss-patterns` (verify_jwt=false) — tabelas: _internal_secrets, win_loss_analyses, win_loss_patterns; chamada por 2 arquivo(s) do front
- `multichannel-status-webhook` (verify_jwt=false) — tabelas: outbound_messages, sequence_enrollments, webhook_inbound_dedupe; chamada por 0 arquivo(s) do front
- `new-device-alert` — tabelas: email_logs, known_devices, login_alerts, push_subscriptions; chamada por 0 arquivo(s) do front
- `next-best-action` (verify_jwt=false) — tabelas: accounts, activities, deal_outcomes, lead_scores, sales, sales_goals, salespeople, sequence_enrollments, tasks; chamada por 1 arquivo(s) do front
- `nlq-query` — tabelas: activities, sales, salespeople_public; chamada por 1 arquivo(s) do front
- `notify-critical-pattern` — tabelas: -; chamada por 0 arquivo(s) do front
- `notify-quote-conversion` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `notify-ranking-position` (verify_jwt=false) — tabelas: ranking_notifications, sales, salespeople; chamada por 1 arquivo(s) do front
- `notify-v4-quote-status` (verify_jwt=false) — tabelas: _internal_secrets, v4_callback_dead_letters; chamada por 1 arquivo(s) do front
- `onboarding-launcher` (verify_jwt=false) — tabelas: accounts, onboarding_journeys, onboarding_steps; chamada por 1 arquivo(s) do front
- `personal-assistant-stream` — tabelas: coaching_actions, personal_assistant_briefings, sales, sales_goals, salespeople, tasks; chamada por 1 arquivo(s) do front
- `pipeline-pulse-aggregator` (verify_jwt=false) — tabelas: conversation_analyses, deal_health_scores, lead_routing_log, sales; chamada por 1 arquivo(s) do front
- `predict-deal-velocity` (verify_jwt=false) — tabelas: deal_committee_coverage, deal_health_scores, deal_stage_history, deal_velocity_predictions, sales, salespeople, stage_velocity_baselines; chamada por 1 arquivo(s) do front
- `predict-quota-attainment` — tabelas: deal_probability_scores, quota_attainment_actions, quota_attainment_alerts, quota_attainment_forecasts, quota_attainment_predictions, sales, sales_goals, salespeople; chamada por 1 arquivo(s) do front
- `predictive-intelligence` (verify_jwt=false) — tabelas: clients, lead_scores, sales; chamada por 1 arquivo(s) do front
- `predictive-scoring-explain` (verify_jwt=false) — tabelas: lead_score_explanations, lead_scores, sales, salespeople; chamada por 2 arquivo(s) do front
- `pricing-intelligence` — tabelas: competitors_pricing, products, sales, salespeople_public; chamada por 1 arquivo(s) do front
- `process-cadence-tasks` (verify_jwt=false) — tabelas: cadence_tasks, salespeople, salesperson_preferences, tasks; chamada por 1 arquivo(s) do front
- `process-call-recording-ingest` (verify_jwt=false) — tabelas: _internal_secrets, call_recordings; chamada por 0 arquivo(s) do front
- `process-race-event` (verify_jwt=false) — tabelas: race_badges, race_cars, race_events, race_leaderboard_view, race_powerups, race_scoring_rules, race_seasons, sales, salespeople; chamada por 0 arquivo(s) do front
- `process-scheduled-sends` — tabelas: scheduled_sends; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `publish-client-to-singu` — tabelas: clients; chamada por 1 arquivo(s) do front
- `purchase-intelligence-forecast` — tabelas: -; chamada por 1 arquivo(s) do front
- `push-subscribe` — tabelas: push_subscriptions; chamada por 1 arquivo(s) do front
- `qbr-generator` — tabelas: _internal_secrets, qbr_reports, sales; chamada por 1 arquivo(s) do front
- `qbr-scheduler` — tabelas: _internal_secrets, accounts, agenda_events, notifications, qbr_schedule, salespeople; chamada por 1 arquivo(s) do front
- `race-commentary` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `ranking-api` (verify_jwt=false) — tabelas: salespeople, salesperson_custom_field_values, score_change_logs, team_closers, team_custom_fields, teams; chamada por 2 arquivo(s) do front
- `receive-catalog-sync` (verify_jwt=false) — tabelas: products; chamada por 0 arquivo(s) do front
- `receive-credit-decision` (verify_jwt=false) — tabelas: webhook_inbound_dedupe; chamada por 0 arquivo(s) do front
- `receive-design-sync` (verify_jwt=false) — tabelas: designs_inbound, webhook_inbound_dedupe; chamada por 0 arquivo(s) do front
- `receive-pode-fechar` (verify_jwt=false) — tabelas: activities, clients, notifications, quotes, sales, salespeople, tasks; chamada por 0 arquivo(s) do front
- `receive-quote-sync` (verify_jwt=false) — tabelas: quote_sync_inbound_log, quotes, quotes_inbound, webhook_inbound_dedupe; chamada por 0 arquivo(s) do front
- `receive-quote-webhook` (verify_jwt=false) — tabelas: cadence_tasks, cadences, external_seller_map, prospect_cadences, quote_sync_logs, quotes, quotes_inbound, salespeople, tasks, webhook_inbound_dedupe; chamada por 0 arquivo(s) do front
- `recompute-stage-baselines` — tabelas: _internal_secrets, deal_stage_transitions, sales, stage_velocity_baselines; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `registrar-dispositivo-login` — tabelas: -; chamada por 1 arquivo(s) do front
- `renewal-automation` — tabelas: _internal_secrets, notifications, renewals, salespeople, tasks; chamada por 1 arquivo(s) do front
- `report-builder-execute` — tabelas: custom_reports; chamada por 2 arquivo(s) do front
- `report-embed-public` (verify_jwt=false) — tabelas: report_embed_tokens; chamada por 1 arquivo(s) do front
- `revenue-forecast-ai` (verify_jwt=false) — tabelas: revenue_forecast_view; chamada por 2 arquivo(s) do front
- `revenue-intelligence` — tabelas: pipeline_inspection_snapshots, sales_goals; chamada por 1 arquivo(s) do front
- `revops-hub` — tabelas: activities, commissions, sales, sales_goals; chamada por 1 arquivo(s) do front
- `rotate-daily-challenges` — tabelas: daily_challenge_rotations, daily_challenges; chamada por 2 arquivo(s) do front
- `run-integration-autotests` — tabelas: _internal_secrets, integration_autotest_jobs, integration_autotest_settings, integration_connections, integration_health_checks; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `run-retry-tests` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `sales-assistant-chat` — tabelas: activities, activity_goals, deal_outcomes, deal_stage_history, lead_scores, objections_library, sales, sales_goals, salespeople; chamada por 1 arquivo(s) do front
- `sales-dispatch` — tabelas: _internal_secrets, sales_outbox; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `salesperson-coaching` — tabelas: deal_outcomes, salespeople; chamada por 1 arquivo(s) do front
- `schedule-optimal-send` — tabelas: sales, salespeople, scheduled_sends, send_time_profiles, user_roles; chamada por 1 arquivo(s) do front
- `scheduled-report-trigger` — tabelas: scheduled_reports; chamada por 1 arquivo(s) do front
- `scheduled-reports-runner` — tabelas: _internal_secrets, client_portfolio, clients, custom_reports, salespeople, scheduled_report_runs, scheduled_reports; chamada por 0 arquivo(s) do front
- `sdr-consecutive-alerts` — tabelas: _internal_secrets, activities, activity_goals, email_logs, notification_preferences, salespeople, sdr_alert_history, user_roles; chamada por 1 arquivo(s) do front
- `secrets-health` — tabelas: -; chamada por 1 arquivo(s) do front
- `semantic-coverage` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `semantic-index-entity` — tabelas: client_portfolio, semantic_index; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `semantic-reindex-batch` — tabelas: _internal_secrets, semantic_index; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `semantic-search` — tabelas: -; chamada por 1 arquivo(s) do front
- `semantic-search-universal` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `send-alert-notifications` (verify_jwt=false) — tabelas: _internal_secrets, email_logs, notification_preferences, sales, sales_goals, salespeople; chamada por 1 arquivo(s) do front
- `send-cadence-alert` — tabelas: cadence_alert_templates, cadence_outcome_rules, cadence_tasks, notifications, prospect_cadences, sales, salespeople; chamada por 1 arquivo(s) do front
- `send-churn-alert-email` — tabelas: churn_alert_settings; chamada por 1 arquivo(s) do front
- `send-multichannel-message` — tabelas: channel_credentials; chamada por 2 arquivo(s) do front
- `send-password-reset` — tabelas: password_reset_requests; chamada por 1 arquivo(s) do front
- `send-push-notification` — tabelas: push_subscriptions, user_app_settings; chamada por 0 arquivo(s) do front
- `send-quote-to-client` — tabelas: client_interactions, clients, quotes, salespeople; chamada por 1 arquivo(s) do front
- `send-time-optimizer` — tabelas: _internal_secrets, email_tracking_events, sales, send_time_profiles; chamada por 1 arquivo(s) do front
- `send-transactional-email` — tabelas: email_logs, salespeople; chamada por 2 arquivo(s) do front
- `sequence-ab-promote` — tabelas: -; chamada por 1 arquivo(s) do front
- `sequence-enroll` — tabelas: sequence_enrollments, sequence_steps, sequences; chamada por 1 arquivo(s) do front
- `sequence-record-reply` — tabelas: sequence_enrollments, sequence_step_executions; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `sequence-runner` (verify_jwt=false) — tabelas: account_contacts, agenda_events, clients, follow_up_templates, follow_up_territory_rules, sales, salespeople, sequence_enrollments, sequence_step_assignments, sequence_step_executions, sequence_step_variants, sequence_steps, territories; chamada por 1 arquivo(s) do front
- `simulate-load` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `snapshot-forecast` — tabelas: _internal_secrets, forecast_snapshots, sales; chamada por 1 arquivo(s) do front
- `start-race-season` (verify_jwt=false) — tabelas: race_cars, race_powerups, race_scoring_rules, race_seasons, salespeople; chamada por 1 arquivo(s) do front
- `stress-test-contracts` — tabelas: -; chamada por 1 arquivo(s) do front
- `summarize-call-recording` — tabelas: call_recordings, clients, sales; chamada por 2 arquivo(s) do front
- `supply-dispatch` (verify_jwt=false) — tabelas: _internal_secrets; chamada por 0 arquivo(s) do front
- `territory-optimization` — tabelas: sales, salespeople_public, territories; chamada por 1 arquivo(s) do front
- `test-integration-connection` — tabelas: integration_connections, integration_health_checks; chamada por 1 arquivo(s) do front
- `transcribe-call-recording` — tabelas: call_recordings, salespeople; chamada por 1 arquivo(s) do front
- `twilio-call-status` (verify_jwt=false) — tabelas: call_logs, channel_credentials, twilio_call_sessions, webhook_inbound_dedupe; chamada por 0 arquivo(s) do front
- `twilio-call-twiml` (verify_jwt=false) — tabelas: channel_credentials; chamada por 0 arquivo(s) do front
- `twilio-click-to-call` — tabelas: channel_credentials, twilio_call_sessions; chamada por 1 arquivo(s) do front
- `visual-search` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front
- `wal-health-alert` (verify_jwt=false) — tabelas: _internal_secrets; chamada por 0 arquivo(s) do front
- `webauthn` — tabelas: webauthn_challenges, webauthn_credentials; chamada por 1 arquivo(s) do front
- `webhook-outbox-drain` (verify_jwt=false) — tabelas: _internal_secrets; chamada por 0 arquivo(s) do front
- `webvitals-regression-alert` — tabelas: _internal_secrets, v_web_vitals_p75; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `whatsapp-inbound-webhook` (verify_jwt=false) — tabelas: channel_credentials, inbound_reply_events, outbound_messages, sequence_step_executions; chamada por 0 arquivo(s) do front
- `winloss-webhook-dispatcher` (verify_jwt=false) — tabelas: _internal_secrets, winloss_webhook_dead_letters, winloss_webhook_deliveries, winloss_webhook_dispatch_metrics, winloss_webhook_subscriptions; chamada por 0 arquivo(s) do front
- `winloss-webhook-drain` (verify_jwt=false) — tabelas: _internal_secrets; chamada por 0 arquivo(s) do front
- `winloss-webhook-health-monitor` (verify_jwt=false) — tabelas: _internal_secrets, winloss_alert_settings, winloss_webhook_alerts, winloss_webhook_deliveries, winloss_webhook_subscriptions; chamada por 0 arquivo(s) do front
- `winloss-webhook-replay` — tabelas: user_roles, winloss_webhook_dead_letters, winloss_webhook_deliveries, winloss_webhook_replay_audit, winloss_webhook_replay_invocations; chamada por 3 arquivo(s) do front
- `winloss-webhook-replay-batch` — tabelas: -; chamada por 1 arquivo(s) do front
- `winloss-webhook-timeline` — tabelas: user_roles, winloss_webhook_alerts, winloss_webhook_dead_letters, winloss_webhook_deliveries; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `workflow-executor` — tabelas: sales, salespeople, workflow_executions, workflows; chamada por 1 arquivo(s) do front

## Cron jobs (pg_cron / vercel)
- `acesso-dp-aplicar-15min` 7-59/15 * * * * (20270367000000_acesso_segue_o_departamento_pessoal.sql)
- `alteracao-pedido-cobrar-30min` */30 11-21 * * 1-5 (20270336000000_prazo_das_aprovacoes_de_alteracao.sql)
- `analyze-win-loss-daily` 40 4 * * * (20261211140000_padroes_winloss_reais.sql)
- `auto-task-queue-hourly` 0 * * * * (20260831163000_secure_churn_and_task_crons.sql)
- `bitrix24-sync-hourly` 17 * * * * (20261013170000_bitrix24_sync_cron.sql)
- `calculate-committee-coverage-daily` 30 5 * * * (20261208300000_agenda_crons_orfaos.sql)
- `calibrate-win-probability-weekly` 0 4 * * 1 (20261208300000_agenda_crons_orfaos.sql)
- `campaign-health-alert-30min` */30 * * * * → edge campaign-health-alert (20260726202421_0e6c60a8-07a3-4e75-9aa4-934a5fbafc09.sql)
- `capture-rollback-snapshot-5min` 0-59/5 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `capture-salesperson-telemetry-daily` 50 2 * * * (20261216100000_produtores_telemetria_e_stats_de_cadencia.sql)
- `challenge-progress-sync` 15 3 * * * (20261019153000_lgpd_gamificacao_r2.sql)
- `check-lead-sla-15min` 5-59/15 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `check-v4-callback-alerts-every-5min` 2-59/5 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `cleanup-expired-narrative-cache-hourly` 15 * * * * (20261208300000_agenda_crons_orfaos.sql)
- `cleanup-stale-logs-daily` 15 3 * * * (20260711153757_a957a586-25a5-45a6-8ace-6f4e9f859d0f.sql)
- `cleanup-webhook-dedupe` 0 */6 * * * (20260707114840_4586855c-9d65-4288-9eee-e06b1b311446.sql)
- `comissao_provisoria_vira_firme` 10 8 * * * (20261230230000_comissao_provisoria_firme_em_15_dias.sql)
- `compute-forecast-accuracy-daily` 45 6 * * * (20261208300000_agenda_crons_orfaos.sql)
- `conceder-badges-ranking-mensal` 17 4 1 * * (20270319000000_concede_badges_colecionaveis.sql)
- `create-stagnant-tasks-daily` 0 8 * * * (20261208300000_agenda_crons_orfaos.sql)
- `credit-dispatch-1min` * * * * * (20261128130000_analise_credito_primeira_venda.sql)
- `cron-failure-alerter-10min` */10 * * * * (20260831170000_secure_operational_edge_crons.sql)
- `data-retention-purge-daily` 45 3 * * * (20261001151000_log_retention_indexes_and_purge.sql)
- `deal-risk-digest-daily` 0 11 * * * (20261204020000_cron_deal_risk_passa_pelo_dispatcher.sql)
- `detect_slow_queries_hourly` 20 * * * * (20261117070000_reconcilia_objetos_orfaos_producao.sql)
- `detect-client-churn-alerts-hourly` 15 * * * * (20260831163000_secure_churn_and_task_crons.sql)
- `detect-stalled-cron-15min` 0-59/15 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `detect-stuck-deals-hourly` 10 * * * * (20261208300000_agenda_crons_orfaos.sql)
- `edge-retry-threshold-alert-15min` 2-59/15 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `email-bulk-retry-15min` 1-59/15 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `email-engagement-scorer-daily` 50 2 * * * (20261208300000_agenda_crons_orfaos.sql)
- `enforce-telemetry-retention-daily` 30 3 * * * (20260712213509_3b994669-1c3f-47ef-90fa-a5e71a1093b2.sql)
- `engagement-score-recompute-daily` 40 2 * * * (20261208300000_agenda_crons_orfaos.sql)
- `error-log-alerter-10min` */10 * * * * (20261220002400_despachante_de_cron_espera_curta.sql)
- `eventos-despachante-1min` * * * * * (20270249000000_cron_eventos_despachante.sql)
- `eventos-republicar-sem-destino` */10 * * * * (20270372000000_evento_sem_destino_fica_na_outbox.sql)
- `expansion-detector-daily` 0 6 * * * (20261208300000_agenda_crons_orfaos.sql)
- `expire-pending-approval-requests` */15 * * * * (20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql)
- `follow-up-rotina-diaria` 20 11 * * * (20270317000000_follow_up_alertas_e_reativacao_classe_a.sql)
- `gc-call-recording-ingest-jobs` 15 3 * * * (20260712232346_aec818ed-0486-4b47-8528-f607bf2d2811.sql)
- `generate-executive-briefing-daily` 0 7 * * * (20261208300000_agenda_crons_orfaos.sql)
- `helpdesk-sync-daily` 35 6 * * * (20261209000000_agenda_crons_perdidos_das_branches.sql)
- `lembrete-aprovacao-30min` */30 11-21 * * 1-5 (20270357100000_lembrete_da_aprovacao_por_email.sql)
- `mine-win-loss-patterns-daily` 40 5 * * * (20261211140000_padroes_winloss_reais.sql)
- `notify-v4-quote-status-every-5min` 1-59/5 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `pedido-formalizado-pendentes-30min` */30 * * * * (20270343000000_pedido_completo_para_os_setores.sql)
- `process-cadence-tasks-5min` 0-59/5 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `process-call-recording-ingest-1min` * * * * * (20260831170000_secure_operational_edge_crons.sql)
- `process-scheduled-sends-15min` 4-59/15 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `purge_old_telemetry_daily` 15 3 * * * (20261117070000_reconcilia_objetos_orfaos_producao.sql)
- `purge-quote-sync-inbound-log-30d` 15 3 * * * (20260706211149_514488f9-74ea-402d-bfc2-4d30ee7ef21f.sql)
- `purge-telemetry-retention-daily` 30 3 * * * (20260712212417_ae1222eb-fbbd-453e-bc5f-b9c124c7af32.sql)
- `purge-webhook-inbound-dedupe-30d` 0 3 * * * (20260706211149_514488f9-74ea-402d-bfc2-4d30ee7ef21f.sql)
- `qbr-generator-daily` 30 6 * * * (20261208300000_agenda_crons_orfaos.sql)
- `qbr-scheduler-daily` 15 6 * * * (20261208300000_agenda_crons_orfaos.sql)
- `recompute-stage-baselines-weekly` 20 4 * * 1 (20261208300000_agenda_crons_orfaos.sql)
- `refresh-cadence-advanced-stats-daily` 55 2 * * * (20261216100000_produtores_telemetria_e_stats_de_cadencia.sql)
- `refresh-product-usage-summary-daily` 37 5 * * * (20270243000000_agregador_de_uso_de_produto_alimenta_o_resumo.sql)
- `renewal-automation-daily` 50 6 * * * (20261209000000_agenda_crons_perdidos_das_branches.sql)
- `reset-pg-stat-statements-weekly` 0 4 * * 1 (20260712212750_1c79fa22-b782-498b-a765-b4766cd0a61a.sql)
- `retry-pending-internal-edge-jobs-2min` */2 * * * * (20261124130000_reconcilia_retry_edge_jobs.sql)
- `rotate-daily-challenges-daily` 10 3 * * * (20261014000000_gamificacao_server_side.sql)
- `run-integration-autotests-5min` */5 * * * * (20270260000000_cron_auto_teste_de_integracoes.sql)
- `sales-dispatch-1min` * * * * * (20261221020000_cron_sales_dispatch_fila_finance.sql)
- `sales-dispatch-outbox-5min` 4-59/5 * * * * (20261221002000_fila_de_vendas_para_o_financeiro_ligada.sql)
- `semantic-reindex-daily` 0 5 * * * (20261122000000_schedule_semantic_reindex_cron.sql)
- `send-alert-notifications-5min` 2-59/5 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `send-time-optimizer-daily` 0 3 * * * (20261208300000_agenda_crons_orfaos.sql)
- `sequence-runner-5min` 4-59/5 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `slo-burn-rate-check-15min` */15 * * * * (20261208300000_agenda_crons_orfaos.sql)
- `snapshot-forecast-monthly` 0 3 1 * * (20261208300000_agenda_crons_orfaos.sql)
- `supply-dispatch-1min` * * * * * (20261126090000_champions_supply_outbox.sql)
- `wal-health-alert-5min` 3-59/5 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)
- `webhook-deliveries-reenvio` */5 * * * * (20261219650000_webhook_deliveries_reenvio.sql)
- `webhook-outbox-drain-5min` 7-59/5 * * * * (20261208530000_webhook_outbox_generico.sql)
- `webvitals-regression-alert-daily` 15 11 * * * (20261002010000_webvitals_regression_alert_cron.sql)
- `weekly-league-reset` 0 0 * * 1 (20260512144635_35f7f178-2af8-41cb-98c9-aabc4cdc043f.sql)
- `weekly-matchmaking` 1 0 * * 1 (20260512144635_35f7f178-2af8-41cb-98c9-aabc4cdc043f.sql)
- `weekly-matchups-resolution` 5 0 * * 1 (20261018190100_gamificacao_claim_matchups_rotations.sql)
- `winloss-webhook-drain-5min` 6-59/5 * * * * (20261201234500_winloss_webhook_outbox.sql)
- `winloss-webhook-health-monitor-15min` 3-59/15 * * * * (20261125110000_espalha_schedules_cron_evita_startup_timeout.sql)

## Integrações externas
- SDKs: Sentry, Supabase, react-query, zod
- hosts mais citados: supabase.teste, x.test, usyxfpqlsspldubptrdl.supabase.co, exemplo.test, api.resend.com, example.test, promo-champions-v2-1.vercel.app, promochampions.com.br, a.test, api.elevenlabs.io, app.promobrindes.com.br, edge.teste, outro.com, x.supabase.co, api.deepseek.com
- webhooks recebidos: access-denied-alerts, account-engagement-aggregator, aggregate-coaching-scorecard, ai-email-composer, analyze-call, analyze-conversation, analyze-conversation-metrics, analyze-objection-handling, analyze-question-quality, analyze-sentiment-timeline, analyze-skill-gaps, analyze-stage-conversion, analyze-win-loss, auto-enroll-cadence, automation-suggestions, behavioral-analysis, broadcast-sale-notification, calculate-deal-health, campaign-health-alert, check-v4-callback-alerts, coaching-intelligence, coaching-session-prep, collect-race-powerup, create-stagnant-tasks, credit-dispatch, cron-failure-alerter, csat-ces-trigger, csp-report, deal-probability, deal-risk-digest, demand-forecast, detect-at-risk-deals, detect-client-churn-alerts, detect-coaching-opportunities, detect-competitor-mentions, detect-critical-moments, detect-stuck-deals, detect-winloss-at-risk, dialer-queue-builder, diarize-call-recording, dispatch-webhook, dispatch-webhook-retry, edge-retry-threshold-alert, email-bulk-retry, email-bulk-send, email-composer-bulk, email-engagement-scorer, email-unsubscribe, engagement-score-recompute, enrich-lead, error-log-alerter, eventos-despachante, eventos-inbox, execute-workflow, expansion-detector, export-winloss-pdf, external-db-bridge, extract-coaching-actions, extract-committee-from-call, forecast-narrative, generate-executive-briefing, generate-urgent-client-tasks, health, helpdesk-sync, inbound-email-webhook, ip-gate, log-web-vitals, mfa-sms-code, mine-win-loss-patterns, multichannel-status-webhook, next-best-action, notify-quote-conversion, notify-ranking-position, notify-v4-quote-status, onboarding-launcher, pipeline-pulse-aggregator, predict-deal-velocity, predictive-intelligence, predictive-scoring-explain, process-cadence-tasks, process-call-recording-ingest, process-race-event, race-commentary, ranking-api, receive-catalog-sync, receive-credit-decision, receive-design-sync, receive-pode-fechar, receive-quote-sync, receive-quote-webhook, report-embed-public, revenue-forecast-ai, semantic-search-universal, send-alert-notifications, sequence-runner, start-race-season, supply-dispatch, twilio-call-status, twilio-call-twiml, visual-search, wal-health-alert, webhook-outbox-drain, whatsapp-inbound-webhook, winloss-webhook-dispatcher, winloss-webhook-drain, winloss-webhook-health-monitor
- env de integração (só nomes): CATALOG_SYNC_WEBHOOK_SECRET, CRM_CALLBACK_API_KEY, DEEPSEEK_API_KEY, DESIGN_SYNC_WEBHOOK_SECRET, ELEVENLABS_API_KEY, EVOLUTION_API_KEY, EVOLUTION_API_URL, EVOLUTION_INSTANCE, FINANCE_CREDITO_WEBHOOK_SECRET, FRESHDESK_API_KEY, INTERCOM_ACCESS_TOKEN, METRICS_INGEST_TOKEN, OPENROUTER_API_KEY, PROMOGIFTS_WEBHOOK_SECRET, PROMO_EVENTOS_WEBHOOK_SECRETS, PROMO_FINANCE_CREDITO_WEBHOOK_SECRET, PROMO_FINANCE_CREDITO_WEBHOOK_URL, PROMO_FINANCE_WEBHOOK_SECRET, PROMO_SUPPLY_WEBHOOK_SECRET, PROMO_SUPPLY_WEBHOOK_URL, QUOTE_CONVERSION_WEBHOOK_URL, QUOTE_SYNC_API_KEY, QUOTE_SYNC_WEBHOOK_SECRET, RESEND_API_KEY, SINGU_API_KEY, SLACK_ALERT_WEBHOOK_URL, SLACK_DIGEST_WEBHOOK_URL, SLACK_WEBHOOK_URL, TEST_USER_ACCESS_TOKEN, TWILIO_ALLOWED_DIAL_PREFIXES, TWILIO_AUTH_TOKEN, TWILIO_CALL_STATUS_URL, TWILIO_TWIML_URL, UNSUBSCRIBE_SECRET, V4_CALLBACK_API_KEY, VITE_SENTRY_DSN, WHATSAPP_INBOUND_WEBHOOK_SECRET, ZAPP_PODE_FECHAR_SECRET, ZENDESK_API_TOKEN

## Permissões / papéis
- papéis no código: alert (73), user (52), system (43), closer (29), admin (26), sdr (26), status (23), authenticated (21), hybrid (14), manager (11), region (10), list (7), button (6), img (6), assistant (5), main (5), salesperson (5), group (4), note (4), decision_maker (3), grid (3), influencer (3), tablist (3), alertdialog (2), blocker (2), champion (2), combobox (2), dialog (2), gridcell (2), listitem (2), presentation (2), radio (2), radiogroup (2), row (2), string (2), tab (2), tool (2), Roles (1), SDR (1), account_owner (1), agent (1), anon (1), checkbox (1), columnheader (1), coordenador_comercial (1), coordenador_financeiro (1), dev (1), economic (1), economic_buyer (1), link (1), listbox (1), meter (1), navigation (1), progressbar (1), rei (1), rowheader (1), sales_rep (1), service_role (1), slider (1), sup (1), table (1), technical (1), toolbar (1), tooltip (1), vendedor (1)
- enums de papel: salesperson_role: sdr|closer|hybrid; app_role: admin|manager|salesperson|coordenador_comercial|coordenador_comercial|coordenador_comercial|coordenador_financeiro
- guards: src/components/auth/ProtectedRoute.tsx, src/components/navigation/NavigationGuard.tsx · rotas protegidas: 49 · públicas: /*, /abm, /acesso-negado, /admin/alcada-desconto, /admin/envios-parciais, /admin/regras-comissao, /admin/regras-do-orcamento, /agenda, /agentes, /analytics, /analytics/abc, /analytics/closing-time, /analytics/deal-velocity, /analytics/emails, /analytics/evolution, /analytics/objections, /analytics/win-loss, /aprovacoes, /arena, /assinatura-digital, /assistente, /atividades, /automacao-inteligente, /automacoes, /benchmarking, /bi-closer, /bi-gestor, /bi-sdr, /bi-vendedor, /busca, /busca-inteligente, /cadencias, /cadencias-orcamentos, /calendario, /clientes, /coaching-inteligente, /comissoes, /comparador-precos, /competencias, /configuracoes, /contas/:id, /conversational-intelligence, /conversational-intelligence/gravacoes, /conversational-intelligence/insights, /customer-success, /customer-success-360, /deal-intelligence, /deals-esquecidos, /deduplicacao, /desafios, /desafios-diarios, /email-tracking, /embed/report/:token, /engagement/abm, /engagement/abm/:accountId, /engagement/bulk-composer, /engagement/dialer, /engagement/email-scoring, /engagement/send-time, /estoque, /evolucao-precos, /ferramentas/bi, /follow-up, /follow-up/audit, /fonte-leads, /forecast, /fornecedores, /funil, /gamificacao/badges, /gatilhos-inatividade, /health-score, /icp, /importar-exportar, /inteligencia, /inteligencia-compras, /inteligencia-preditiva, /kanban-clientes, /lead-routing, /lead-scoring, /mapa-clientes, /metas, /metas-atividades, /metricas-categoria, /meu-assistente, /minhas-premiacoes, /momentos-criticos, /multichannel, /notificacoes, /nps, /onboarding-tracking, /orcamentos, /perfil-gamer, /perguntar, /pipeline, /playbooks, /politica-frete, /politica-prazo, /portfolio, /previsao-demanda, /pricing-intelligence, /produtos, /race-arena, /race-arena/career, /race-arena/closer, /race-arena/garage, /race-arena/sdr, /race-arena/spectator/:seasonId, /ranking, /relatorio-atividades, /relatorios, /relatorios-agendados, /relatorios-custom, /relatorios-custom/:id, /relatorios-custom/link/:token, /relatorios-email, /relatorios-executivos, /relatorios/cohort, /relatorios/funil, /reset-password, /revenue-forecast, /revenue-forecast-v2, /revenue-intelligence, /revops, /roi, /sales-enablement, /sequences, /sla-tracking, /tarefas, /team-activity, /territorios, /territory-optimization, /times, /top-produtos, /vendedores, /victory-feed, /webhooks, /win-loss-intelligence, /workflow-builder, /workflows
- feature flags: ENABLE_RLS, FEATURE_X, experimental_ui, nova-tela, novo-inbox, security.mfa_enforced

## Alertas (baseline.json → alertas)
- rotas_sem_arquivo: 1 — ex.: /contas/:id
- componentes_ambiguos: 0
- menu_sem_destino: 22 — ex.: Análises -> /dashboard/analises, Colete um power-up -> powerup, Competição -> /dashboard/competicao
- edges_orfas: 24 — ex.: activity-goal-alerts, admin-conversion-trail, ai-agent-orchestrator
- edges_chamadas_sem_pasta: 4 — ex.: calendario-api, credito-solicitacao, receber-venda-aprovada
- tabelas_sem_rls: 5 — ex.: ab_tests, experiment_variants, experiments
- tabelas_usadas_sem_definicao: 1 — ex.: table
- tabelas_com_drift_migration_vs_types: 0
- rpcs_sem_definicao: 3 — ex.: tarefas_api_atualizar, tarefas_api_listar, tarefas_processar_evento
- componentes_orfaos: 0
- componentes_com_nome_duplicado: 22 — ex.: ActivityHeatmap, BIProductCard, BuyingCommitteeCard
- scripts_orfaos: 0
- env_usadas_nao_declaradas: 10 — ex.: DEV, MODE, VITE_APP_URL
- ciclos_de_import: 2
- possiveis_segredos_no_codigo: 2 — ex.: scripts/ai-context/cenarios.mjs:102, scripts/ci/inventario-banco.unit.mjs:180

## Grafo de código (graphify)
- 37275 nós · 105576 arestas · 1758 comunidades · grafo do commit `58cab963`
- comunidades maiores: schema.sql (1353), Card (1350), Button (1012), vitest (764), Skeleton (667), public (659), public.sales (631), public.salespeople (613), Parcial (501) (495), @tanstack/react-query (464), Badge (400), Índice (394)
- símbolos mais chamados: Card (src/components/ui/card.tsx), CardContent (src/components/ui/card.tsx), Button (src/components/ui/button.tsx), Badge (src/components/ui/badge.tsx), CardHeader (src/components/ui/card.tsx), CardTitle (src/components/ui/card.tsx), cn() (src/lib/utils.ts), Skeleton (src/components/ui/skeleton.tsx), Input (src/components/ui/input.tsx), Label (src/components/ui/label.tsx), formatBRL() (src/lib/money.ts), SelectContent (src/components/ui/select.tsx)
- consulta local: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<X>"`

## Hotspots (arquivos mais alterados, 90 dias)
- supabase/schema.sql (116)
- inventario/estado/rotas.json (65)
- src/integrations/supabase/types.ts (51)
- docs/API.md (34)
- package.json (26)
- package-lock.json (25)
- deno.lock (17)
- scripts/db-audit/legacy-ledger-versions.txt (13)
- .github/workflows/pr-checks.yml (12)
- scripts/run-sql-tests.sh (12)
- src/pages/AcompanhamentoPedidoDetalhe.tsx (12)
- docs/estado/policies-snapshot.json (10)
- supabase/functions/_shared/webhook-validator.ts (10)
- CHANGELOG.md (9)
- scripts/service-role-baseline.json (9)

## Workflows
- `a11y-sweep.yml` — A11y Sweep (UI PRs) (pull_request, workflow_dispatch)
- `apply-migration.yml` — Apply Migration (workflow_dispatch)
- `auto-apply-migrations.yml` — Auto Apply Migrations (push)
- `automation-local.yml` — Automação local (pull_request, push, workflow_dispatch)
- `ci-failure-alert.yml` — CI Failure Alert (workflow_dispatch, workflow_run)
- `codeql.yml` — CodeQL (pull_request, push, schedule, workflow_dispatch; cron 23 4 * * 1)
- `contexto-testes.yml` — Testes das automações de contexto (pull_request, push, workflow_dispatch)
- `contexto.yml` — Contexto para agentes de IA (10 min) (push, schedule, workflow_dispatch; cron 3 * * * *)
- `cron-monitoring.yml` — Cron Monitoring Regression (pull_request, push, schedule, workflow_dispatch; cron 0 6 * * *)
- `db-backup.yml` — DB Backup (off-site) (schedule, workflow_dispatch; cron 0 3 * * *)
- `db-probe.yml` — DB Probe (read-only) (workflow_dispatch)
- `dependabot-automerge.yml` — Dependabot Auto-merge (pull_request, schedule, workflow_dispatch; cron 30 11 * * *)
- `dependabot-fix-lockfile.yml` — Dependabot – Fix deno.lock (schedule, workflow_dispatch; cron 23 */2 * * *)
- `dependency-review.yml` — Dependency Review (pull_request)
- `deploy.yml` — Deploy Pipeline (push, workflow_dispatch)
- `edge-functions-guards.yml` — Edge Functions Guards (pull_request, push)
- `edge-surface-drift.yml` — Edge Surface Drift (pull_request, schedule, workflow_dispatch; cron 17 6 * * *)
- `graphify-diario.yml` — Grafo do Graphify (diario) (schedule, workflow_dispatch; cron 17 6 * * *)
- `graphify.yml` — Graphify Foundation (pull_request, push, workflow_dispatch)
- `inventario-estado-semanal.yml` — Inventário do estado real (semanal) (schedule, workflow_dispatch; cron 23 10 * * 1)
- `main.yml` — CI/CD — Post-merge Main (push)
- `migrations-drift.yml` — Migrations Drift (pull_request, push, schedule, workflow_dispatch; cron 0 7 * * *)
- `pr-checks.yml` — PR Checks (pull_request, push, workflow_dispatch)
- `pr-review-sla.yml` — PR Review SLA (schedule, workflow_dispatch; cron 0 12 * * 1-5)
- `provisionar-chaves-ligacao-pedido.yml` — Provisionar chaves de ligacao do pedido (workflow_dispatch)
- `provisionar-secret-design-sync.yml` — Provisionar secret do webhook Promo Design (workflow_dispatch)
- `provisionar-secret-eventos-inbox.yml` — Provisionar secret do recebedor eventos-inbox (workflow_dispatch)
- `provisionar-secret-finance-credito.yml` — Provisionar secrets da integracao de credito (Finance) (workflow_dispatch)
- `provisionar-secret-resend.yml` — Provisionar secret do Resend (workflow_dispatch)
- `provisionar-secret-supply-webhook.yml` — Provisionar secret do webhook Promo Supply (workflow_dispatch)
- `public-surface.yml` — Public Surface (pull_request, push, schedule, workflow_dispatch; cron 30 7 * * *)
- `qa-exhaustive.yml` — QA Exhaustive (Weekly) (schedule, workflow_dispatch; cron 0 3 * * 1)
- `quote-to-sale-e2e.yml` — Quote-to-Sale Guard Rails (workflow_dispatch)
- `release-please.yml` — Release Please (push, workflow_dispatch)
- `types-sync.yml` — types-sync (push, schedule, workflow_dispatch; cron 49 5 * * 1)

## Scripts npm
- `maintenance:doctor`: `sh scripts/maintenance/run.sh doctor --root .`
- `maintenance:check`: `sh scripts/maintenance/run.sh check --root . --ref origin/main`
- `maintenance:heal`: `sh scripts/maintenance/run.sh heal --root . --ref origin/main`
- `test:maintenance`: `node --test scripts/maintenance/maintenance.unit.mjs`
- `schema:regen`: `python3 scripts/db/generate-schema-sql.py`
- `schema:fresh`: `node scripts/db/check-schema-sql-fresh.mjs`
- `dev`: `vite --host`
- `dev:bun`: `bunx vite --host`
- `dev:node`: `vite --host`
- `build`: `vite build`
- `build:bun`: `bunx vite build`
- `build:node`: `vite build`
- `build:dev`: `vite build --mode development`
- `preview`: `vite preview`
- `test`: `vitest run`
- `test:watch`: `vitest`
- `test:coverage`: `vitest run --coverage`
- `coverage:ratchet`: `node scripts/check-coverage-ratchet.mjs`
- `coverage:ladder`: `node scripts/check-coverage-ladder.mjs`
- `test:config`: `tsx scripts/check-test-spec-patterns.ts`
- `coverage:baseline:update`: `node scripts/update-coverage-baseline.mjs`
- `test:e2e`: `playwright test`
- `test:e2e:ui`: `playwright test --ui`
- `lint`: `eslint . --report-unused-disable-directives --max-warnings 0`
- `lint:complexity`: `eslint . --report-unused-disable-directives --rule 'complexity: [warn, 20]' --rule 'max-lines: [warn, { max: 600, skipBlankLines: true, skipComments: true }]' --max-warnings 134`
- `lint:fix`: `eslint . --fix`
- `format`: `prettier --write "src/**/*.{ts,tsx,css,json}"`
- `format:check`: `prettier --check "src/**/*.{ts,tsx,css,json}"`
- `typecheck`: `tsc --noEmit`
- `typecheck:baseline`: `node scripts/check-typecheck-baseline.mjs`
- `typecheck:baseline:update`: `node scripts/update-typecheck-baseline.mjs`
- `prepare`: `husky`
- `deps:check`: `depcruise --config .dependency-cruiser.cjs src supabase/functions/_shared`
- `check:data-layer`: `node scripts/check-data-layer.mjs`
- `check:service-role`: `node scripts/check-service-role-usage.mjs`
- `check:superficie-edge`: `node scripts/check-edge-public-surface.mjs`
- `check:rotas`: `node scripts/inventario/gerar-rotas.mjs --check`
- `check:service-role:update`: `node scripts/check-service-role-usage.mjs --update`
- `check:domain-boundaries`: `node scripts/check-domain-boundaries.mjs`
- `deps:graph`: `depcruise --config .dependency-cruiser.cjs --output-type dot src supabase/functions/_shared | dot -Tsvg -o dependency-graph.svg`
- `a11y:sweep`: `playwright test -c playwright.a11y.config.ts`
- `a11y:report`: `A11Y_REPORT_ONLY=1 playwright test -c playwright.a11y.config.ts`
- `a11y:ratchet`: `node scripts/check-a11y-ratchet.mjs`
- `a11y:baseline:update`: `node scripts/update-a11y-baseline.mjs`
- `test:deno`: `node scripts/deno-test-suite.mjs`
- `test:sql`: `scripts/run-sql-tests.sh`
- `test:load`: `k6 run scripts/load/k6-smoke.js`
- `flaky:report`: `node scripts/flaky-report.mjs`
- `smoke:target`: `tsx scripts/smoke-target-backend.ts`
- `security:secrets`: `tsx scripts/security/check-no-committed-service-role.ts`
- `graphify:test`: `node --test scripts/graphify/*.test.mjs`
- `check:migrations`: `node scripts/check-migrations.mjs`
- `check:api-docs`: `node scripts/gen-api-catalog.mjs --check`
- `check:promo-tarefas`: `node scripts/check-promo-tarefas.mjs`
- `graphify:verify`: `node scripts/graphify/verify-output.mjs`
- `graphify:impact`: `node scripts/graphify/impact-report.mjs`
- `graphify:contracts`: `node scripts/graphify/static-contracts.mjs`
- `graphify:catalog`: `node scripts/graphify/catalog-adapter.mjs`
- `graphify:reconcile`: `node scripts/graphify/reconcile-catalog.mjs`
- `graphify:docs`: `node scripts/graphify/docs-index.mjs`
- `contexto:ia`: `node scripts/ai-context/gerar.mjs --out docs/contexto/codigo`
- `contexto:ia:test`: `node --test scripts/ai-context/gerar.unit.mjs`
- `ci`: `npm run lint && npm run typecheck && npm run security:secrets && npm run check:migrations && npm run check:api-docs && npm run graphify:test && npm run test:coverage && npm run build && node scripts/check-bundle-budget.mjs && node -e "console.log('ci OK — NAO inclui test:deno nem test:sql (precisam de Deno e de banco); use npm run ci:full')"`
- `ci:full`: `npm run ci && npm run test:deno && npm run test:sql`
- `debt:report`: `node scripts/debt-report.mjs`
- `automation:doctor`: `node scripts/automation.mjs doctor`
- `automation:test`: `node scripts/automation.mjs test`
- `automation:check`: `node scripts/automation.mjs check --ref HEAD`
- `automation:heal`: `node scripts/automation.mjs heal --ref origin/main`
- `automation:nightly`: `node scripts/automation.mjs nightly --ref origin/main`
- `automation:graph`: `node scripts/automation.mjs graph`
- `automation:status`: `node scripts/automation.mjs graph status`
- `automation:install-hooks`: `node scripts/automation.mjs install-hooks`
- `automation:uninstall-hooks`: `node scripts/automation.mjs uninstall-hooks`

## Documentos (raiz e docs/)
- `.github/ENVIRONMENTS.md` — GitHub Environments — Modelo de Segurança (77 linhas)
- `.github/pull_request_template.md` (92 linhas)
- `AGENTS.md` — AGENTS.md — Promo_Champions_V2.1 (88 linhas)
- `CHANGELOG.md` — Changelog (746 linhas)
- `CLAUDE.md` (2 linhas)
- `CODE_OF_CONDUCT.md` — Código de Conduta — Promo Champions (38 linhas)
- `CONTRIBUTING.md` — Contribuindo com Promo Champions v2 (78 linhas)
- `PENDENCIAS.md` — PENDÊNCIAS — Workflows com bloqueio externo (419 linhas)
- `README.md` — 🏆 Promo Champions v2 — Sales Performance Platform (126 linhas)
- `RELATORIO_CI.md` — RELATORIO_CI.md — Promo Champions V2.1 (1017 linhas)
- `RELEASE_NOTES.md` — Release v2.1.0 — Mega-Jornada 10/10 (78 linhas)
- `SECURITY.md` — 🔒 Política de Segurança (194 linhas)
- `TEST_QUALITY_REPORT.md` — 📊 Relatório Real de Qualidade e Testes (61 linhas)
- `docs/API.md` — API — Promo Champions V2.1 (1158 linhas)
- `docs/ARCHITECTURE.md` — Arquitetura — Promo Champions V2.1 (143 linhas)
- `docs/AUTH_CONFIG.md` — Checklist — Configuração server-side do Supabase Auth (56 linhas)
- `docs/AUTOMACAO_LOCAL.md` — Automação local — Promo_Champions_V2.1 (176 linhas)
- `docs/DATA_DICTIONARY.md` — Dicionário de Dados — Promo Champions V2.1 (7084 linhas)
- `docs/DATA_RETENTION.md` — DATA RETENTION — Política de retenção e purge (95 linhas)
- `docs/DEAD_TABLES.md` — DEAD TABLES — Tabelas sem referência no código (259 linhas)
- `docs/DEAL_RISK_CRITERIA.md` — Critério canônico de "deal em risco" (26 linhas)
- `docs/DECISOES_PENDENTES_DO_DONO.md` — Decisões pendentes do dono — 02/12/2026 (421 linhas)
- `docs/DEPLOYMENT.md` — Deploy — Promo Champions V2.1 (116 linhas)
- `docs/DESIGN_SYSTEM.md` — Design System - Promo Champions (1183 linhas)
- `docs/DOCUMENTACAO_SISTEMA.md` — 📋 Documentação Completa do Sistema — Promo Champions (Sales Arena) (1746 linhas)
- `docs/DR_PLAN.md` — Plano de Recuperação de Desastres (DR Plan) (127 linhas)
- `docs/ENGINEERING_MANIFESTO.md` — Manifesto de Excelência em Engenharia de Software (Nível 10/10) (71 linhas)
- `docs/ER.md` — Diagrama ER — Promo Champions V2.1 (519 linhas)
- `docs/FAQ_TROUBLESHOOTING.md` — FAQ — Troubleshooting de integrações externas (77 linhas)
- `docs/FEATURE_SUMMARY.md` — 📊 Promo Champions - Complete Feature Summary (129 linhas)
- `docs/FUNCIONALIDADES_COMPLETAS.md` — 📋 PROMO CHAMPIONS — Mapeamento Completo de Funcionalidades (731 linhas)
- `docs/FUNCIONALIDADES_SEM_UI.md` — 🧩 Funcionalidades com Backend/Hook prontos mas SEM UI Completa (281 linhas)
- `docs/FUNCIONALIDADES_SISTEMA.md` — 📋 Levantamento Completo de Funcionalidades — Sales Arena (598 linhas)
- `docs/GAPS_CLASSE_MUNDIAL.md` — 🌍 Análise de Gaps — Promo Champions vs CRMs de Classe Mundial (310 linhas)
- `docs/HOTFIX.md` — Procedimento de hotfix (53 linhas)
- `docs/LGPD.md` — LGPD — Conformidade no Promo Champions V2.1 (150 linhas)
- `docs/PAGINACAO_SEM_LIMITE.md` — Consultas sem paginação — auditoria e classificação de risco (162 linhas)
- `docs/PERFORMANCE_CONSULTAS_SEM_LIMITE.md` — Consultas sem paginação — auditoria e classificação (etapa 163) (138 linhas)
- `docs/PROCESSOS.md` — Processos — rituais que sobrevivem a uma pessoa (99 linhas)
- `docs/REPORTING_BI_COMPLETE.md` — Reporting & BI — estado em 2026-10-18 (79 linhas)
- `docs/RLS_AUDIT_QUERIES.md` — Queries de auditoria RLS / grants — executar no banco real (187 linhas)
- `docs/RLS_MATRIX.md` — Matriz RLS — tabela × papel (619 linhas)
- `docs/ROLLBACK.md` — Procedimento de Rollback (31 linhas)
- `docs/RUNBOOK.md` — 🚀 Runbook Operacional — Promo Champions (495 linhas)
- `docs/SCHEMA_CONVENTIONS.md` — SCHEMA CONVENTIONS — Convenções de banco (Promo Champions V2.1) (122 linhas)
- `docs/SEC-08_SERVICE_ROLE_AUDIT.md` — SEC-08 · Auditoria de uso de `SUPABASE_SERVICE_ROLE_KEY` (109 linhas)
- `docs/SECRETS_ROTATION.md` — Rotação de Secrets — Inventário e Política (184 linhas)
- `docs/SECURITY.md` — Security Guidelines (154 linhas)
- `docs/SECURITY_HARDENING.md` — Hardening de Segurança — SECURITY DEFINER, RLS, Edge Functions & WAL (240 linhas)
- `docs/SECURITY_HEADERS.md` — Headers de segurança — hosting e edge functions (48 linhas)
- `docs/SENHA_HISTORICO_DECISAO.md` — Decisão — regra "não reutilizar senha" (`password_history`) (39 linhas)
- `docs/SIZING.md` — Sizing — gatilhos de upgrade de plano (Supabase + Vercel) (34 linhas)
- `docs/STAGING.md` — Staging — Promo Champions V2.1 (70 linhas)
- `docs/TECH_DEBT.md` — Quadro de débito técnico — Promo Champions V2.1 (65 linhas)
- `docs/TELEMETRY_MODULE_DOCS.md` — 📊 Módulo de Telemetria de Queries — Documentação Completa (909 linhas)
- `docs/TYPE_DEBT.md` — TYPE_DEBT — débito de tipagem do frontend (104 linhas)
- `docs/WEBHOOKS_SAIDA.md` — Webhooks de saída — como o receptor valida a assinatura (45 linhas)
- `docs/WINLOSS_WEBHOOK_OBSERVABILITY.md` (38 linhas)
- `docs/ZERO_DOWNTIME_MIGRATIONS.md` — Migrations sem downtime — disciplina expand-contract (69 linhas)
- `docs/accessibility-checklist.md` — ♿ Accessibility Checklist — Promo Champions v2 (100 linhas)
- `docs/auditoria-branches-261231.md` — Auditoria de branches — 31/12/2026 (263 linhas)
- `docs/auditoria_enterprise_v5.md` — 🏆 PROMO CHAMPIONS - RELATÓRIO DE AUDITORIA ENTERPRISE (V5.0) (95 linhas)
- `docs/component-guidelines.md` — 🏗 Component Guidelines — Promo Champions v2 (42 linhas)
- `docs/dependabots-pendentes.md` (5 linhas)
- `docs/inventario-branches-prs.md` — Inventário byte a byte de branches e PRs (31 linhas)
- `docs/prod-readiness.md` — Prontidão para produção — Promo_Champions_V2.1 (1065 linhas)
- `docs/soft-delete.md` — Soft delete — política por tabela (58 linhas)
- `docs/style-guide.md` — 🎨 Style Guide — Promo Champions v2 (36 linhas)
- `docs/triagem-branches-261222.md` — Triagem byte a byte das branches sem PR aberta (2026-12-22) (29 linhas)
- `sql-coverage-matrix.md` — Matriz de cobertura — suites SQL × tabelas public (525 linhas)
- subpastas de docs/: docs/auditoria (63), docs/decisions (27), docs/estado (25), docs/runbooks (21), docs/qa (15), docs/agentes (12), docs/reports (11), docs/execucao (9), docs/graphify (9), docs/pendencias (6), docs/auditoria-design (5), docs/contratos (4), docs/garimpo (3), docs/contexto (2), docs/benchmark (1), docs/handoff (1), docs/integracoes (1), docs/planos (1), docs/postmortems (1), docs/resgate-bd-docker (1), docs/testes (1)
- CHANGELOG topo: [1.22.2](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.22.1...promo-champions-v2-v1.22.2) (2026-12-30)

## Últimos commits
- 2027-01-02 `58cab96` feat(db): pedido abaixo do mínimo só passa com o Coordenador Comercial ou o Financeiro (E715) (#2051)
- 2027-01-02 `8822cb2` test(e230): prova que venda de teste fica fora de metas, ranking e painel + trava de destino dos E2E (#2032)
- 2027-01-02 `e92ec16` test(e376): recusa envio parcial vazio, quantidade nula e item nulo (#2033)
- 2027-01-02 `21eb1a2` feat(db): liga Supply e Logística ao pedido formalizado e cria um pedido de teste (E270) (#2049)
- 2027-01-02 `d6abfdc` chore(types): tipos e retrato de permissões com as tabelas de devolução (#2050)
- 2027-01-02 `b8b5f6d` feat(db): devolução ou troca do cliente, do registro ao desfecho (E491) (#2046)
- 2027-01-02 `447d920` fix(eventos): Supply recebe o pedido formalizado com origem champions (E270) (#2044)
- 2027-01-02 `3a1fe33` chore: atualiza o grafo do Graphify [auto] (#2047)
- 2027-01-02 `f4c65e2` chore(types): sincroniza types.ts com o banco oficial [auto] (#2045)
- 2027-01-01 `4be5cbd` feat(db): sinal pago pelo Financeiro e envio parcial com faturar parcial (E378 + E376) (#2043)
- 2027-01-01 `f057b47` chore(types): sincroniza types.ts com o banco oficial [auto] (#2041)
- 2027-01-01 `2241461` feat(db): carteira do cliente segue o responsavel que o Singu define (E263) (#2039)
- 2027-01-01 `2a45731` chore(types): sincroniza types.ts com o banco oficial [auto] (#2036)
- 2027-01-01 `00ff951` feat(db): destinos do Supply e da logistica para pedido.formalizado, desligados (E732) (#2035)
- 2027-01-01 `1694a5c` chore: atualiza o grafo do Graphify [auto] (#2031)

## Arquivos deste diretório
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/manifest.json` (commit, data, hashes, erros — único arquivo com data/hora)
