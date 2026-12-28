# Graph Report - lote-final  (2026-12-28)

## Corpus Check
- 5086 files · ~4,484,433 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 38 file(s) not represented in the graph (top: .csv 13, (none) 10, .toml 6)

## Summary
- 132 nodes · 147 edges · 16 communities (4 shown, 12 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9a6a6b3d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- contract-registry.ts
- ClientesDeTesteCard.tsx
- RegistrarMudancaDialog.test.tsx
- useMarcaDeTeste.ts
- ClientesDeTesteCard
- public.eventos_publicar

## God Nodes (most connected - your core abstractions)
1. `public.eventos_publicar()` - 10 edges
2. `public.eventos_republicar_sem_destino()` - 9 edges
3. `ClientesDeTesteCard()` - 7 edges
4. `contar()` - 6 edges
5. `avisoDePedidosSemEnvio()` - 5 edges
6. `Correcao()` - 4 edges
7. `useMarcaDeTeste()` - 4 edges
8. `avisosDoCliente()` - 3 edges
9. `ClienteDeTeste` - 2 edges
10. `CorrecaoDeMarca` - 2 edges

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

## Communities (16 total, 12 thin omitted)

### Community 0 - "contract-registry.ts"
Cohesion: 0.05
Nodes (25): CABECALHO_VERSAO_DE_CONTRATO, CamposCorrelacaoV2, ContratoCatalogSyncV1, ContratoCatalogSyncV2, ContratoDeEntrada, ContratoExternalDbBridgeV1, ContratoHelpdeskSyncV1, ContratoPodeFecharV1 (+17 more)

### Community 2 - "RegistrarMudancaDialog.test.tsx"
Cohesion: 0.11
Nodes (5): invoke, Props, quote, rpc, toast

### Community 3 - "useMarcaDeTeste.ts"
Cohesion: 0.14
Nodes (4): ClienteDeTeste, CorrecaoDeMarca, EfeitoDaCorrecao, Funcoes

### Community 4 - "ClientesDeTesteCard"
Cohesion: 0.39
Nodes (8): avisosDoCliente(), ClientesDeTesteCard(), contem(), Correcao(), Falha(), avisoDePedidosSemEnvio(), contar(), useMarcaDeTeste()

## Knowledge Gaps
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `contar()` connect `ClientesDeTesteCard` to `ClientesDeTesteCard.tsx`, `useMarcaDeTeste.ts`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Should `contract-registry.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._
- **Should `ClientesDeTesteCard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._
- **Should `RegistrarMudancaDialog.test.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10952380952380952 - nodes in this community are weakly interconnected._
- **Should `useMarcaDeTeste.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._