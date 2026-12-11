# ADR-012: Reconciliação contra o banco "origem" declarada obsoleta

## Status

Aceito — Dezembro 2026

## Contexto

Uma auditoria anterior (26-30/08/2026) planejou uma série de etapas para reconciliar o banco deste repositório ("destino", Supabase `usyxfpqlsspldubptrdl`) contra um banco "origem" (projeto `rapjswienfhkobhlamxb`) de um sistema anterior: diff de colunas, constraints, índices, enums/extensões/publicações, rotinas, triggers/views/materialized views, policies de RLS, e um grafo de impacto a partir de `pg_depend`.

`AGENTS.md` §7 já resolve a questão de identidade de banco deste repositório: **"Nenhum outro Supabase (VPS AtomicaBR etc.) é deste repo."** O projeto `rapjswienfhkobhlamxb` nunca foi reclassificado como fonte de verdade — já era tratado como legado nas próprias auditorias de 26/08-02/09/2026 — e desde então o repositório adotou um processo de migrations proprio, autocontido, com ledger em `supabase_migrations.schema_migrations` (ver `AGENTS.md` §7 e `docs/agentes/banco-e-mcp.md`).

A reverificação de 05/12/2026 (`docs/auditoria/auditoria-consolidada-2026-12-05/itens.csv`) confirmou que nenhuma dessas etapas de reconciliação avançou desde 19/11/2026 — nenhum artefato novo, nenhum ADR, nenhum diff — e que cada uma já listava "ou declarar obsoleto" como desfecho aceitável.

## Decisão

As etapas de reconciliação origem×destino são declaradas **obsoletas**. Não serão executadas. O item correspondente do backlog de auditoria é marcado como resolvido por esta decisão, não por implementação.

Itens fechados por este ADR (`docs/auditoria/auditoria-consolidada-2026-12-05/itens.csv`):

| ID | O que pedia |
|---|---|
| F0177 | Listar as 31 relações exclusivas da origem |
| F0191 | Matriz de relações origem×destino |
| F0192 | Diff de colunas origem×destino |
| F0193 | Diff de constraints origem×destino |
| F0194 | Matriz de índices origem×destino |
| F0195 | Diff de enums/extensões/publicações origem×destino |
| F0197 | Reconciliação de ACL/cron/Vault/ledger com a origem |
| F0230 | Doc declarando etapas 21-30 obsoletas |
| F0231 | Declarar gate 5 obsoleto / matriz origem×destino×repo |
| F0319 | Diff de rotinas origem×destino |
| F0342 | Matriz origem×destino classificada / declarar etapas 21-30 obsoletas |
| F0343 | Diff de colunas origem×destino |
| F0344 | Diff de constraints origem×destino |
| F0345 | Matriz de equivalência de índices origem×destino |
| F0346 | Diff de rotinas origem×destino |
| F0347 | Comparar triggers/views/MVs origem×destino com grafo de impacto |
| F0348 | Diff de enums/extensões/publicações origem×destino |
| F0354 | Script de reconciliação de dados (PK/contagem/hash) origem×destino |
| F0363 | Script de reconciliação de dados por lote origem×destino |
| F0407 | Exportar `pg_policies` da origem e gerar diff normalizado |
| F0461 | Grafo de impacto de triggers/views/MVs a partir de `pg_depend` |

**F0407** merece nota: a depend�cia técnica que o bloqueava (etapa 11, conector read-only) já foi resolvida, mas o PR #965 já cobre o problema de fundo — diff de RLS — por um caminho melhor e já em andamento: `docs/estado/policies-snapshot.json` + `scripts/check-rls-policies-diff.mjs`, que comparam contra um **snapshot versionado do próprio destino**, não contra a origem. O item fecha por essa via, não por obsolescência pura.

## O que isto não fecha

Os itens abaixo do mesmo módulo ("Dados e banco") **não** são sobre a origem — são dívida de higiene do próprio banco de destino e seguem no backlog, para implementação direta ou decisão do dono conforme o caso: {— F0210/F0249 - colunas com null_frac=1, decisão por coluna; F0211/F0250 - owner e prazo por tabela vazia; F0212/F0251/F0457 - revisão das 77 tabelas em supabase_realtime; F0241 - classificação dos ~100 erros "outro" do replay de migrations; F0350/F0356 - processo de depreciação das views duplicadas.

## Consequências

### Positivas

- 21 itens do backlog de auditoria fecham sem trabalho que nunca teria valor de produto — a origem não é mais consultada por nada deste sistema.
- Esforço de agentes futuros deixa de ser gasto redescobrindo o mesmo "nenhum artefato novo" a cada reverificação.

### Negativas

- Nenhuma. O risco que essas etapas mitigariam (divergência silenciosa entre origem e destino) não existe mais: o destino é autocontido desde a adoção do processo de migrations próprio.

## Referências

- `AGENTS.md` §7
- `docs/auditoria/auditoria-consolidada-2026-12-05/itens.csv`
- PR #965 (`docs/estado/policies-snapshot.json`, `scripts/check-rls-policies-diff.mjs`)
