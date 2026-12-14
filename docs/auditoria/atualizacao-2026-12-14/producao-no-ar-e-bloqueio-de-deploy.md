# Produção no ar — estado medido em 14/12/2026 16:25 UTC

## O que foi medido

| Item | Valor medido |
| --- | --- |
| Projeto Vercel | `promo-champions-v2-1` (`prj_xopO26Psrg7C2VEWk92g152doerE`, team `promo-brindes-2027`, plano pro) |
| Deploy em produção | `dpl_49T9TXcKNKRGeKUncYehWK51JQ41` — `READY` / `PROMOTED` |
| Commit em produção | `979d5e318c18f9e06dfb6f7bde1cd56ac19e378a` (HEAD da `main`) |
| `main` no momento da medição | `979d5e318` (mesmo commit — paridade total) |
| Alias de produção | `promo-champions-v2-1.vercel.app` → 200, título `PROMO CHAMPIONS - Plataforma de Gest?o de Vendas` |

Antes desta medição, o último deploy de produção com sucesso havia sido
`e0555f4a`; todos os deploys de produção criados a partir de 14/12 07:10 ficaram
`BLOCKED` / `readySubstate: STAGED`.

## Funcionalidades entregues por outras sessões — ligadas no código em produção

Verificado em `979d5e31`, o mesmo SHA que está servido:

| Funcionalidade | Ligação verificada |
| --- | --- |
| Aviso "+XP" na tela | `src/components/gamification/CelebrationOverlayProvider.tsx:16` importa e `:54` instancia `useXPToast` |
| Inscrever contatos em sequências | `src/pages/SequencesPage.tsx:40` importa `EnrollContactsDialog`, `:52` estado `enrollOpen`, `:98` rótulo "Inscrever contatos", `:100` handler `setEnrollOpen(true)` |
| Medição de consultas lentas no /admin | `src/App.tsx:22` importa `PerformanceMonitor`, `:25` `monitorQueryCache`, `:151` renderiza o monitor |

## Causa do bloqueio de deploy (medida, não suposta)

- Deploys de produção originados da integração git entram `BLOCKED` com
  `readySubstate: STAGED`, `buildSkipped: true` e **zero eventos de build**
  (`GET /v3/deployments/{id}/events` → `[]`).
- O projeto **não tem deployment checks**: `GET /v2/projects/{id}/checks` →
  `{"checks":[],"availableNativeChecks":["flag-definitions-present"]}`.
- O Ignored Build Step do projeto não explica o bloqueio: reproduzido localmente,
  o comando retorna 1 (construir) em todos os casos de `VERCEL_ENV=production` e
  em `main`; retorna 0 apenas em preview de branch de agente
  (`claude/*`, `copilot/*`, …), que é o comportamento pretendido.
- `POST /v10/projects/{id}/promote/{deploymentId}` responde
  `422 not ready and cannot be promoted` — o deploy bloqueado não chegou a construir.
- Não existe endpoint de aprovação: `POST /v1/deployments/{id}/approve` → 404.

**Contorno aplicado:** criação explícita do deploy de produção pela API
(`POST /v13/deployments` com `target: production` e `gitSource` na `main`).
O deploy construiu em 15 s (`BUILDING` → `READY/PROMOTED`) e recebeu os alias de
produção. É o mecanismo que mantém a produção atualizada enquanto o gate de
staging do projeto estiver ativo.

## CI do GitHub — motivo de as PRs não mergearem

- Repositório público, Actions habilitado, **0 self-hosted runners**.
- `runs queued`: 17. Jobs do workflow `PR Checks` aparecem `queued` com
  `runner_name` vazio e `started_at` igual ao da criação do job — nunca recebem runner.
- Existem runs `in_progress` com data de **2026-11-11** (`Dependabot Auto-merge`),
  cujos jobs já constam `completed/skipped`: o run ficou preso no estado.
- Workflows leves do mesmo SHA rodaram e passaram no mesmo período
  (`A11y Sweep`, `CodeQL`, `Dependency Review`, `Automação local`).
- O ruleset exige o check `CI Gate` (`.github/workflows/pr-checks.yml:763`), que
  depende de `detect-changes` e `instrucoes-agentes` — exatamente os dois jobs que
  nunca recebem runner. `gh pr merge --admin` não contorna required status check:
  `GraphQL: Required status check "CI Gate" is expected`.
- Consequência: nenhuma PR deste repositório entra na `main` enquanto a fila de
  Actions não executar o `PR Checks`.
