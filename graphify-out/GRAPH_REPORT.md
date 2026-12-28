# Graph Report - lote-final  (2026-12-28)

## Corpus Check
- 5086 files · ~4,485,560 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 38 file(s) not represented in the graph (top: .csv 13, (none) 10, .toml 6)

## Summary
- 327 nodes · 468 edges · 24 communities (9 shown, 15 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b36f0d3f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- contract-registry.ts
- ClientesDeTesteCard.tsx
- RegistrarMudancaDialog.test.tsx
- 20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql
- public.admin_marca_de_teste_definir
- public.eventos_publicar
- public.salespeople
- private.sales_visiveis
- private.follow_up_rotina_diaria
- private.update_territory_conquests
- private.quotes_visiveis
- public.finalize_race_season
- private.notify_rank_overtake

## God Nodes (most connected - your core abstractions)
1. `public.admin_marca_de_teste_definir()` - 20 edges
2. `private.sales_reais` - 18 edges
3. `private.sales_visiveis` - 12 edges
4. `private.follow_up_rotina_diaria()` - 12 edges
5. `public.route_unassigned_client_portfolio()` - 12 edges
6. `public.auto_assign_lead()` - 11 edges
7. `private.quotes_visiveis` - 10 edges
8. `public.get_purchase_intelligence_summary()` - 10 edges
9. `public.compute_pipeline_inspection()` - 10 edges
10. `private.update_territory_conquests()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `avisosDoCliente()` --calls--> `contar()`  [EXTRACTED]
  src/components/settings/ClientesDeTesteCard.tsx → src/hooks/admin/useMarcaDeTeste.ts
- `ClientesDeTesteCard()` --calls--> `contar()`  [EXTRACTED]
  src/components/settings/ClientesDeTesteCard.tsx → src/hooks/admin/useMarcaDeTeste.ts
- `ClientesDeTesteCard()` --calls--> `useMarcaDeTeste()`  [EXTRACTED]
  src/components/settings/ClientesDeTesteCard.tsx → src/hooks/admin/useMarcaDeTeste.ts
- `Correcao()` --calls--> `avisoDePedidosSemEnvio()`  [EXTRACTED]
  src/components/settings/ClientesDeTesteCard.tsx → src/hooks/admin/useMarcaDeTeste.ts
- `Correcao()` --calls--> `contar()`  [EXTRACTED]
  src/components/settings/ClientesDeTesteCard.tsx → src/hooks/admin/useMarcaDeTeste.ts

## Import Cycles
- None detected.

## Communities (24 total, 15 thin omitted)

### Community 0 - "contract-registry.ts"
Cohesion: 0.05
Nodes (25): CABECALHO_VERSAO_DE_CONTRATO, CamposCorrelacaoV2, ContratoCatalogSyncV1, ContratoCatalogSyncV2, ContratoDeEntrada, ContratoExternalDbBridgeV1, ContratoHelpdeskSyncV1, ContratoPodeFecharV1 (+17 more)

### Community 1 - "ClientesDeTesteCard.tsx"
Cohesion: 0.05
Nodes (13): avisosDoCliente(), ClientesDeTesteCard(), contem(), Correcao(), Falha(), Pedido, avisoDePedidosSemEnvio(), ClienteDeTeste (+5 more)

### Community 2 - "RegistrarMudancaDialog.test.tsx"
Cohesion: 0.11
Nodes (5): invoke, Props, quote, rpc, toast

### Community 3 - "20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql"
Cohesion: 0.08
Nodes (21): private.conceder_badges_ranking_mensal(), private.handle_performance_update(), private.refresh_monthly_sales_summary(), private.sales_reais, private.territorios_antes_20270348, private.trg_badges_venda(), private.update_performance_bet_progress(), public.cadencia_e_de_teste() (+13 more)

### Community 4 - "public.admin_marca_de_teste_definir"
Cohesion: 0.08
Nodes (11): private.orders_visiveis, private.quotes_reais, idx_marca_de_teste_historico_cliente, private.handle_sale_commissions(), private.marca_de_teste_correcao, private.marca_de_teste_em_correcao(), private.marca_de_teste_historico, private.pedidos_sem_envio() (+3 more)

### Community 8 - "public.eventos_publicar"
Cohesion: 0.24
Nodes (3): public.admin_marca_de_teste_historico(), public.eventos_publicar(), public.eventos_republicar_sem_destino()

### Community 16 - "public.salespeople"
Cohesion: 0.08
Nodes (8): public.alteracao_pedido_listar(), public.auto_assign_lead(), public.get_client_purchase_heatmap(), public.pedido_envio_parcial_fila(), public.ranking_com_demonstracao(), public.route_unassigned_client_portfolio(), public.vendedor_e_de_teste(), pg_temp.recusa()

### Community 17 - "private.sales_visiveis"
Cohesion: 0.09
Nodes (10): private.compute_cohort_retention(), private.prospect_cadences_visiveis, private.sales_visiveis, public.compute_forecast_rollup(), public.compute_salesperson_retention_cohort(), public.get_ab_test_results(), public.get_cadence_metrics(), public.get_engagement_leaderboard() (+2 more)

### Community 20 - "private.quotes_visiveis"
Cohesion: 0.24
Nodes (7): private.quotes_visiveis, public.comercial_desconto_fila(), public.get_client_seasonality(), public.get_client_top_products(), public.get_industry_benchmark_stats(), public.get_industry_seasonality(), public.get_industry_top_products()

## Knowledge Gaps
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `public.admin_marca_de_teste_definir()` connect `public.admin_marca_de_teste_definir` to `public.eventos_publicar`, `public.salespeople`, `20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `contract-registry.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._
- **Why does `private.sales_reais` connect `20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql` to `public.salespeople`, `private.follow_up_rotina_diaria`, `private.update_territory_conquests`, `private.notify_rank_overtake`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `ClientesDeTesteCard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.053877551020408164 - nodes in this community are weakly interconnected._
- **Why does `pg_temp.recusa()` connect `public.salespeople` to `20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql`, `administrador_corrige_marca_de_teste_assertions.sql`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `RegistrarMudancaDialog.test.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10952380952380952 - nodes in this community are weakly interconnected._
- **Should `20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.07822410147991543 - nodes in this community are weakly interconnected._