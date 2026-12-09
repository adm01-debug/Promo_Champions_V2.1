# Reporting & BI — estado em 2026-10-18

Módulo de Reporting & BI da Promo Champions. As 7 melhorias entregues
existem no código; a revisão de 2026-10-18 corrigiu as rotas e o
agendamento citados abaixo (versões anteriores apontavam paths e um
cron que divergiam da implementação).

## Melhorias entregues

| #   | Melhoria                                                                                                | Status                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Migrations base (`custom_reports`, `cohort_analyses`, `scheduled_reports`, `report_embed_tokens`) + RLS | ✅                                                                                                                              |
| 2   | Custom Report Builder (entity, columns, filters, group_by, viz_type)                                    | ✅                                                                                                                              |
| 3   | Cross-Object Reports (joins sales↔accounts↔salespeople↔clients)                                         | ✅                                                                                                                              |
| 4   | Cohort Heatmap visual em `/relatorios/cohort`                                                           | ✅ (a RPC `compute_cohort_retention` existe no banco, mas a página calcula o cohort client-side — RPC sem chamador, 2026-10-18) |
| 5   | Scheduled Reports robusto (cron, runs, snapshot, e-mail)                                                | ✅                                                                                                                              |
| 6   | Embedded Analytics (token público + iframe + rate limit)                                                | ✅                                                                                                                              |
| 7   | Custom Report Widget no Dashboard Builder                                                               | ✅                                                                                                                              |

## Arquitetura

### Tabelas

- `custom_reports` — definições de relatórios (entity, config JSON, owner, shared)
- `cohort_analyses` — agrupamento de coortes mensais
- `scheduled_reports` + `scheduled_report_runs` — agendamentos e histórico
- `report_embed_tokens` — tokens públicos com expiração e origens permitidas

### Edge Functions

- `report-builder-execute` — execução autenticada (allowlist de entidades, validação de operadores)
- `scheduled-reports-runner` — executa schedules pendentes (cron **horário**, `'10 * * * *'`, via `trigger_internal_edge_job` — 2026-10-18)
- `scheduled-report-trigger` — dispara um schedule manualmente
- `report-embed-public` (verify_jwt = false) — execução pública com rate limit (60/min)

### UI (rotas reais — verificadas em `src/routes/AppRoutes.tsx`, 2026-10-18)

- `/relatorios-custom` — Custom Report Builder (`CustomReports.tsx`)
- `/relatorios/funil` — Funnel visual
- `/relatorios/cohort` — Cohort Heatmap
- `/relatorios-agendados` — Gestão de agendamentos (`ScheduledReports.tsx`)
- `/embed/report/:token` — Render público read-only
- Widget `custom_report` no dashboard customizável (`/dashboard-custom`)

## Snippets de uso

### Embutir um relatório

```html
<iframe
  src="https://app.example.com/embed/report/SEU_TOKEN"
  width="100%"
  height="600"
  frameborder="0"
></iframe>
```

### Adicionar widget de relatório no dashboard

1. Acesse `/dashboard-custom`
2. Clique em **Gerenciar Widgets** → **Relatório Customizado** → **Adicionar**
3. Selecione um relatório do builder e ajuste a altura
4. Salve o layout

## Segurança

- RLS estrita em todas as 4 tabelas (owner ou manager)
- Edge functions usam allowlist de entidades + validação regex de campos/operadores
- Tokens de embed têm CORS dinâmico, expiração opcional e revogação imediata
- Sanitização de campos sensíveis (e-mails/telefones) no endpoint público


## Agendamentos simples e links internos (report_schedules / report_executions / embedded_report_tokens)

Ficam em `/relatorios-custom`, abas "Agendamentos e histórico" e "Links".

- **Agendamentos** (`report_schedules`): frequência, dia, horário (Brasília), destinatários e formato (CSV/XLSX/PDF). `next_run_at` vem de `calcularProximaExecucao` (`src/components/reporting/reportSchedulePure.ts`). "Executar agora" roda o relatório com a permissão do usuário, baixa o arquivo e grava `report_executions` (INSERT liberado pela migration `20261216051504`). **Não há disparo automático nem e-mail para esta tabela**: o runner `scheduled-reports-runner` lê só `scheduled_reports`.
- **Links** (`embedded_report_tokens`): expiração, domínios permitidos (valem dentro de iframe) e contagem de visualizações. A rota `/relatorios-custom/link/:token` resolve o token por `get_embedded_report_by_token`, que só tem EXECUTE para `authenticated`/`service_role`; por decisão, **anon não recebe EXECUTE**, então o link exige login. Compartilhamento sem login continua pelo embed público (`/embed/report/:token`, edge `report-embed-public`).
