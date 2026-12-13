# Consultas sem paginação — auditoria e classificação (etapa 163)

> **Etapa 163 · onda 6 · achado A-24.** Levantamento, não correção. Produzido contra
> `origin/main` de 2026-12-13 (`cec7616f9`).

## Regra desta auditoria

O PostgREST corta respostas de **lista** em ~1000 linhas e não avisa. Uma consulta aqui entra
como **sem paginação** quando, no encadeamento do PostgREST:

- chama `.select(` (é leitura) e
- **não** chama `.limit()`, `.range()`, `.single()` nem `.maybeSingle()`.

Escrita (`.update/.insert/.upsert/.delete`) e arquivos `*.test.*`/`*.spec.*` ficam fora.
Datas, valores e argumentos não importam: só o nome dos métodos na cadeia, com comentários
removidos para não quebrar a cadeia.

## Reconciliação com a auditoria original

O plano cita **101 consultas** a partir de `scratchpad/qa/sem-paginacao.txt`, que **não existe
neste repositório** (era arquivo de trabalho da auditoria). Reproduzida a varredura com a
regra acima, o universo real é **619 leituras** em **322 arquivos**: a diferença não é erro —
a varredura original cobria um recorte menor (ganchos) e não separava os casos já protegidos.
Os 101 não são, portanto, reproduzíveis byte a byte; o que segue classifica o universo
inteiro, que é o que o objetivo da etapa pede.

## Volumes

Medidos no SNAPSHOT 2026-11-12, citados no plano. **Não remedidos nesta etapa** — esta sessão
não tem acesso SQL ao projeto de produção (`db.<ref>.supabase.co` é IPv6-only e os poolers
recusam a credencial disponível), então os números abaixo são os do plano, não uma medição
nova.

| Tabela | Linhas | Distância do corte de 1000 |
| --- | --- | --- |
| `audit_logs` | 30.840 | 31× acima |
| `notifications` | 5.641 | 5,6× acima |
| `activities` | 2.229 | 2,2× acima |
| `sales` | 957 | 4% abaixo |
| `commissions` | 944 | 6% abaixo |
| `lead_scores` | 900 | 10% abaixo |
| `quotes` | 474 | metade |
| `orders` | 336 | terço |
| `clients` | 101 | folgado |

**Dado relevante:** `audit_logs`, a tabela que mais cresce, tem **zero** leituras sem
paginação — está protegida. O risco está concentrado em `sales` (957) e `activities` (2.229),
que já truncam hoje em qualquer consulta de tabela inteira.

## Classificação

| Classe | Critério | Ocorrências | Ação |
| --- | --- | --- | --- |
| **R1** | tabela ≥900 linhas e **nenhum** filtro | **9** | corrigir |
| **R2** | tabela ≥900 e **um** filtro | **41** | 3 corrigir, resto backlog |
| **R3** | tabela ≥900 e 2+ filtros | **96** | backlog (filtro estreita) |
| **R4** | tabela 101–474 linhas | **26** | backlog |
| **R5** | tabela sem volume conhecido | **397** (216 tabelas) | backlog + medir |
| **R6** | já tem guarda no código (`paginacao-safe` / `chunked-in-safe`) | **19** | nada |
| **R7** | agrega no banco (`head: true` + `count: 'exact'`) — não traz linha | **31** | nada |

Soma: 9 + 41 + 96 + 26 + 397 + 19 + 31 = **619**.

`R7` é o padrão correto já usado no repositório (`useUnreadNotificationsCount.ts:74`,
`useCadenceChannelStats.ts:46`): a contagem vem do banco e nenhuma linha atravessa a rede.

## R1 — as 9 consultas que trazem a tabela inteira

Todas verificadas por leitura do arquivo.

| # | Arquivo:linha | Tabela | Colunas | Veredito |
| --- | --- | --- | --- | --- |
| 1 | `src/hooks/dashboard/useFunnelStatusCounts.ts:24` | `sales` (957) | `status` | **agrega** — conta por status no navegador. Passa de 1000 e o funil mostra menos negócios do que existem. → RPC `count(*) group by status` |
| 2 | `src/hooks/sdr/useProspectingFunnel.ts:8` | `sales` | `status` | **agrega** — mesmo defeito do #1, em outro funil → RPC |
| 3 | `src/hooks/scoring/useLeadScoringMetrics.ts:19` | `lead_scores` (900) | `score` | **agrega** — distribuição por faixa de score → RPC (histograma) |
| 4 | `src/hooks/crm/useClientPredictions.ts:22` | `sales` | `client_id, created_at` | **agrega** — datas de compra por cliente para previsão de recompra → RPC |
| 5 | `src/hooks/useWeightedForecast.ts:66` | `lead_scores` | `sale_id, score` | **agrega** — mapa de score para a previsão ponderada → RPC |
| 6 | `src/hooks/useLeadScoring.ts:75` | `sales` | `id, client_name, amount, status, created_at` | **agrega** — mapa cliente→negócios enviado à edge de score → RPC |
| 7 | `src/pages/ClientHealthScore.tsx:79` | `sales` | `id, client_name, amount, status, created_at` | **agrega** — faturamento, recência e frequência por cliente → RPC |
| 8 | `src/hooks/useReportData.ts:47` | `sales` | `*` | **lista** — relatório com período **opcional**; sem período traz 957 linhas inteiras → paginar com `fetchAllRows` (`src/lib/supabase/fetchAllRows.ts:21`) |
| 9 | `src/hooks/useCommissions.ts:71` | `commissions` (944) | `*` + joins | **lista** — tabela de comissões; o filtro de status é condicional, então há estado que traz tudo → paginar |

**7 agregam, 2 listam.** Para as 7, paginar seria a solução pior: trazer 957–2229 linhas para
contar no navegador. A correção é RPC/view, como nas etapas 162/164/165/166.

## R2 — as 41 com um único filtro

Distribuição por tipo de filtro e veredito:

| Filtro | Qtd | Veredito |
| --- | --- | --- |
| `.in('id'/'sale_id'/'salesperson_id', conjunto)` | 21 | **backlog** — o conjunto vem de consulta limitada, então a resposta é pequena por construção (várias têm `// chunked-in-safe` explicando). Duas trazem `*` (`RecentProspects.tsx:58`, `useAlerts.ts:36`): reduzir colunas, não é truncamento |
| `.gte('created_at'/'updated_at', período)` | 10 | **backlog** — o corte depende do período escolhido pelo usuário; nenhuma tem teto próprio (`useSDRMetrics.ts:221`, `useRevenueHistory.ts:21`, `useCohortRetention.ts:29`, `useFunnelData.ts:43`, `PerformanceTrends.tsx:30`, `CohortAnalysis.tsx:50`, `useDealAnalyticsVelocity.ts:92`, `usePerformanceComparison.ts:49`, `useStockForecast.ts:29`, `useSDRMetrics.ts:290`) |
| `.eq('cliente/vendedor/id')` | 5 | **backlog** — amarrado a uma entidade |
| `.is('deleted_at', null)` / `.not('status', ...)` / `.or(...)` | 5 | **corrigir (3 reais)** — filtro que **não** corta linhas: `usePipeline.ts:118` e `useMultiplePipelines.ts:94` (`.is('deleted_at',null)` + `select('*')` = funil inteiro) e `VendedorDashboard.tsx:93` (`.or` de dono + `select('*')`). `TopProducts.tsx:14` e `useInactiveDeals.ts:129` entram no backlog: trazem poucas colunas e o `.not` reduz de fato |

## R3 — as 96 com 2+ filtros

`sales` 71 · `activities` 27 · `notifications` 2. Filtro composto (entidade **e** período, ou
conjunto **e** período) reduz a resposta de forma previsível; nenhuma tem evidência de
truncamento. **Backlog.** Exceção a observar quando `activities` passar de 1000 por período:
`src/hooks/bi/useBISDR.ts:106,113,120` e `src/services/biService.ts:69,238` — são agregados
sobre `activities` que já está em 2.229 linhas; o filtro de período pode não bastar num
trimestre. Cobertas pelas etapas 162/164/165 no que diz respeito a BI.

## R4, R5 — backlog

- **R4 (26)**: `clients` 24 · `orders` 2 · `quotes` 1. Todas abaixo do corte; crescem devagar.
- **R5 (397 em 216 tabelas)**: volume desconhecido — 216 tabelas é demais para tratar sem
  medir. Concentração: `salespeople` 51, `sales_goals` 11, `prospect_cadences` 10,
  `salespeople_public` 10, `deal_outcomes` 8, `achievements` 8, `deal_stage_history` 8,
  `cadence_tasks` 7. `salespeople` (51 leituras) é a única que merece medição primeiro: é
  cadastro, não cresce sem limite na operação atual.

## Conclusão

- **Exigem correção: 12** — R1 #1–#9 (9) + os três filtros que não cortam de R2
  (`usePipeline.ts:118`, `useMultiplePipelines.ts:94`, `VendedorDashboard.tsx:93`).
- **Backlog: 557** (R2 restante 38 + R3 96 + R4 26 + R5 397). Corrigir isso em massa seria
  churn, e o plano proíbe.
- **Já corretas: 50** (R6 19 + R7 31).
- As 7 agregações de R1 são exatamente o padrão que as etapas 164, 165 e 166 corrigem por
  indicador; a etapa 162 já corrigiu `useSalespersonActivityReport.ts:70,177`.
  A etapa 167 removeu uma consulta de 957 linhas cujo resultado era descartado
  (`useSalespersonCoaching`).

## Como reproduzir

```js
// para cada .from('<tabela>') em src/**/*.{ts,tsx} (fora de *.test.*/*.spec.*):
//   1. remova comentários (// e /* */) preservando as posições;
//   2. caminhe os métodos encadeados depois do .from(...), ignorando parênteses de argumento;
//   3. descarte se houver update|insert|upsert|delete, ou se não houver select;
//   4. entrada sem paginação = cadeia sem limit|range|single|maybeSingle.
```

A contagem de filtros usada nas classes R1–R3 soma as chamadas
`eq|is|in|gte|lte|lt|gt|ilike|neq|like|or|not`.