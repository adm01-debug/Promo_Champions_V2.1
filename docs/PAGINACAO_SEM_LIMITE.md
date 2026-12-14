# Consultas sem paginação — auditoria e classificação de risco

**Etapa:** 163 · **Achado:** A-24 · **Onda 6 / Média / Hooks**
**Varredura executada em:** 2026-12-12, sobre `main` do repositório local
**Depende de:** 162 · **Libera:** 164, 165, 166, 167
**Precisa de aprovação humana antes do merge:** não (documento)

## 0. Veredito

| Faixa                                                                                  | Ocorrências | Precisa de etapa?                           |
| -------------------------------------------------------------------------------------- | ----------: | ------------------------------------------- |
| **A — truncamento provável ou iminente** (tabela ≥ 800 linhas, filtro amplo ou nenhum) |      **74** | **sim** — agrupadas em ~5 correções (§6)    |
| **C — tabela cumulativa abaixo do teto hoje** (200–799 linhas, cresce todo dia)        |          11 | monitorar; entra na etapa quando cruzar 800 |
| **D — view/indefinido** (sem censo de linhas)                                          |          14 | não (sem evidência de volume)               |
| **B — backlog** (igualdade por id, tabela pequena ou estável)                          |         490 | não                                         |
| **Total de SELECT sem `.limit()`/`.range()`/`.single()`**                              |     **589** | —                                           |

**A conclusão que importa:** não são "101 consultas perigosas". São **74 ocorrências reais** que hoje podem devolver
resultado **silenciosamente incompleto** — o PostgREST corta em 1.000 linhas e não avisa. As outras 515 são ruído:
consultam por igualdade (`id`, `user_id`), tabela de configuração ou tabela que nunca passou de 200 linhas.

**Duas ocorrências já estão erradas em produção hoje**, sem precisar esperar nada:
`activities` tem 2.228 linhas e é lida inteira em 17 lugares (o relatório de atividades da equipe, etapa 162, é um deles);
`lead_score_history` tem 1.221 linhas e é lida **sem filtro nenhum** em `src/hooks/useLeadScoring.ts:54`.

**Sobre agregar no cliente:** agregação no front **não** protege. Se a consulta devolve 1.000 de 2.228 linhas,
o painel não mostra "dados parciais" — mostra **um total menor, com aparência de total**. Truncamento em consulta
de contagem é pior que truncamento em lista, porque a lista o usuário percebe e o número não.

## 1. Método e reprodutibilidade

A lista original da auditoria vivia em `scratchpad/qa/sem-paginacao.txt`, que não é versionado. A varredura foi
**refeita do zero** nesta etapa, sobre o código atual. Script usado (lógica completa, ~60 linhas):

```python
# percorre src/**/*.{ts,tsx}; para cada `.from('<tabela>')`:
#  1. avanca a cadeia Supabase respeitando parenteses e continuacao por linha (`.`)
#  2. descarta storage.from(...) e bucket
#  3. descarta insert/update/delete/upsert (nao sofrem paginacao)
#  4. descarta o que ja tem .limit( .range( .single( .maybeSingle( .csv( ou head:true
#  5. classifica o filtro: .eq/.in/.contains -> igualdade; .gte/.lte/.gt/.lt/.like/.is -> periodo/faixa; nenhum -> sem-filtro
#  6. procura .reduce(/Math.sum/.length nas 1200 linhas seguintes -> "agrega no cliente"
```

**Universo medido:** `src/**/*.ts` e `src/**/*.tsx`. Funções em `supabase/functions/` **não** entram (rodam em Deno,
sem teto de 1.000 do PostgREST para `select` normal); `scripts/` e `tests/` também não.

**Limitações declaradas:**

- A classificação de volume usa o **censo de linhas de `docs/estado/11_DADOS_BANCO.md`, coletado em 2026-08-16**.
  Não há medição nova nesta etapa (produção é somente leitura para diagnóstico e a contagem por tabela exigiria
  `count(*)` em 397 tabelas). Os valores de hoje são **≥** esses, nunca menores.
- "Agrega no cliente" é **heurística** (procura `reduce`, `Math.sum`, `.length` na sequência da consulta). Ela não muda
  a faixa: agregação sobre resultado truncado é erro de negócio, não mitigação — ver §0.
- A varredura é textual; uma consulta montada dinamicamente (nome de tabela em variável) não é capturada.
  Não há ocorrência desse padrão nos arquivos tocados pelas faixas A e C.

## 2. Faixa A — 74 ocorrências que exigem etapa

Ordenado por volume da tabela. Todas são `.select()` sem `.limit()`, `.range()` nem `.single()` sobre tabela que
**já está** acima ou **perto** do teto de 1.000 linhas do PostgREST.

| Tabela               | Linhas (censo 2026-08-16) | Filtro        | Ocorrencias | Local (arquivo:linha)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------- | ------------------------: | ------------- | ----------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activities`         |                      2228 | periodo/faixa |          17 | `src/components/analytics/LeadSLAMonitor.tsx:32`<br>`src/components/competitive/ActivityHeatmap.tsx:22`<br>`src/components/sdr/SDRConversionRanking.tsx:78`<br>`src/hooks/activities/useActivities.ts:120`<br>`src/hooks/activities/useActivities.ts:125`<br>`src/hooks/activities/useActivities.ts:340`<br>`src/hooks/activities/useActivityGoals.ts:85`<br>`src/hooks/activities/useActivityQualityScore.ts:40`<br>`src/hooks/dashboard/useROIDashboard.ts:97`<br>`src/hooks/sales/useSalespersonActivityReport.ts:70`<br>`src/hooks/sales/useSalespersonActivityReport.ts:177`<br>`src/hooks/usePerformanceComparison.ts:55`<br>`src/hooks/useSDRActivityTrend.ts:144`<br>`src/hooks/useWeeklyComparison.ts:126`<br>`src/hooks/useWeeklyComparison.ts:131`<br>`src/pages/RelatoriosExecutivos.tsx:117`<br>`src/services/biService.ts:69`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `lead_score_history` |                      1221 | sem-filtro    |           1 | `src/hooks/useLeadScoring.ts:54`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `sales`              |                       954 | periodo/faixa |          32 | `src/components/analytics/CohortAnalysis.tsx:50`<br>`src/components/intelligence/PerformanceTrends.tsx:30`<br>`src/hooks/bi/useBISDR.ts:147`<br>`src/hooks/dashboard/useDashboardKPIsPeriod.ts:123`<br>`src/hooks/dashboard/useFunnelData.ts:43`<br>`src/hooks/dashboard/useROIDashboard.ts:79`<br>`src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts:92`<br>`src/hooks/gamification/useFuturisticRanking.ts:57`<br>`src/hooks/gamification/useFuturisticRanking.ts:62`<br>`src/hooks/reporting/useCohortRetention.ts:29`<br>`src/hooks/reporting/useFunnelComparison.ts:35`<br>`src/hooks/revenue/useRevenueHistory.ts:21`<br>`src/hooks/useBenchmarkData.ts:64`<br>`src/hooks/useBenchmarkData.ts:78`<br>`src/hooks/useLeadSourceAnalysis.ts:73`<br>`src/hooks/useMultiplePipelines.ts:94`<br>`src/hooks/usePerformanceComparison.ts:49`<br>`src/hooks/usePeriodTrend.ts:82`<br>`src/hooks/usePipeline.ts:118`<br>`src/hooks/useSDRMetrics.ts:221`<br>`src/hooks/useStockForecast.ts:29`<br>`src/hooks/useTrendsData.ts:32`<br>`src/hooks/useVendasMacro.ts:46`<br>`src/hooks/useWeeklyComparison.ts:111`<br>`src/hooks/useWeeklyComparison.ts:118`<br>`src/lib/generateMonthlyReport.ts:21`<br>`src/lib/generateMonthlyReport.ts:26`<br>`src/pages/VendedorDashboard.tsx:77`<br>`src/pages/VendedorDashboard.tsx:86`<br>`src/services/biService.ts:47`<br>`src/services/biService.ts:76`<br>`src/utils/reportDownload.ts:48` |
| `sales`              |                       954 | sem-filtro    |          18 | `src/components/analytics/RevenueForecast.tsx:74`<br>`src/components/dashboard/TopProducts.tsx:14`<br>`src/components/sdr/SDRConversionRanking.tsx:88`<br>`src/components/sdr/TopSDRsRanking.tsx:33`<br>`src/components/win-loss/WinLossDealsDrawer.tsx:67`<br>`src/hooks/crm/useClientPredictions.ts:22`<br>`src/hooks/dashboard/useFunnelStatusCounts.ts:24`<br>`src/hooks/deal-intelligence/useAtRiskDeals.ts:40`<br>`src/hooks/sdr/useProspectingFunnel.ts:8`<br>`src/hooks/useCloserMetrics.ts:83`<br>`src/hooks/useCloserMetrics.ts:164`<br>`src/hooks/useInactiveDeals.ts:129`<br>`src/hooks/useLeadScoring.ts:75`<br>`src/hooks/useReportData.ts:47`<br>`src/hooks/useSDRMetrics.ts:87`<br>`src/pages/ClientHealthScore.tsx:79`<br>`src/pages/RelatoriosExecutivos.tsx:89`<br>`src/pages/VendedorDashboard.tsx:93`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `commissions`        |                       942 | sem-filtro    |           1 | `src/hooks/useCommissions.ts:71`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `lead_scores`        |                       900 | sem-filtro    |           3 | `src/components/sdr/RecentProspects.tsx:75`<br>`src/hooks/scoring/useLeadScoringMetrics.ts:19`<br>`src/hooks/useWeightedForecast.ts:66`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `lead_scores`        |                       900 | periodo/faixa |           1 | `src/hooks/useSDRMetrics.ts:290`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `deal_health_scores` |                       900 | sem-filtro    |           1 | `src/hooks/deal-intelligence/useDealHealth.ts:99`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

### 2.1 Amostras conferidas à mão

Três ocorrências foram abertas no código para confirmar que não são falso positivo:

| Local                                                | O que faz                                                                                                                   | Por que trunca                                                                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/hooks/dashboard/useFunnelStatusCounts.ts:24`    | `.from('sales').select('status')` e conta os status no cliente                                                              | `sales` tem 954 linhas: faltam 46 para o funil passar a mostrar menos vendas do que existem                                    |
| `src/hooks/useCommissions.ts:71`                     | `useAllCommissions` — `.from('commissions').select('*, sales(...), salespeople(...)').order('created_at', desc)` sem limite | `commissions` tem 942; com `order('created_at', desc)` o corte de 1.000 mantém as mais **recentes** e deixa as antigas de fora |
| `src/hooks/sales/useSalespersonActivityReport.ts:70` | relatório por pessoa: lê `activities` do período e filtra por `salesperson_id` no cliente                                   | `activities` tem 2.228: **hoje** o relatório já perde atividade de quem tem histórico longo                                    |

## 3. Faixa C — tabelas cumulativas abaixo do teto hoje (11)

Não exigem etapa **agora**, mas a etapa 164/165 precisa decidir antes que cruzem 800 linhas. Entram na fila
quando o censo passar de 800.

| Tabela              | Linhas | Filtro        | Local (arquivo:linha)                               |
| ------------------- | -----: | ------------- | --------------------------------------------------- |
| `deal_outcomes`     |    500 | sem-filtro    | `src/components/icp/ICPPerformanceChart.tsx:24`     |
| `deal_outcomes`     |    500 | sem-filtro    | `src/hooks/sales/useSalespersonCoaching.ts:75`      |
| `deal_outcomes`     |    500 | periodo/faixa | `src/hooks/usePerformanceComparison.ts:62`          |
| `deal_outcomes`     |    500 | sem-filtro    | `src/hooks/useWinLossAnalysis.ts:38`                |
| `quotes`            |    301 | periodo/faixa | `src/hooks/useQuotes.ts:97`                         |
| `quotes`            |    301 | periodo/faixa | `src/hooks/useQuotes.ts:123`                        |
| `tasks`             |    600 | periodo/faixa | `src/hooks/bi/useChurnOverdueBySeller.ts:24`        |
| `tasks`             |    600 | periodo/faixa | `src/hooks/bi/useChurnTaskCompletion.ts:34`         |
| `tasks`             |    600 | periodo/faixa | `src/hooks/dashboard/useDashboardKPIsPeriod.ts:141` |
| `win_loss_analyses` |    500 | sem-filtro    | `src/hooks/deal-intelligence/useWinLoss.ts:94`      |
| `win_loss_analyses` |    500 | periodo/faixa | `src/hooks/win-loss/useInsightsImpact.ts:52`        |

## 4. Faixa D — views e tabelas fora do censo (14)

Sem volume medido, sem evidência de risco. Ficam registradas para não se perder o rastro.

| Tabela                          | Linhas | Filtro        | Local (arquivo:linha)                                                 |
| ------------------------------- | -----: | ------------- | --------------------------------------------------------------------- |
| `conversation_insights_summary` |      — | sem-filtro    | `src/hooks/conversation-intelligence/useConversationScoreboard.ts:39` |
| `cron_job_last_run`             |      — | sem-filtro    | `src/hooks/admin/useSaudeOperacional.ts:56`                           |
| `follow_up_audit_view`          |      — | sem-filtro    | `src/pages/FollowUpAudit.tsx:83`                                      |
| `internal_edge_job_allowlist`   |      — | sem-filtro    | `src/hooks/admin/useSaudeOperacional.ts:248`                          |
| `prize_wheel_prizes`            |      — | sem-filtro    | `src/hooks/gamification/useManagePrizeWheel.ts:23`                    |
| `revenue_forecast_view`         |      — | sem-filtro    | `src/hooks/pipeline/usePipelineHealthScore.ts:9`                      |
| `sales_with_markup`             |      — | periodo/faixa | `src/hooks/reports/useSalesReport.ts:51`                              |
| `sales_with_markup`             |      — | periodo/faixa | `src/hooks/reports/useSalesReport.ts:58`                              |
| `sales_with_markup`             |      — | sem-filtro    | `src/services/salesService.ts:70`                                     |
| `salespeople_public`            |      — | sem-filtro    | `src/components/forecast/RevenueForecastHub.tsx:54`                   |
| `salespeople_public`            |      — | sem-filtro    | `src/hooks/reports/useSalesReport.ts:64`                              |
| `salespeople_public`            |      — | sem-filtro    | `src/hooks/sales/useSalespeopleMin.ts:14`                             |
| `salespeople_public`            |      — | sem-filtro    | `src/hooks/win-loss/useWinLossData.ts:94`                             |
| `webhook_allowed_domains`       |      — | sem-filtro    | `src/hooks/webhooks/useWebhookAllowedDomains.ts:56`                   |

## 5. Faixa B — backlog (490)

490 ocorrências: consultas por igualdade (`id`, `user_id`, `sale_id`), tabelas de configuração/seed e tabelas
com menos de 200 linhas que não crescem por venda. **Não** recebem `.limit(1000)` em massa: o plano proíbe churn,
e um `.limit()` cego transforma um corte acidental em corte definitivo (§ "não tocar" da etapa 163).

## 6. Ordem sugerida para as etapas seguintes

| Prioridade | O que corrigir                                                | Por quê                                               | Etapa que já cobre                              |
| ---------: | ------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------- |
|          1 | `activities` — 17 ocorrências, 2.228 linhas                   | já perde dado hoje; inclui o relatório da equipe      | **162** (relatório da equipe), depois 164       |
|          2 | `sales` — 50 ocorrências, 954 linhas                          | funil, KPIs, forecast e rankings; a 46 linhas do teto | **164** (agregar no banco os indicadores de BI) |
|          3 | `lead_score_history` (`useLeadScoring.ts:54`) e `lead_scores` | leitura **sem filtro** de 1.221 e 900 linhas          | 165/166                                         |
|          4 | `commissions` (`useAllCommissions`)                           | corte deixa as comissões antigas de fora              | 167                                             |
|          5 | `deal_health_scores` 900                                      | leitura sem filtro com 3 joins                        | 167                                             |

**Regra de correção (para não repetir o erro):** agregue no banco (`select` com `count`/`sum`, ou RPC/view)
quando a tela mostra **número** ou **ranking**; pagine com `.range()` + `count` quando a tela mostra **lista**.
Em nenhum dos dois casos use `.limit(1000)` fixo.

## 9. Complemento — varredura independente de 2026-12-13

A varredura desta etapa foi refeita por outra sessão em 13/12, com método diferente (remove comentários
antes de percorrer a cadeia de métodos, por isso `// paginacao-safe:` não quebra a contagem). Resultado:
**619** leituras sem paginação em **322** arquivos, de 1.477 `.from()` totais — contra 589 aqui. A
diferença é de método, não de código; os achados abaixo completam esta lista e não a contradizem.

- **`audit_logs` (30.840 linhas, a maior tabela do banco) tem ZERO leituras sem paginação.** É a tabela
  que mais cresce e está protegida em todo lugar. O risco real está em `activities` (2.229),
  `notifications` (5.641) e `sales` (957).
- **31 consultas já agregam no banco** (`head: true` + `count: 'exact'`) — não trazem linha nenhuma e não
  são risco, mesmo em tabela de 30 mil linhas. É o padrão correto a copiar.
- **Três filtros não cortam linha** e por isso continuam trazendo a tabela inteira apesar de "ter filtro":
  `src/hooks/usePipeline.ts:118` e `src/hooks/useMultiplePipelines.ts:94` (`.is('deleted_at', null)` +
  `select('*')`) e `src/pages/VendedorDashboard.tsx:93` (`.or(...)` + `select('*')`). O filtro só reduz
  quando é igualdade que casa com poucas linhas.
- **Duas consultas com `select('*')` e filtro condicional**, que passam do teto quando o filtro é omitido:
  `src/hooks/useReportData.ts:47` (período opcional) e `src/hooks/useCommissions.ts:71` (filtro por
  vendedor opcional). O caminho para as duas é `fetchAllRows` (`src/lib/supabase/fetchAllRows.ts:21`).
