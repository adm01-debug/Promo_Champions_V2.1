# ADR-015 — A data de fechamento da venda é `sales.closed_at`

**Status:** aceito · **Data:** 2026-12-12 · **Etapa:** 063 (achado A-131)

## Contexto

A etapa 063 pedia uma coluna `won_at` porque havia três definições para "quando a
venda foi ganha": o banco, `useWeeklyRanking` (que usava `updated_at`) e
`useGoalsDashboard` (que usava `created_at`). O efeito era o descrito na spec: um
negócio criado em outubro e fechado em novembro contava para a meta de outubro e,
em algumas telas, para a semana de qualquer edição posterior.

Ao ler o banco, a coluna **já existia com outro nome**: `sales.closed_at`
(criada em `20260814072502`) e o trigger `trg_sales_stamp_closed_at`
(`20261013152000:68-93`), que carimba `now()` na transição para status de ganho,
limpa ao reabrir e preserva o primeiro fechamento entre aliases.

## Decisão

`closed_at` é a **única** definição de data de fechamento. Não criar `won_at`.

Criar `won_at` ao lado de `closed_at` reproduziria exatamente o problema que a
etapa quer eliminar: duas colunas com o mesmo significado, uma delas podendo
ficar nula ou divergir. Toda a lógica de carimbo, limpeza na reabertura e
backfill já está em `closed_at`.

Consumidores convertidos nesta etapa: meta (`useGoalsDashboard`,
`useMicroGoals`, `useGamifiedProfile`, `useRunRateProjection`), ranking
(`useWeeklyRanking`, `RankingCompetitivo`, `biService`), comissão/BI do closer
(`useBICloser`, `useCloserMetrics`, `CloserRevenue*`), análises
(`useLeadSourceAnalysis`, `useSalesInsights`, `usePipelineVelocity`), perda
(`useObjecoesCriticas`), corrida (`useRaceStreak`), heatmaps
(`ActivityHeatmap`, `useWinByHourMatrix`), alertas (`useAlerts`) e projeção
(`RevenueForecast`).

## O que **não** mudou (e por quê)

Filtro por `created_at` continua correto onde a pergunta é "quantos negócios
**nasceram** no período", não "quanto foi ganho":

- `useCloserMetrics` (datasets mistos de pipeline aberto + ganho),
- `biService` `currentSalesRes` e `last6MonthsSalesRes` (a taxa de conversão
  precisa do total de negócios criados, inclusive abertos),
- `useBICloser` `pipelineRes` e a query de conversão,
- `usePipelineVelocity` (o gargalo medido é criação → fechamento),
- `useLeadRouting` (ordenação da fila por criação),
- atividade/prospecção em `ActivityHeatmap` e `useAlerts`.

## Consequências

- **Histórico:** o backfill de `20261201103000` preencheu `closed_at` com
  `created_at`. Medido em produção em 12/12/2026 nas 550 vendas ganhas:
  **0 vendas** com mês de criação diferente do mês de fechamento, delta de
  receita por mês **R$ 0,00**. Ou seja, a troca não altera nenhum número
  histórico hoje — corrige o comportamento a partir de agora, quando um
  negócio demorar mais de um mês para fechar.
- `updated_at` continua existindo e sendo usado para "última edição"; deixou de
  ser Proxy de fechamento.

## Como reverter

`git revert` dos consumidores. Não há migration a desfazer.
