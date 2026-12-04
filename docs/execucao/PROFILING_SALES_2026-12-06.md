# Profiling do UPDATE de sales (F3065)

Medição executada em produção (`usyxfpqlsspldubptrdl`) em 2026-12-06, dentro de um
bloco `DO` cuja exceção final provoca `ROLLBACK` — nenhuma linha foi alterada.

## Ambiente medido

| Métrica                                    | Valor  |
| ------------------------------------------ | ------ |
| Linhas em `public.sales`                   | 957    |
| Colunas                                    | 49     |
| Índices                                    | 26     |
| Políticas RLS                              | 13     |
| Triggers (não internos)                    | 40     |
| Updates acumulados (`pg_stat_user_tables`) | 74.091 |

## Resultado (`EXPLAIN (ANALYZE, BUFFERS) UPDATE sales SET updated_at = now() WHERE id = ...`)

```
Update on sales  (actual time=2.473..2.474 rows=1)
  Buffers: shared hit=305 dirtied=2
  ->  Index Scan using sales_pkey on sales  (actual time=0.030..0.032 rows=1)
Planning Time: 0.174 ms
Execution Time: 87.592 ms
```

A PK é usada (`sales_pkey`), então o custo é 100% de trigger — a hipótese dos
documentos anteriores está confirmada.

### Custo por trigger

| Trigger                              | ms         | Situação                                         |
| ------------------------------------ | ---------- | ------------------------------------------------ |
| `trg_refresh_ranking_on_sale_change` | **28,6**   | redundante — recriava o ranking a cada linha     |
| `update_territories_on_sale`         | **15,7**   | redundante — mesma rotina de `tr_sync_territory` |
| `tr_sync_territory`                  | **11,8**   | mantido                                          |
| `audit_business_changes`             | 10,2       | mantido (auditoria)                              |
| `refresh_monthly_summary_on_sale`    | 7,8        | mantido                                          |
| `tr_sync_bets_sales`                 | 4,1        | mantido                                          |
| `tr_sync_battle_score_sales`         | 1,8        | mantido                                          |
| `tr_handle_sale_commissions`         | 1,1        | mantido                                          |
| `tr_performance_update_sales`        | 0,8        | mantido                                          |
| `update_bets_on_sale`                | 0,6        | mantido                                          |
| `tr_update_client_total_value`       | 0,5        | ver nota abaixo                                  |
| `tr_update_client_ltv`               | 0,5        | ver nota abaixo                                  |
| demais                               | < 0,4 cada | mantidos                                         |

## Correções aplicadas

`supabase/migrations/20261208180000_profiling_sales_triggers_redundantes.sql`

1. `update_territories_on_sale` removido — `private.trigger_update_territories()` e
   `sync_territory_ownership()` chamavam a mesma `private.update_territory_conquests()`.
2. `trg_refresh_ranking_on_sale_change` removido e substituído por
   `trg_refresh_ranking_apos_venda`, que também roda `FOR EACH STATEMENT` mas é
   **idempotente por statement** (`pg_trigger_depth() > 1` evita refresh em cascata
   quando o próprio `refresh_competitive_ranking()` escreve em tabelas que voltam
   para `sales`).

Impacto esperado: ~44 ms de 87,6 ms medidos (≈ 50%) saem do caminho de escrita.

## Não alterado (decisão explícita)

- `tr_update_client_ltv` / `tr_update_client_total_value` / `tr_update_client_value`:
  os três recalculam o valor total do cliente. Consolidar mexe em regra de negócio
  (LTV, total e valor "oficial" do cliente) e precisa de validação com dados reais —
  registrado como próximo passo, não mexido aqui.
- RLS de `sales` (13 políticas) não pesa nesta medição, que roda como `postgres`
  (bypass). Medir via usuário autenticado exigiria sessão de usuário real em produção.
