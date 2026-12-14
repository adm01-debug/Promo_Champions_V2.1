# Consultas sem limite — classificação de risco (etapa 163)

Levantamento da etapa 163 do plano de QA (`docs/qa/04-PLANO.md:4091`). Responde à
pergunta que a etapa faz: das consultas sem `.limit()`/`.range()`, **quais correm
risco de truncamento** e quais ficam em backlog.

Reproduzível: `node scripts/qa/consultas-sem-limite.mjs` (resumo) e
`node scripts/qa/consultas-sem-limite.mjs --md` (a tabela completa).

## Resumo

- **546** consultas `.from(...)` em `src/` sem `.limit()`/`.range()`, em 397 arquivos de código.
- **65 exigem correção** — em 45 arquivos, 9 tabelas:
  - **21 truncam hoje**: leem tabela acima do teto de ~1000 linhas do PostgREST sem filtro que corte o resultado;
  - **44 truncam em semanas**: leem tabela entre 700 e 1000 linhas (957 `sales`, 957 `sales_with_markup`, 957 `lead_scores`, 944 `commissions`, 900 `deal_health_scores`).
- **481 não correm risco**: 278 filtram por chave ou pessoa (`.eq`/`.in`) e caem muito abaixo do teto; 203 leem tabela pequena e ficam em backlog.
- **2 das 65 já foram corrigidas** pela etapa 162 (PR #1343) — as duas do relatório de
  atividades da equipe continuam na varredura porque ela lê a `main`, onde a correção
  ainda não entrou.

## Por que o teto importa

O PostgREST devolve no máximo ~1000 linhas por resposta de lista e **corta o resto
em silêncio**: sem erro, sem aviso, e a tela mostra um número menor do que o real.
Não é um problema de performance — é um problema de **número errado**. Por isso a
regra do plano é: consulta que **agrega** passa a agregar no banco (RPC/view);
consulta que **lista** passa a paginar (`fetchAllRows`).

## Método

1. Varredura em `src/**/*.{ts,tsx}` (fora de testes): cada `.from('tabela')` tem a
   cadeia lida até o `;` do statement.
2. Sai da lista quem já pagina (`.limit`, `.range`, `.single`, `.maybeSingle`, `head: true`, `count:`)
   e quem **escreve** (`.insert`, `.upsert`, `.update`, `.delete` — devolvem o que foi enviado, não o banco).
3. Filtro **estreito** = `.eq(` ou `.in(` (corta por chave ou pessoa). `.not(`, `.neq(`,
   `.gte(`, `.lte(`, `.or(` não cortam o bastante e não contam.
4. Volume de cada tabela vem de `scripts/qa/volumes-tabelas.json`, medido por
   `HEAD` + `Prefer: count=exact` no PostgREST de produção em **2026-12-20** (286 tabelas de `public`).
   Antes o plano usava o snapshot de 2026-11-12, que já estava defasado (`notifications` 5.641 → **20.036**).

Limitação: a classificação é heurística — decide por texto, não por tipo. Os 65
candidatos foram lidos um a um; o que passa daqui é ponto de partida, não veredito.

## Volumes medidos (as 15 maiores)

| Tabela                     | Linhas |
| -------------------------- | -----: |
| `audit_logs`               | 93.322 |
| `notifications`            | 20.036 |
| `active_sessions`          |  5.015 |
| `activities`               |  2.229 |
| `lead_score_history`       |  2.181 |
| `race_powerups`            |  1.754 |
| `tasks`                    |  1.592 |
| `daily_challenge_progress` |  1.449 |
| `deal_stage_history`       |  1.429 |
| `deal_stage_transitions`   |  1.429 |
| `lead_scores`              |    957 |
| `sales`                    |    957 |
| `sales_with_markup`        |    957 |
| `commissions`              |    944 |
| `deal_health_scores`       |    900 |

## Já corrigido em outra etapa

| Arquivo                                                       | Etapa | Estado                                                                                                 |
| ------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------ |
| `src/hooks/sales/useSalespersonActivityReport.ts:70` e `:177` | 162   | corrigido na PR #1343 — RPC `get_salesperson_activity_report` + `fetchAllRows` no gráfico de tendência |

## As 65 que exigem correção

`Linhas` = contagem medida na tabela em 2026-12-20. A ordem é por volume.

| Arquivo:linha                                                | Tabela               | Linhas | O que faz               | Solução                |
| ------------------------------------------------------------ | -------------------- | -----: | ----------------------- | ---------------------- |
| `src/components/competitive/ActivityHeatmap.tsx:22`          | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/activities/useActivities.ts:120`                  | `activities`         |   2229 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/activities/useActivities.ts:125`                  | `activities`         |   2229 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/activities/useActivities.ts:340`                  | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/activities/useActivityGoals.ts:85`                | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/activities/useActivityQualityScore.ts:40`         | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/dashboard/useROIDashboard.ts:97`                  | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/sales/useSalespersonActivityReport.ts:70`         | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/sales/useSalespersonActivityReport.ts:177`        | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/usePerformanceComparison.ts:55`                   | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useWeeklyComparison.ts:126`                       | `activities`         |   2229 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/useWeeklyComparison.ts:131`                       | `activities`         |   2229 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/pages/RelatoriosExecutivos.tsx:117`                     | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/services/biService.ts:69`                               | `activities`         |   2229 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useLeadScoring.ts:54`                             | `lead_score_history` |   2181 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/bi/useChurnOverdueBySeller.ts:24`                 | `tasks`              |   1592 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/bi/useChurnTaskCompletion.ts:34`                  | `tasks`              |   1592 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/dashboard/useDashboardKPIsPeriod.ts:141`          | `tasks`              |   1592 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/dashboard/useFunnelData.ts:35`                    | `deal_stage_history` |   1429 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/reporting/useFunnelComparison.ts:30`              | `deal_stage_history` |   1429 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useClosingTime.ts:17`                             | `deal_stage_history` |   1429 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/components/analytics/CohortAnalysis.tsx:50`             | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/components/dashboard/TopProducts.tsx:14`                | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/components/intelligence/PerformanceTrends.tsx:30`       | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/crm/useClientPredictions.ts:22`                   | `sales`              |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/dashboard/useDashboardKPIsPeriod.ts:123`          | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/dashboard/useFunnelData.ts:43`                    | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/dashboard/useFunnelStatusCounts.ts:24`            | `sales`              |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/dashboard/useROIDashboard.ts:79`                  | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/deal-intelligence/useAtRiskDeals.ts:40`           | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts:92` | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/gamification/useFuturisticRanking.ts:57`          | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/gamification/useFuturisticRanking.ts:62`          | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/reporting/useCohortRetention.ts:29`               | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/reporting/useFunnelComparison.ts:35`              | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/reports/useSalesReport.ts:51`                     | `sales_with_markup`  |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/reports/useSalesReport.ts:58`                     | `sales_with_markup`  |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/revenue/useRevenueHistory.ts:21`                  | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/scoring/useLeadScoringMetrics.ts:19`              | `lead_scores`        |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/sdr/useProspectingFunnel.ts:8`                    | `sales`              |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/useBenchmarkData.ts:64`                           | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/useBenchmarkData.ts:78`                           | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useInactiveDeals.ts:129`                          | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/useLeadScoring.ts:75`                             | `sales`              |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/useLeadSourceAnalysis.ts:73`                      | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useMultiplePipelines.ts:94`                       | `sales`              |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/usePerformanceComparison.ts:49`                   | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/usePeriodTrend.ts:82`                             | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/usePipeline.ts:118`                               | `sales`              |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/hooks/useReportData.ts:47`                              | `sales`              |    957 | lista sem filtro        | paginar (fetchAllRows) |
| `src/hooks/useSDRMetrics.ts:221`                             | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useSDRMetrics.ts:290`                             | `lead_scores`        |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useStockForecast.ts:29`                           | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useTrendsData.ts:32`                              | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useWeeklyComparison.ts:111`                       | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/hooks/useWeeklyComparison.ts:118`                       | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/pages/ClientHealthScore.tsx:79`                         | `sales`              |    957 | agrega sem filtro       | agregar no banco (RPC) |
| `src/pages/RelatoriosExecutivos.tsx:89`                      | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/pages/VendedorDashboard.tsx:77`                         | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/pages/VendedorDashboard.tsx:86`                         | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/pages/VendedorDashboard.tsx:93`                         | `sales`              |    957 | lista com filtro fraco  | paginar (fetchAllRows) |
| `src/services/biService.ts:76`                               | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/utils/reportDownload.ts:48`                             | `sales`              |    957 | agrega com filtro fraco | agregar no banco (RPC) |
| `src/hooks/useCommissions.ts:71`                             | `commissions`        |    944 | lista sem filtro        | paginar (fetchAllRows) |
| `src/hooks/deal-intelligence/useDealHealth.ts:99`            | `deal_health_scores` |    900 | lista sem filtro        | paginar (fetchAllRows) |

## Agrupamento para as próximas etapas

As 65 se concentram em poucas tabelas — corrigir por tabela evita 65 PRs:

| Tabela                               |                Consultas | Solução                                                                                                |
| ------------------------------------ | -----------------------: | ------------------------------------------------------------------------------------------------------ |
| `sales` + `sales_with_markup`        |                       40 | uma RPC de agregação do funil/relatórios (contagem por status, produto, período, vendedor)             |
| `activities`                         | 14 (12 após a etapa 162) | RPC de atividades por vendedor/período — o desenho da `get_salesperson_activity_report` serve de molde |
| `deal_stage_history`                 |                        3 | RPC de tempo por estágio                                                                               |
| `tasks`                              |                        3 | RPC de conclusão de tarefas por vendedor                                                               |
| `lead_scores` + `lead_score_history` |                        3 | RPC de métricas de scoring                                                                             |
| `commissions`                        |                        1 | paginar (`fetchAllRows`)                                                                               |
| `deal_health_scores`                 |                        1 | paginar (`fetchAllRows`)                                                                               |

## O que ficou de fora (backlog)

- **278** consultas com filtro por chave ou pessoa — o filtro corta abaixo do teto. Se uma
  delas passar a rodar sem o filtro, volta para esta lista.
- **203** consultas sem filtro estreito em tabela abaixo de 700 linhas. `notifications` (20.036)
  e `audit_logs` (93.322) estão muito acima disso, mas as consultas a essas duas tabelas no
  código filtram por usuário (`.eq`) ou escrevem — por isso não aparecem entre as 65.
- Escrever `.limit(1000)` em tudo **não** resolve: esconde o truncamento em vez de corrigi-lo.
