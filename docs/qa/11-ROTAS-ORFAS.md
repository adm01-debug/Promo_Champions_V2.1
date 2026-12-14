# Rotas fora do menu — varredura e decisão por rota (etapa 113)

**Fonte da medição:** `inventario/estado/rotas.json` (gerado por `scripts/inventario/gerar-rotas.mjs`, 12/12/2026) — 186 URLs, 177 páginas distintas, 222 itens de menu, **35 URLs sem entrada no menu**. Complementado por varredura de navegação em `src/**/*.{ts,tsx}` (2.665 arquivos; excluídos `AppRoutes.tsx`, `lazyPages.ts`, `routeAccess.ts`, `sidebarMenuData.ts`, `useBackNavigation.ts` e testes), procurando `to=`, `navigate(` e `href` para o caminho.

**Por que a contagem é 35 e não 24:** o achado A-76 falava de ~24 rotas na medição anterior; o inventário atual tem mais páginas. A varredura abaixo é a fotografia do estado atual — não uma correção do número antigo.

**Critério de decisão.** "Fora do menu" não é defeito por si (a spec 113 diz isso explicitamente). O que é defeito é rota **sem menu e sem nenhum caminho de chegada** — trabalho entregue que ninguém alcança. A coluna *Chegada* mostra o link medido; quando não há, a linha recebe ação.

## Decisão por rota

| # | Rota | Chegada medida | Decisão |
| --- | --- | --- | --- |
| 1 | `/` | raiz, resolve para o dashboard | manter |
| 2 | `*` | catch-all `NotFound` | manter |
| 3 | `/acesso-negado` | `ProtectedRoute.tsx:21` (`fallbackPath`), `useMfaEnforcement.ts:30` | manter — é destino de redirect, não item de menu |
| 4 | `/acompanhamento-pedidos/:id` | `OrderTrackingCard.tsx`, `OrderDetailPage.tsx` | manter — link de rastreio enviado ao cliente |
| 5 | `/admin/alertas-churn/historico` | `AdminAlertasChurn.tsx` (botão "histórico") | manter — drill-down da tela pai |
| 6 | `/admin/comercial` | `Metas.tsx`, `AdminQuickLinks.tsx` | manter — já aparece no Acesso Rápido do admin |
| 7 | `/admin/regras-comissao` | `AdminComissoes.tsx`, `AdminQuickLinks.tsx` | manter — idem |
| 8 | `/admin/webhooks-timeline` | `WebhooksTab.tsx`, `WebhookAlertHistoryPage.tsx`, `AdminQuickLinks.tsx` | manter — idem |
| 9 | `/analytics/abc` | `ABCAnalysis.tsx` (botão "página dedicada") no hub `/analytics` (menu) | manter — drill-down |
| 10 | `/analytics/closing-time` | `ClosingTimeChart.tsx` | manter — drill-down |
| 11 | `/analytics/deal-velocity` | `DealVelocityChart.tsx` | manter — drill-down |
| 12 | `/analytics/evolution` | `EvolutionChart.tsx` | manter — drill-down |
| 13 | `/analytics/objections` | `ObjectionsLibrary.tsx` | manter — drill-down |
| 14 | `/auth` | `ProtectedRoute.tsx`, `MainLayout.tsx`, `CompetitiveStatusBar.tsx`, `ResetPassword.tsx` | manter — público, destino de redirect |
| 15 | `/bitrix24`, `/bitrix24/*` | `Bitrix24Tab.tsx` (tela de Integrações) | manter — decisão do dono: Bitrix24 fora do ecossistema, **não expandir** |
| 16 | `/contas/:id` | `LegacyAccountRedirect` (`AppRoutes.tsx:219,1225`) | manter — compatibilidade com link legado que redireciona para o detalhe canônico |
| 17 | `/conversational-intelligence/gravacoes` | `ConversationalIntelligenceHub.tsx`, `MomentosCriticos.tsx` | manter — aba do hub |
| 18 | `/dashboard` | `Index.tsx`, `useDashboardRedirect.ts`, `useVoiceNavigation.ts` | manter — destino canônico |
| 19 | `/docs` | `EmptyStateGuide.tsx` | manter |
| 20 | `/embed/report/:token` | gerado pelo `EmbedTokenManagerDialog` + function `report-embed-public` | manter — **deliberadamente** por link externo |
| 21 | `/engagement/abm/:accountId` | `TopAccountsLeaderboard.tsx`, `NextBestWinLossCard.tsx`, `VirtualDealsList.tsx` | manter |
| 22 | `/follow-up/audit` | `FollowUpHeader.tsx` | manter |
| 23 | `/meus-pedidos` | `AdminCreditAnalysisPage.tsx` | manter — área do cliente |
| 24 | `/meus-pedidos/:id` | `AdminCreditAnalysisPage.tsx` | manter |
| 25 | `/race-arena/closer` | `RaceArenaAdmin.tsx`, `RaceArenaHub.tsx` | manter |
| 26 | `/race-arena/sdr` | `RaceArenaAdmin.tsx`, `RaceArenaHub.tsx` | manter |
| 27 | `/race-arena/garage` | `RaceArenaHeader.tsx` | manter |
| 28 | `/race-arena/spectator/:seasonId` | **nenhuma** — só `useBackNavigation.ts:28` | **corrigida nesta etapa** — ver abaixo |
| 29 | `/relatorios-custom` | `CustomReportWidget.tsx` (widget do dashboard) | manter |
| 30 | `/relatorios-custom/:id` | `CustomReportWidget.tsx`, `CustomReports.tsx` | manter |
| 31 | `/reset-password` | `useAuthForm.ts:169` (`redirectTo` do e-mail de recuperação) | manter — chegada pelo e-mail |
| 32 | `/revenue-intelligence` | `IntelligenceCockpit.tsx`, `CommandPalette.tsx` | manter |
| 33 | `/vendas/:id` | `MarginAlertsCard.tsx`, `CriticalMarkupAlertCard.tsx`, `SDRIntelligenceHighlights.tsx`, `CommandPalette.tsx` e outros | manter |
| 34 | `/vendedor/:id` | `RankingGridItem.tsx`, `CoachingIntelligenceHub.tsx`, `Vendedores.tsx` | manter |
| 35 | `/bitrix24/*` | `Bitrix24Tab.tsx` | manter — variante aninhada da #15 |

## Rota órfã de verdade — `/race-arena/spectator/:seasonId`

**Diagnóstico:** a página existe (`RaceSpectator.tsx`), lê a view pública `race_spectator_view` e é declarada como rota pública em `AppRoutes.tsx:247` — inclusive com comentário de propósito ("modo espectador público, ideal para TVs do escritório"). Mas **nenhum arquivo do app gerava o link**: a única referência era `useBackNavigation.ts:28` (mapa de "voltar"), que só funciona depois de já estar na página. Resultado: para usar a TV do escritório era preciso alguém digitar a URL com o UUID da temporada.

**Correção:** botão **"Abrir modo espectador (TV do escritório)"** na coluna Ações de cada temporada em `SeasonsManagerTable.tsx` (a tela de administração da corrida, alcançável por `/race-arena` → admin). Abre em aba nova (`target="_blank"`), porque o uso é uma TV/monitor separado.

**Prova:** `src/components/race/admin/SeasonsManagerTable.test.tsx` — o link resolve para `/race-arena/spectator/<id-da-temporada>` com `target="_blank"`. Contraprova executada: com o arquivo restaurado ao `HEAD` (sem o botão) o teste **falha** (`Unable to find an element with title 'Abrir modo espectador...'`); com o patch reaplicado, **passa**.

## O que **não** foi feito

- Nenhuma rota foi removida. Remover rota é decisão de produto, não de auditoria — e a regra do projeto é que tela sem link é trabalho incompleto a ser ligado, não apagado.
- Nenhuma entrada de menu nova foi criada para as rotas que já têm caminho de chegada (drill-down, Acesso Rápido do admin, área do cliente). Menu com 222 itens já é o problema oposto.