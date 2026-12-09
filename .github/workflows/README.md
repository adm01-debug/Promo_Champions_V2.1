# CI/CD — GitHub Actions

Todos os workflows rodam com `permissions: contents: read` mínimo; os que
fazem upload de artefato também têm `actions: write`.

## Workflows

### `pr-checks.yml` — Pipeline canônico por PR/push
Lint, TypeScript, secrets scan, testes + cobertura, Deno lint, E2E, build,
Lighthouse e orçamento dos bundles. Em `push:main` roda só os gates essenciais.

Gatilhos: `pull_request`, `push:main`, `workflow_dispatch`

### `cron-monitoring.yml` — Regressão do alarme de crons
Roda o test suite Deno da `cron-failure-alerter`. Diário às 06:00 UTC e em
PRs que tocam a função ou suas migrations.

Gatilhos: `pull_request` (paths), `push:main` (paths), `schedule` (06:00 UTC diário), `workflow_dispatch`

### `edge-functions-guards.yml` — Guard rails de Edge Functions
Um run com 3 jobs em paralelo (substitui os antigos `edge-functions-bundle`,
`edge-functions-input-validation` e `edge-functions-request-id`, que enfileiravam 3 runs
por push): `Bundle every edge function & report failing imports` (todas as edge functions
fazem bundle sem erro de importação), `Bloqueia edge function que grava sem validar payload`
e `withRequestId adoption lint + propagation fuzz` (X-Request-Id). Os nomes dos jobs
são os mesmos dos checks antigos.

Gatilhos: `pull_request` e `push:main` (paths: supabase/functions/**)

### `quote-to-sale-e2e.yml` — Guard rails cotação → venda
Vitest unitário + invariantes de produção + Playwright E2E no fluxo crítico.

Gatilhos: `pull_request` (paths específicos), `workflow_dispatch`

### `qa-exhaustive.yml` — Bateria exaustiva semanal
Vitest completo, Deno lint/fuzz, todos os lints de arquitetura.
Detecta regressões de padrão introduzidas por dependabot ou outros PRs.

Gatilhos: `schedule` (segunda 03:00 UTC), `workflow_dispatch`

### `graphify.yml` — Foundation do grafo de código
Valida o Graphify (node graph), roda os testes da ferramenta e faz um
smoke test de extração sobre `src/lib/revenueForecast`.

Gatilhos: `pull_request` (paths), `push:main` (paths), `workflow_dispatch`

### `codeql.yml` — Análise de segurança
CodeQL (JavaScript/TypeScript) — análise estática de vulnerabilidades.

Gatilhos: `push:main`, `schedule` (semanal), `workflow_dispatch`

### `contexto.yml` — Contexto para agentes de IA (10 min)
Três produtores (código, banco real, regras de negócio) + índice único, publicados na branch
gerada `contexto` (`docs/contexto/00-INDEX.md`). Só faz commit quando algo mudou.

Gatilhos: `push:main` (paths), `schedule` (a cada 10 min), `workflow_dispatch`

### `contexto-testes.yml` — Testes das automações de contexto
Suítes offline (Node + Python) dos geradores de contexto, inventário e types-sync.

Gatilhos: `pull_request` e `push:main` (paths), `workflow_dispatch`

### `inventario-estado-semanal.yml` — Inventário do estado real
Refaz `inventario/estado/` (banco, rotas, edges) e abre PR `automation/inventario-estado` com auto-merge.

Gatilhos: `schedule` (segunda 10:23 UTC), `workflow_dispatch`

### `types-sync.yml` — Auto-correção do types.ts
Regenera `src/integrations/supabase/types.ts` do banco oficial; com typecheck verde abre PR
`automation/types-sync` com auto-merge, senão abre issue `[types-sync]`.

Gatilhos: `push:main` (supabase/migrations), `schedule` (segunda 05:49 UTC), `workflow_dispatch`

---

## Rodar CI localmente

```sh
npm run ci   # lint + typecheck + secrets + tests + build + bundle budget
```
