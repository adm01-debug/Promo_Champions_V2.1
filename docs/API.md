# API — Promo Champions V2.1

> Catálogo gerado automaticamente por `scripts/gen-api-catalog.mjs` a
> partir do código-fonte. Não edite à mão: para atualizar rode
> `node scripts/gen-api-catalog.mjs` (`npm run ci` reprova se estiver defasado).

## Status dos endpoints — leia antes de integrar

Este catálogo descreve o **código**. Um endpoint pode existir aqui e ainda
não atender, por falta de segredo ou de deploy. Os casos conhecidos:

| Endpoint                | Situação                                                                                                                                       | O que fazer                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `receive-quote-webhook` | **não usar — responde 500** (`Server misconfigured: missing QUOTE_SYNC_API_KEY`, `index.ts:9`). O caminho ativo é `receive-quote-sync` (HMAC). | Integre por `receive-quote-sync`. O destino deste endpoint está na etapa 048 (A-14/A-110) e não foi decidido. |
| `receive-quote-sync`    | ativo — assinatura HMAC, 401 quando inválida                                                                                                   | é a entrada de cotação do parceiro.                                                                           |

Nenhuma function é declarada "pública" por padrão aqui. A coluna **Auth
exigida** é heurística do código; "nenhuma detectada" **não** significa
endpoint aberto intencionalmente — a superfície real (quais funções rodam com
`verify_jwt = false`) está medida em `docs/qa/10-SUPERFICIE-PUBLICA-EDGE.md`, e a
divergência com `supabase/config.toml` é a etapa 160 (A-114), pendente de
decisão. Para chamar qualquer function, exija uma credencial explícita.

## Visão geral

- **Edge Functions** (Deno): `https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/<nome>`
- **PostgREST** (CRUD das tabelas com RLS): `https://usyxfpqlsspldubptrdl.supabase.co/rest/v1/` — a especificação OpenAPI é gerada pelo próprio Supabase.
- **Auth**: `Authorization: Bearer <JWT do usuário>` (Supabase Auth).

### Modelo de autenticação das functions

- `verify_jwt` (padrão do gateway): exige JWT válido antes do handler. As
  exceptions estão em `supabase/config.toml` (`verify_jwt = false`) — webhooks
  de provedores e jobs internos.
- `JWT do usuário (RLS)` — `getUserClient(req)` valida o token e opera sob RLS.
- `segredo interno` — `isAuthorizedCronRequest`/`isInternalServiceRequest`:
  Authorization service_role ou header `X-Cron-Secret` (jobs pg_cron).
- `assinatura do provedor` — verificação criptográfica no handler (Twilio,
  Meta/Evolution, Resend/Svix, SendGrid).
- `nenhuma detectada no handler` — nenhum padrão conhecido encontrado;
  confira a function antes de expor/chamar.

## Estado dos endpoints — o que integra e o que não

O catálogo abaixo é **gerado do código-fonte**, então ele lista o que existe no repositório — não o que
deve ser usado por quem integra. Esta seção é a parte revisada à mão e vale mais que a linha da tabela.

| Situação          | Endpoint                | O que fazer se você chegou aqui para integrar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Descontinuado** | `receive-quote-webhook` | **Não integre.** Sem `QUOTE_SYNC_API_KEY` em produção ele responde **500** `{"error":"Server misconfigured: missing QUOTE_SYNC_API_KEY"}` (fail-closed, `supabase/functions/receive-quote-webhook/index.ts:76-78`). O caminho suportado para entrada de cotação é `receive-quote-sync`. A função continua no repositório porque é quem exercita a RPC atômica `sync_quote_from_webhook` (coberta por `tests/migrations/canonical_hardening_contract_test.ts:387-400`); se ela voltar a ser o caminho do parceiro, falta configurar o segredo **e** acrescentar rate limit (etapa 048 do plano de QA). |
| Ativo             | `receive-quote-sync`    | `verify_jwt = false` (`supabase/config.toml:65-66`), autenticado por assinatura HMAC do provedor. É o endpoint documentado nas integrações de cotação.                                                                                                                                                                                                                                                                                                                                                                                                                                                |

### Superfície sem JWT

`supabase/config.toml` declara **105** funções com `verify_jwt = false` para **186** funções no repositório.
"Sem JWT no gateway" não significa "aberta": cada uma precisa de outro mecanismo no handler (segredo
compartilhado, assinatura do provedor, service_role).

Medição ao vivo em 13/12/2026 (etapa 160), por `GET` sem header — `OPTIONS` não serve, porque o
gateway responde o preflight **200 mesmo em função fechada**: **80** funções exigem JWT e **102** executam o
handler sem credencial de usuário. Dessas 102, **101** conferem uma credencial própria (`X-Cron-Secret`, HMAC,
`Twilio-Signature`, api-key ou Bearer próprio) e só `health` é pública por desenho. A lista completa, com a
classificação de cada uma, está em `docs/qa/10-SUPERFICIE-PUBLICA-EDGE.md`.

## Edge functions

Total: 186 functions.

### Alertas / Monitoramento (17)

| Function                     | Auth exigida                                                                                     | Método      | Payload (campos principais)        | Resposta                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------ | ----------- | ---------------------------------- | ----------------------------------------------------------- |
| `access-denied-alerts`       | segredo interno (cron/service_role) + JWT do usuário (RLS) · verify_jwt off                      | qualquer    | —                                  | JSON {error, message, spikesDetected, totalAttempts}        |
| `activity-goal-alerts`       | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer    | —                                  | JSON {error, success, checked, belowTarget, alerts}         |
| `campaign-health-alert`      | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | só POST     | —                                  | JSON                                                        |
| `cron-failure-alerter`       | segredo interno (cron/service_role) · verify_jwt off                                             | só POST     | query: since_minutes               | JSON {error, ok, failures, notified, admins}                |
| `detect-client-churn-alerts` | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | só POST     | —                                  | JSON {ok, evaluated, tasks_created}                         |
| `edge-retry-threshold-alert` | segredo interno (cron/service_role) · verify_jwt off                                             | só POST     | slice                              | JSON {error, ok, alerted, window_hours, request_id, reason} |
| `error-log-alerter`          | segredo interno (cron/service_role) · verify_jwt off                                             | só POST     | query: since_minutes               | JSON {error, ok, errors, groups, alerted_groups, notified}  |
| `get-client-ip`              | nenhuma detectada no handler · verify_jwt                                                        | qualquer    | —                                  | JSON                                                        |
| `health`                     | nenhuma detectada no handler · verify_jwt off                                                    | qualquer    | —                                  | JSON {version, timestamp}                                   |
| `log-web-vitals`             | nenhuma detectada no handler · verify_jwt off                                                    | só POST     | ts, samples, form-urlencoded/texto | JSON {error, inserted}                                      |
| `new-device-alert`           | segredo interno (cron/service_role) · verify_jwt                                                 | qualquer    | —                                  | JSON {error, message, is_new, alert_id}                     |
| `renewal-automation`         | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer    | —                                  | JSON {error, ok, risk_updated, renewals_inspected, tasks_…  |
| `sdr-consecutive-alerts`     | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer    | —                                  | JSON {error, success, message}                              |
| `secrets-health`             | JWT do usuário (RLS) + papel admin · verify_jwt                                                  | GET ou POST | —                                  | JSON                                                        |
| `send-alert-notifications`   | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | qualquer    | recipientEmail                     | JSON {message, emailsSent, alertsSent, error}               |
| `wal-health-alert`           | segredo interno (cron/service_role) · verify_jwt off                                             | qualquer    | slice                              | JSON {error, requestId, ok, degraded, reason}               |
| `webvitals-regression-alert` | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | só POST     | slice, trim, mode                  | JSON                                                        |

### Auth / Segurança (2)

| Function              | Auth exigida                                           | Método   | Payload (campos principais)                               | Resposta |
| --------------------- | ------------------------------------------------------ | -------- | --------------------------------------------------------- | -------- |
| `send-password-reset` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt | qualquer | —                                                         | JSON     |
| `webauthn`            | JWT do usuário · verify_jwt                            | qualquer | action, userId, credentialId, userEmail, rpId, credential | JSON     |

### CRM / Pipeline (29)

| Function                         | Auth exigida                                                                                     | Método   | Payload (campos principais)                                                                                  | Resposta                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `analyze-pipeline-coverage`      | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer | period_days, owner_id                                                                                        | JSON {error, snapshots_inserted, recommendations_inserted… |
| `analyze-stage-conversion`       | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | POST     | days, owner_id                                                                                               | JSON {error, ok, metrics, insights, owner_id}              |
| `analyze-win-loss`               | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer | mode, title, description                                                                                     | JSON {explanation, error, ok}                              |
| `calculate-committee-coverage`   | JWT do usuário (RLS) · verify_jwt                                                                | só POST  | —                                                                                                            | JSON {error, success}                                      |
| `calculate-deal-health`          | JWT do usuário · verify_jwt off                                                                  | qualquer | sale_id, batch                                                                                               | JSON {error, processed}                                    |
| `check-quote-expiration`         | segredo interno (cron/service_role) · verify_jwt                                                 | qualquer | —                                                                                                            | JSON {error, success, processed, request_id}               |
| `deal-probability`               | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | ent                                                                                                          | JSON {error}                                               |
| `deal-risk-digest`               | segredo interno (cron/service_role) · verify_jwt off                                             | só POST  | —                                                                                                            | JSON {error, ok}                                           |
| `detect-at-risk-deals`           | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | —                                                                                                            | JSON {error, context, activityCount}                       |
| `detect-stuck-deals`             | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer | —                                                                                                            | JSON                                                       |
| `detect-winloss-at-risk`         | JWT do usuário (RLS) · verify_jwt off                                                            | POST     | threshold, limit                                                                                             | JSON {deals, total, meta, patterns_used, deals_evaluated}  |
| `export-winloss-pdf`             | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer | —                                                                                                            | JSON {error, url, format, inline}                          |
| `extract-committee-from-call`    | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | owner_id                                                                                                     | JSON {error, extracted, created, updated, confidence}      |
| `extract-deal-stakeholders`      | JWT do usuário · verify_jwt                                                                      | qualquer | recording_id, sale_id, manual_text                                                                           | JSON {error, success}                                      |
| `mine-win-loss-patterns`         | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer | —                                                                                                            | JSON {ok, patterns, insights, analyzed}                    |
| `notify-quote-conversion`        | JWT do usuário (RLS) · verify_jwt off                                                            | só POST  | success, quote_id, sale_id, order_id, order_number, previous_status, new_status, reused_order, idempotent, … | JSON                                                       |
| `notify-v4-quote-status`         | segredo interno (cron/service_role) · verify_jwt off                                             | só POST  | —                                                                                                            | JSON {error, success}                                      |
| `pipeline-pulse-aggregator`      | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | só POST  | —                                                                                                            | JSON {error}                                               |
| `predict-deal-velocity`          | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer | batch, limit, sale_id                                                                                        | JSON {count, error}                                        |
| `receive-quote-sync`             | assinatura do provedor · verify_jwt off                                                          | só POST  | ts, quote_id, form-urlencoded/texto                                                                          | JSON                                                       |
| `receive-quote-webhook`          | API key · verify_jwt off                                                                         | só POST  | action, quote, pdf_base64, timestamp, contrato:quoteSync                                                     | JSON {error, message, accepted_statuses, success, quote_i… |
| `recompute-stage-baselines`      | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer | —                                                                                                            | JSON                                                       |
| `send-quote-to-client`           | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                           | só POST  | quote_id, channels, custom_message                                                                           | JSON {error, success, channels, pdf_url, pdf_attached}     |
| `winloss-webhook-dispatcher`     | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | qualquer | __request_id, event, __target_subscription_id, __replay_of                                                   | JSON                                                       |
| `winloss-webhook-drain`          | segredo interno (cron/service_role) · verify_jwt off                                             | só POST  | —                                                                                                            | JSON                                                       |
| `winloss-webhook-health-monitor` | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | qualquer | —                                                                                                            | JSON {error, checked, fired, suppressed, evaluations}      |
| `winloss-webhook-replay`         | JWT do usuário · verify_jwt                                                                      | qualquer | requestId, userId, userEmail, source, summary, durationMs, ids                                               | JSON                                                       |
| `winloss-webhook-replay-batch`   | Bearer manual · verify_jwt                                                                       | só POST  | dead_letter_ids, delivery_ids, chunk_size, stop_on_error                                                     | JSON                                                       |
| `winloss-webhook-timeline`       | JWT do usuário · verify_jwt                                                                      | GET      | query: limit, requestId, subscriptionId, since                                                               | JSON                                                       |

### Cadências / Workflows (11)

| Function                  | Auth exigida                                                                                     | Método   | Payload (campos principais)                                                                                   | Resposta                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `auto-enroll-cadence`     | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | POST     | sale_ids                                                                                                      | JSON {error, processed, enrolled, active_rules, lookup_fa… |
| `execute-workflow`        | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | workflow_id, trigger_payload, title, description, delay_hours, activity_type, notes, category, priority, type | JSON {error, skipped}                                      |
| `process-cadence-tasks`   | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | só POST  | —                                                                                                             | JSON {ok}                                                  |
| `process-scheduled-sends` | nenhuma detectada no handler · verify_jwt                                                        | só POST  | —                                                                                                             | JSON                                                       |
| `schedule-optimal-send`   | JWT do usuário (RLS) · verify_jwt                                                                | qualquer | sale_id, channel, payload, force_now                                                                          | JSON {error, id, scheduled_for}                            |
| `send-time-optimizer`     | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer | sale_ids, recompute_all                                                                                       | JSON {error}                                               |
| `sequence-ab-promote`     | JWT do usuário · verify_jwt                                                                      | qualquer | —                                                                                                             | JSON {error, ok}                                           |
| `sequence-enroll`         | JWT do usuário · verify_jwt                                                                      | qualquer | sequence_id, contacts                                                                                         | JSON {error, ok, enrolled, skipped_duplicates}             |
| `sequence-record-reply`   | JWT do usuário (RLS) · verify_jwt                                                                | qualquer | —                                                                                                             | JSON {error, ok}                                           |
| `sequence-runner`         | JWT do usuário (RLS) · verify_jwt off                                                            | só POST  | —                                                                                                             | JSON {ok, duration_ms, errors}                             |
| `workflow-executor`       | JWT do usuário (RLS) · verify_jwt                                                                | qualquer | sale_id                                                                                                       | JSON {execution_id}                                        |

### Coaching (8)

| Function                        | Auth exigida                                                          | Método   | Payload (campos principais) | Resposta                                                    |
| ------------------------------- | --------------------------------------------------------------------- | -------- | --------------------------- | ----------------------------------------------------------- |
| `aggregate-coaching-scorecard`  | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off            | qualquer | —                           | JSON {error, message, dimensoes_medidas, cobertura_do_peso} |
| `coaching-impact-summary`       | Bearer manual · verify_jwt                                            | só POST  | —                           | JSON {error, summary}                                       |
| `coaching-session-prep`         | Bearer manual · verify_jwt off                                        | qualquer | —                           | JSON {error}                                                |
| `detect-coaching-opportunities` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off            | qualquer | —                           | JSON {error, success, reps_analyzed, opportunities_detect…  |
| `extract-coaching-actions`      | JWT do usuário (RLS) · verify_jwt off                                 | qualquer | —                           | JSON {error}                                                |
| `generate-coaching-actions`     | segredo interno (cron/service_role) + JWT do usuário · verify_jwt off | só POST  | —                           | JSON {error, ok}                                            |
| `generate-loss-coaching`        | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                | qualquer | analysis_id, salesperson_id | JSON                                                        |
| `salesperson-coaching`          | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                | qualquer | —                           | JSON {error, salesperson, id, name, avatar_url}             |

### Customer Success (6)

| Function               | Auth exigida                                                                                     | Método   | Payload (campos principais)                                           | Resposta                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------ | -------- | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| `csat-ces-trigger`     | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | account_id, contact_email, survey_type, trigger_event, score, comment | JSON                                                       |
| `customer-success-360` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                           | qualquer | —                                                                     | JSON {error, accounts, tickets, renewals}                  |
| `customer-success-hub` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                           | qualquer | —                                                                     | JSON {error, accounts}                                     |
| `expansion-detector`   | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | qualquer | —                                                                     | JSON {error, ok, playbooks, accounts, opportunities_creat… |
| `qbr-generator`        | segredo interno (cron/service_role) + JWT do usuário (RLS) · verify_jwt                          | qualquer | period_start, period_end, period_label, salesperson_id                | JSON {error}                                               |
| `qbr-scheduler`        | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer | action                                                                | JSON {error, ok, schedules_updated, upcoming_qbrs, events… |

### Email (9)

| Function                   | Auth exigida                                                                                     | Método      | Payload (campos principais)                                                                            | Resposta                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `ai-email-composer`        | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer    | custom_instructions, mode, goal, tone, language, length, contact_context, recipient_id, recipient_type | JSON {error, subject, body, body_text, body_html} |
| `email-bulk-retry`         | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | só POST     | —                                                                                                      | JSON                                              |
| `email-bulk-send`          | JWT do usuário · verify_jwt off                                                                  | qualquer    | —                                                                                                      | JSON {error, needsEmailSetup}                     |
| `email-composer-bulk`      | JWT do usuário · verify_jwt off                                                                  | qualquer    | sale_ids, tone, language, prompt                                                                       | JSON {error, job_id}                              |
| `email-engagement-scorer`  | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | POST        | sale_ids, recompute_all                                                                                | JSON {error, ok}                                  |
| `email-unsubscribe`        | nenhuma detectada no handler · verify_jwt off                                                    | GET ou POST | query: e, t, r                                                                                         | HTML                                              |
| `inbound-email-webhook`    | assinatura do provedor · verify_jwt off                                                          | só POST     | ts, data, url, contrato:inboundEmail, form-urlencoded/texto                                            | JSON                                              |
| `send-churn-alert-email`   | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                           | só POST     | clientName, level, daysSince, salespersonName, test                                                    | JSON {ok, error}                                  |
| `send-transactional-email` | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | só POST     | length, purpose, html, text, to, subject, status, errorCode, requestId, providerMessageId              | JSON                                              |

### Gamificação (11)

| Function                        | Auth exigida                                                                                     | Método         | Payload (campos principais)                                                   | Resposta                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------ | -------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `account-engagement-aggregator` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer       | account_ids, recompute_all                                                    | JSON {error, ok}                                           |
| `broadcast-sale-notification`   | segredo interno (cron/service_role) + JWT do usuário (RLS) · verify_jwt off                      | qualquer       | sale_id                                                                       | JSON {error, success}                                      |
| `challenge-expiration-alerts`   | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer       | —                                                                             | JSON                                                       |
| `collect-race-powerup`          | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer       | powerup_id                                                                    | JSON {error, ok, powerup_type, badge_unlocked}             |
| `engagement-score-recompute`    | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | POST           | —                                                                             | JSON {error, ok}                                           |
| `notify-ranking-position`       | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer       | —                                                                             | JSON {error, sent}                                         |
| `process-race-event`            | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer       | sale_id                                                                       | JSON {error, ok, events_emitted}                           |
| `race-commentary`               | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer       | leaderboard, roleType, seasonName, recentEvents, secondsToEnd, context        | JSON {error, commentary, skipped, reason}                  |
| `ranking-api`                   | Bearer manual · verify_jwt off                                                                   | GET, POST, PUT | email, type, value, set_value, set_points, role                               | JSON {error, data, name, token_id}                         |
| `rotate-daily-challenges`       | JWT do usuário (RLS) + papel admin · verify_jwt                                                  | qualquer       | —                                                                             | JSON {error, message, challenges}                          |
| `start-race-season`             | JWT do usuário (RLS) + papel admin · verify_jwt off                                              | qualquer       | name, start_date, end_date, goal_amount, track_type, role_type, scoring_rules | JSON {error, ok, cars_created, powerups_spawned, rules_cr… |

### IA / Forecast (26)

| Function                         | Auth exigida                                                                           | Método   | Payload (campos principais)                                                                | Resposta                                                   |
| -------------------------------- | -------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `ai-agent-orchestrator`          | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                 | qualquer | agent_type, target_entity_type, target_entity_id, goal, auto_execute, run_id               | JSON {error, run_id}                                       |
| `ai-copilot`                     | papel admin/gestor + JWT do usuário · verify_jwt                                       | qualquer | context, salespersonId, action, contrato:aiCopilot                                         | JSON {error, contract_version, suggestion, disabled, fall… |
| `automation-suggestions`         | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                             | qualquer | —                                                                                          | JSON {error, roi_metrics, total_runs_30d, success_rate_pc… |
| `coaching-intelligence`          | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                             | qualquer | —                                                                                          | JSON {error}                                               |
| `compute-forecast-accuracy`      | JWT do usuário · verify_jwt                                                            | qualquer | —                                                                                          | JSON {error}                                               |
| `demand-forecast`                | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                             | qualquer | action, product_id                                                                         | JSON {error, success, generated_at, total_products, criti… |
| `forecast-narrative`             | JWT do usuário · verify_jwt off                                                        | só POST  | —                                                                                          | JSON {error, narrative}                                    |
| `generate-revenue-forecast`      | JWT do usuário (RLS) · verify_jwt                                                      | qualquer | period_type, period_start, owner_id                                                        | JSON {error}                                               |
| `next-best-action`               | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                             | qualquer | limit                                                                                      | JSON {error}                                               |
| `nlq-query`                      | JWT do usuário (RLS) · verify_jwt                                                      | só POST  | question, conversation                                                                     | JSON {error, answer, data, tool_calls, period, start}      |
| `personal-assistant-stream`      | JWT do usuário (RLS) · verify_jwt                                                      | qualquer | mode, salespersonId, message, conversationHistory, pipeThrough                             | SSE/stream {error}                                         |
| `predict-quota-attainment`       | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                 | qualquer | quota, p50, salespersonName, prob, risk, forecastId, period, salesperson_id                | JSON {error, predictions_count}                            |
| `predictive-intelligence`        | JWT do usuário (RLS) · verify_jwt off                                                  | qualquer | horizon_days, include_ai                                                                   | JSON                                                       |
| `predictive-scoring-explain`     | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                             | qualquer | sale_id, sale_ids                                                                          | JSON {error}                                               |
| `pricing-intelligence`           | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                 | qualquer | query: days, threshold                                                                     | JSON {error, threshold, kpis, total_revenue, deals_count,… |
| `purchase-intelligence-forecast` | JWT do usuário (RLS) · verify_jwt                                                      | qualquer | —                                                                                          | JSON {error, ai_prediction, ai_error}                      |
| `revenue-forecast-ai`            | JWT do usuário (RLS) · verify_jwt off                                                  | POST     | owner_id, horizon_days, include_ai                                                         | JSON {error, horizon_days, metrics, total_open_pipeline}   |
| `revenue-intelligence`           | JWT do usuário (RLS) · verify_jwt                                                      | qualquer | query: horizon, dimension                                                                  | JSON {error, horizon_days, forecast_rollup, coverage, rat… |
| `sales-assistant-chat`           | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                 | qualquer | message, salespersonId, conversationHistory, dealContext, aiAssistantName, salespersonName | SSE/stream {error}                                         |
| `semantic-coverage`              | JWT do usuário (RLS) · verify_jwt                                                      | qualquer | —                                                                                          | JSON {error, ok}                                           |
| `semantic-index-entity`          | segredo interno (cron/service_role) + JWT do usuário (RLS) · verify_jwt                | qualquer | —                                                                                          | JSON {error, skipped, reason, content_hash, ok, id}        |
| `semantic-reindex-batch`         | segredo interno (cron/service_role) + papel admin/gestor + JWT do usuário · verify_jwt | qualquer | entity_types, only_missing, batch_size, concurrency                                        | JSON {error, ok}                                           |
| `semantic-search`                | JWT do usuário (RLS) · verify_jwt                                                      | qualquer | —                                                                                          | JSON {error}                                               |
| `semantic-search-universal`      | JWT do usuário (RLS) · verify_jwt off                                                  | qualquer | —                                                                                          | JSON {error}                                               |
| `snapshot-forecast`              | segredo interno (cron/service_role) + JWT do usuário · verify_jwt                      | qualquer | period_start, period_end, source                                                           | JSON {error, inserted}                                     |
| `visual-search`                  | JWT do usuário (RLS) · verify_jwt off                                                  | qualquer | —                                                                                          | JSON {error, results, count, degraded}                     |

### Integrações (14)

| Function                      | Auth exigida                                                                                                              | Método   | Payload (campos principais)                                      | Resposta                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------- | ------------------------------------------------------------ |
| `bitrix24-oauth`              | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                          | qualquer | form-urlencoded/texto · query: code, action, state               | HTML {success, connected, needsReauth, domain, error, mes…   |
| `bitrix24-sync`               | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                          | qualquer | action, triggered_by                                             | JSON {success, error, hint, duration_ms, timestamp, message} |
| `credit-dispatch`             | segredo interno (cron/service_role) · verify_jwt off                                                                      | só POST  | —                                                                | JSON                                                         |
| `dispatch-webhook`            | assinatura do provedor + segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | só POST  | —                                                                | JSON {error, dispatched}                                     |
| `dispatch-webhook-retry`      | assinatura do provedor + segredo interno (cron/service_role) · verify_jwt off                                             | só POST  | —                                                                | JSON {error, processed}                                      |
| `external-db-bridge`          | papel admin/gestor + JWT do usuário · verify_jwt off                                                                      | qualquer | table, rpcName, columns, filters, data, limit, offset, countMode | JSON {error, data}                                           |
| `helpdesk-sync`               | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                          | qualquer | provider, account_id                                             | JSON {error, ok, fetched, sem_conta, emails_sem_conta}       |
| `receive-catalog-sync`        | assinatura do provedor · verify_jwt off                                                                                   | só POST  | ts, products, form-urlencoded/texto                              | JSON                                                         |
| `receive-design-sync`         | assinatura do provedor · verify_jwt off                                                                                   | só POST  | ts, form-urlencoded/texto                                        | JSON                                                         |
| `sales-dispatch`              | segredo interno (cron/service_role) · verify_jwt                                                                          | só POST  | —                                                                | JSON                                                         |
| `supply-dispatch`             | segredo interno (cron/service_role) · verify_jwt off                                                                      | só POST  | os_id                                                            | JSON                                                         |
| `test-integration-connection` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                                                    | qualquer | —                                                                | SSE/stream {error, ok}                                       |
| `webhook-outbox-drain`        | segredo interno (cron/service_role) · verify_jwt off                                                                      | só POST  | —                                                                | JSON                                                         |
| `whatsapp-inbound-webhook`    | assinatura do provedor · verify_jwt off                                                                                   | só POST  | ts, form-urlencoded/texto                                        | JSON                                                         |

### Leads / Roteamento (8)

| Function                 | Auth exigida                                                                                 | Método   | Payload (campos principais)                            | Resposta                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| `auto-reassign-inactive` | segredo interno (cron/service_role) · verify_jwt                                             | só POST  | —                                                      | JSON                                                       |
| `behavioral-analysis`    | JWT do usuário (RLS) · verify_jwt off                                                        | qualquer | —                                                      | JSON {error, skipped}                                      |
| `check-lead-sla`         | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt | qualquer | criticalHours, notifyEmail                             | JSON                                                       |
| `dialer-queue-builder`   | JWT do usuário (RLS) · verify_jwt off                                                        | qualquer | queue_id, max_items                                    | JSON {error, ok}                                           |
| `enrich-lead`            | JWT do usuário (RLS) · verify_jwt off                                                        | só POST  | —                                                      | JSON                                                       |
| `lead-scoring`           | JWT do usuário (RLS) + papel admin · verify_jwt                                              | qualquer | dealIds, contrato:leadScoring                          | JSON {error}                                               |
| `onboarding-launcher`    | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                   | qualquer | account_id, template_key, owner_salesperson_id, action | JSON {error, ok}                                           |
| `territory-optimization` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                       | qualquer | query: days                                            | JSON {kpis, total_territories, healthy_count, underserved… |

### Multichannel / Push (4)

| Function                      | Auth exigida                                                                                 | Método   | Payload (campos principais)                                                | Resposta                                |
| ----------------------------- | -------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------- | --------------------------------------- |
| `multichannel-status-webhook` | assinatura do provedor · verify_jwt off                                                      | só POST  | ts, entry, messageId, id, status, form-urlencoded/texto                    | JSON                                    |
| `push-subscribe`              | JWT do usuário (RLS) · verify_jwt                                                            | qualquer | subscription, user_id, action                                              | JSON                                    |
| `send-multichannel-message`   | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt | só POST  | trim, length, enrollmentId, stepId, ownerId, to, channel, body, templateId | JSON                                    |
| `send-push-notification`      | JWT do usuário · verify_jwt                                                                  | qualquer | supabaseServiceKey, title, body, icon, tag, data                           | JSON {error, success, sent, suppressed} |

### Ops / Outros (19)

| Function                       | Auth exigida                                                                                     | Método   | Payload (campos principais)  | Resposta                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | -------- | ---------------------------- | ---------------------------------------------------------- |
| `admin-conversion-trail`       | Bearer manual · verify_jwt                                                                       | só GET   | query: quote_id, sale_id     | JSON                                                       |
| `admin-invite-user`            | JWT do usuário (RLS) + papel admin · verify_jwt                                                  | só POST  | email, fullName, role        | JSON                                                       |
| `analyze-objection-handling`   | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | —                            | JSON {error, handling_score}                               |
| `analyze-question-quality`     | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | —                            | JSON {error, recording_id}                                 |
| `analyze-sentiment-timeline`   | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | —                            | JSON {error}                                               |
| `analyze-skill-gaps`           | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | qualquer | —                            | JSON {error, assessments, tracks, salespeople}             |
| `calibrate-win-probability`    | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | só POST  | lookback_days, min_sample    | JSON {ok, calibrations_written, deal_scores_written, clos… |
| `create-stagnant-tasks`        | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off                                       | POST     | —                            | JSON {error, message, tasksCreated}                        |
| `detect-competitor-mentions`   | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | —                            | JSON {error, mentions_count, competitors}                  |
| `detect-critical-moments`      | JWT do usuário (RLS) · verify_jwt off                                                            | qualquer | —                            | JSON {error, recording_id}                                 |
| `generate-urgent-client-tasks` | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt off | só POST  | query: force                 | JSON                                                       |
| `geocode-proxy`                | JWT do usuário (RLS) · verify_jwt                                                                | só POST  | cep, city, uf, query         | JSON                                                       |
| `mfa-sms-code`                 | JWT do usuário (RLS) · verify_jwt off                                                            | só POST  | —                            | JSON                                                       |
| `notify-critical-pattern`      | segredo interno (cron/service_role) · verify_jwt                                                 | qualquer | pattern_id, name, confidence | JSON {error, ok}                                           |
| `publish-client-to-singu`      | JWT do usuário (RLS) + papel admin · verify_jwt                                                  | só POST  | —                            | JSON                                                       |
| `receive-credit-decision`      | assinatura do provedor · verify_jwt off                                                          | só POST  | ts, form-urlencoded/texto    | JSON                                                       |
| `run-retry-tests`              | JWT do usuário (RLS) + papel admin · verify_jwt                                                  | qualquer | event                        | JSON {file, ran_at, total_duration_ms, total, error}       |
| `simulate-load`                | segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt     | qualquer | total, targetUrl             | JSON {error, total, passed, failed, avgLatencyMs, maxLate… |
| `stress-test-contracts`        | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                                           | qualquer | —                            | JSON {error}                                               |

### Reports / Export (7)

| Function                      | Auth exigida                                                          | Método   | Payload (campos principais)                                   | Resposta                                                   |
| ----------------------------- | --------------------------------------------------------------------- | -------- | ------------------------------------------------------------- | ---------------------------------------------------------- |
| `csp-report`                  | nenhuma detectada no handler · verify_jwt off                         | só POST  | —                                                             | JSON                                                       |
| `generate-executive-briefing` | JWT do usuário (RLS) + papel admin/gestor · verify_jwt off            | qualquer | headline, narrative, key_wins, key_risks, recommended_actions | JSON {error}                                               |
| `report-builder-execute`      | JWT do usuário · verify_jwt                                           | qualquer | report_id, override_config, page, page_size                   | JSON {error, ok, rows, total, is_cross, viz_type}          |
| `report-embed-public`         | token de embed · verify_jwt off                                       | qualquer | query: token                                                  | JSON {ok, name, viz_type, generated_at}                    |
| `revops-hub`                  | JWT do usuário (RLS) + papel admin/gestor · verify_jwt                | qualquer | query: horizon                                                | JSON {error, horizon_days, kpis, total_pipeline, weighted… |
| `scheduled-report-trigger`    | JWT do usuário (RLS) · verify_jwt                                     | qualquer | schedule_id                                                   | JSON {error, ok}                                           |
| `scheduled-reports-runner`    | segredo interno (cron/service_role) + papel admin/gestor · verify_jwt | qualquer | schedule_id                                                   | JSON {ok}                                                  |

### Voz / Dialer (15)

| Function                        | Auth exigida                                           | Método   | Payload (campos principais)                                                                   | Resposta                                                   |
| ------------------------------- | ------------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `analyze-call`                  | JWT do usuário (RLS) · verify_jwt off                  | qualquer | recording_id, transcript_text                                                                 | JSON {error, success}                                      |
| `analyze-conversation`          | JWT do usuário · verify_jwt off                        | qualquer | transcript, source, sale_id, client_id                                                        | JSON {error, success}                                      |
| `analyze-conversation-metrics`  | JWT do usuário (RLS) · verify_jwt off                  | qualquer | —                                                                                             | JSON {error, pace_score, engagement_score}                 |
| `check-v4-callback-alerts`      | segredo interno (cron/service_role) · verify_jwt off   | só POST  | —                                                                                             | JSON {error, success}                                      |
| `conversational-intelligence`   | papel admin/gestor + JWT do usuário · verify_jwt       | qualquer | query: days                                                                                   | JSON {horizon_days, kpis, total_calls, analyzed_calls, to… |
| `diarize-call-recording`        | JWT do usuário (RLS) · verify_jwt off                  | qualquer | —                                                                                             | JSON                                                       |
| `elevenlabs-stt`                | JWT do usuário (RLS) · verify_jwt                      | qualquer | audio                                                                                         | JSON {error, message, detected, text, language}            |
| `elevenlabs-tts`                | JWT do usuário (RLS) · verify_jwt                      | qualquer | text, voiceId                                                                                 | JSON {error, message, audioContent}                        |
| `elevenlabs-voice`              | JWT do usuário (RLS) · verify_jwt                      | qualquer | text, voiceId, action                                                                         | JSON {error, message}                                      |
| `process-call-recording-ingest` | segredo interno (cron/service_role) · verify_jwt off   | só POST  | —                                                                                             | JSON                                                       |
| `summarize-call-recording`      | JWT do usuário (RLS) · verify_jwt                      | qualquer | recording_id, summary, action_items, decisions, objections, next_steps, key_topics, sentiment | JSON                                                       |
| `transcribe-call-recording`     | JWT do usuário (RLS) + papel admin/gestor · verify_jwt | qualquer | —                                                                                             | JSON                                                       |
| `twilio-call-status`            | assinatura do provedor · verify_jwt off                | qualquer | ts, form-urlencoded/texto                                                                     | JSON {error}                                               |
| `twilio-call-twiml`             | assinatura do provedor · verify_jwt off                | GET      | ts, form-urlencoded/texto · query: owner_id                                                   | TwiML/XML {error}                                          |
| `twilio-click-to-call`          | JWT do usuário · verify_jwt                            | qualquer | to_number, sale_id, queue_item_id, from_number, toString                                      | JSON {error, message, ok}                                  |

## Rotas do frontend

Rotas declaradas em `src/routes/AppRoutes.tsx`. `autenticado` = dentro de
`<ProtectedRoute>`; `admin`/`admin ou gestor` = guarda de papel adicional.

| Rota                                     | Componente                           | Acesso          |
| ---------------------------------------- | ------------------------------------ | --------------- |
| `/auth`                                  | Auth                                 | pública         |
| `/reset-password`                        | ResetPassword                        | pública         |
| `/embed/report/:token`                   | EmbedReport                          | pública         |
| `/race-arena/tv`                         | —                                    | autenticado     |
| `/race-arena/spectator/:seasonId`        | RaceSpectator                        | pública         |
| `/*`                                     | —                                    | autenticado     |
| `/`                                      | —                                    | autenticado     |
| `/dashboard`                             | Index                                | autenticado     |
| `/dashboard/:section`                    | Index                                | autenticado     |
| `/dashboard/*`                           | NotFound                             | autenticado     |
| `/sdr`                                   | SDRDashboard                         | autenticado     |
| `/closer`                                | CloserDashboard                      | autenticado     |
| `/dashboard-custom`                      | DashboardCustom                      | autenticado     |
| `/vendedor/:id`                          | VendedorDashboard                    | autenticado     |
| `/docs`                                  | Docs                                 | autenticado     |
| `/vendas`                                | Vendas                               | autenticado     |
| `/clientes`                              | Clientes                             | autenticado     |
| `/produtos`                              | Produtos                             | autenticado     |
| `/pipeline`                              | Pipeline                             | autenticado     |
| `/kanban-clientes`                       | KanbanClientes                       | autenticado     |
| `/mapa-clientes`                         | MapaClientes                         | autenticado     |
| `/calendario`                            | Calendario                           | autenticado     |
| `/portfolio`                             | —                                    | admin ou gestor |
| `/atividades`                            | Atividades                           | autenticado     |
| `/cadencias`                             | Cadencias                            | autenticado     |
| `/cadencias-orcamentos`                  | QuoteCadencias                       | autenticado     |
| `/tarefas`                               | Tarefas                              | autenticado     |
| `/deals-esquecidos`                      | DealsEsquecidos                      | autenticado     |
| `/icp`                                   | —                                    | admin ou gestor |
| `/fonte-leads`                           | —                                    | admin ou gestor |
| `/playbooks`                             | —                                    | admin ou gestor |
| `/follow-up`                             | FollowUpInteligente                  | autenticado     |
| `/follow-up/audit`                       | —                                    | admin ou gestor |
| `/sequences`                             | Sequences                            | autenticado     |
| `/engagement/bulk-composer`              | BulkComposer                         | autenticado     |
| `/engagement/send-time`                  | SendTimeOptimization                 | autenticado     |
| `/engagement/email-scoring`              | EmailEngagementScoring               | autenticado     |
| `/engagement/abm`                        | AccountBasedEngagement               | autenticado     |
| `/engagement/abm/:accountId`             | AccountDetail                        | autenticado     |
| `/engagement/dialer`                     | PowerDialer                          | autenticado     |
| `/lead-scoring`                          | LeadScoring                          | autenticado     |
| `/multichannel`                          | Multichannel                         | autenticado     |
| `/email-tracking`                        | EmailTracking                        | autenticado     |
| `/automacoes`                            | Automacoes                           | autenticado     |
| `/conversational-intelligence`           | ConversationalIntelligence           | autenticado     |
| `/conversational-intelligence/gravacoes` | ConversationalIntelligenceRecordings | autenticado     |
| `/conversational-intelligence/insights`  | ConversationalIntelligenceHub        | autenticado     |
| `/momentos-criticos`                     | MomentosCriticos                     | autenticado     |
| `/revenue-intelligence`                  | —                                    | admin ou gestor |
| `/revenue-forecast`                      | —                                    | admin ou gestor |
| `/revenue-forecast-v2`                   | —                                    | admin ou gestor |
| `/abm`                                   | AccountBasedSelling                  | autenticado     |
| `/workflow-builder`                      | —                                    | admin ou gestor |
| `/automacao-inteligente`                 | —                                    | admin ou gestor |
| `/coaching-inteligente`                  | —                                    | admin ou gestor |
| `/orcamentos`                            | Orcamentos                           | autenticado     |
| `/assinatura-digital`                    | —                                    | admin ou gestor |
| `/fornecedores`                          | —                                    | admin ou gestor |
| `/comparador-precos`                     | —                                    | admin ou gestor |
| `/comissoes`                             | Comissoes                            | autenticado     |
| `/agenda`                                | Agenda                               | autenticado     |
| `/admin/comissoes`                       | —                                    | admin ou gestor |
| `/admin/regras-comissao`                 | —                                    | admin ou gestor |
| `/admin/premiacoes`                      | —                                    | admin ou gestor |
| `/admin/premiacoes/auditoria`            | —                                    | admin ou gestor |
| `/admin/fila-tarefas-automaticas`        | —                                    | admin ou gestor |
| `/admin/regras-inatividade`              | —                                    | admin ou gestor |
| `/admin/alertas-churn`                   | —                                    | admin ou gestor |
| `/admin/alertas-churn/historico`         | —                                    | admin ou gestor |
| `/admin/supressao-emails`                | —                                    | admin ou gestor |
| `/admin/solicitacoes-titular`            | —                                    | admin ou gestor |
| `/minhas-premiacoes`                     | MinhasPremiacoes                     | autenticado     |
| `/aprovacoes`                            | ApprovalWorkflows                    | autenticado     |
| `/webhooks`                              | —                                    | admin ou gestor |
| `/audit-logs`                            | —                                    | admin           |
| `/sla-tracking`                          | —                                    | admin ou gestor |
| `/lead-routing`                          | —                                    | admin ou gestor |
| `/workflows`                             | —                                    | admin ou gestor |
| `/analytics`                             | —                                    | admin ou gestor |
| `/analytics/abc`                         | —                                    | admin ou gestor |
| `/analytics/closing-time`                | —                                    | admin ou gestor |
| `/analytics/deal-velocity`               | —                                    | admin ou gestor |
| `/analytics/evolution`                   | —                                    | admin ou gestor |
| `/analytics/objections`                  | —                                    | admin ou gestor |
| `/analytics/win-loss`                    | —                                    | admin ou gestor |
| `/relatorios`                            | —                                    | admin ou gestor |
| `/bi-vendedor`                           | BIVendedor                           | autenticado     |
| `/bi-sdr`                                | BISDR                                | autenticado     |
| `/bi-closer`                             | BICloser                             | autenticado     |
| `/bi-gestor`                             | —                                    | admin ou gestor |
| `/relatorio-atividades`                  | —                                    | admin ou gestor |
| `/relatorios-email`                      | RelatoriosEmail                      | autenticado     |
| `/analytics/emails`                      | —                                    | admin ou gestor |
| `/relatorios-executivos`                 | —                                    | admin ou gestor |
| `/relatorios-agendados`                  | —                                    | admin ou gestor |
| `/relatorios-custom`                     | CustomReports                        | autenticado     |
| `/relatorios-custom/link/:token`         | EmbeddedReportByTokenPage            | autenticado     |
| `/relatorios-custom/:id`                 | CustomReports                        | autenticado     |
| `/roi`                                   | —                                    | admin ou gestor |
| `/forecast`                              | —                                    | admin ou gestor |
| `/previsao-demanda`                      | —                                    | admin ou gestor |
| `/inteligencia-preditiva`                | InteligenciaPreditiva                | autenticado     |
| `/inteligencia-compras`                  | PurchaseIntelligence                 | autenticado     |
| `/deal-intelligence`                     | DealIntelligence                     | autenticado     |
| `/win-loss-intelligence`                 | WinLossIntelligence                  | autenticado     |
| `/revops`                                | —                                    | admin ou gestor |
| `/inteligencia`                          | Intelligence                         | autenticado     |
| `/funil`                                 | FunnelAnalysis                       | autenticado     |
| `/ferramentas/bi`                        | —                                    | admin ou gestor |
| `/relatorios/vendas`                     | —                                    | autenticado     |
| `/top-produtos`                          | TopProductsRanking                   | autenticado     |
| `/evolucao-precos`                       | —                                    | admin ou gestor |
| `/metricas-categoria`                    | CategoryMetrics                      | autenticado     |
| `/benchmarking`                          | HistoricalBenchmark                  | autenticado     |
| `/health-score`                          | ClientHealthScore                    | autenticado     |
| `/customer-success`                      | —                                    | admin ou gestor |
| `/sales-enablement`                      | SalesEnablementHubPage               | autenticado     |
| `/pricing-intelligence`                  | —                                    | admin ou gestor |
| `/territory-optimization`                | —                                    | admin ou gestor |
| `/customer-success-360`                  | —                                    | admin ou gestor |
| `/competencias`                          | Competencias                         | autenticado     |
| `/ranking`                               | RankingCompetitivo                   | autenticado     |
| `/gamificacao/badges`                    | BadgesGalleryPage                    | autenticado     |
| `/perfil-gamer`                          | GamifiedProfilePage                  | autenticado     |
| `/arena`                                 | ArenaCompetitiva                     | autenticado     |
| `/relatorios/funil`                      | —                                    | admin ou gestor |
| `/relatorios/cohort`                     | —                                    | admin ou gestor |
| `/race-arena`                            | RaceTransitionWrapper                | autenticado     |
| `/race-arena/closer`                     | —                                    | admin ou gestor |
| `/race-arena/sdr`                        | —                                    | admin ou gestor |
| `/race-arena/garage`                     | RaceTransitionWrapper                | autenticado     |
| `/race-arena/career`                     | RaceTransitionWrapper                | autenticado     |
| `/admin/race-arena`                      | —                                    | admin           |
| `/desafios`                              | DesafiosSemanais                     | autenticado     |
| `/desafios-diarios`                      | HistoricoDesafiosDiarios             | autenticado     |
| `/victory-feed`                          | VictoryFeedPage                      | autenticado     |
| `/competitive-seasons`                   | —                                    | admin ou gestor |
| `/team-activity`                         | TeamActivityFeed                     | autenticado     |
| `/vendedores`                            | —                                    | admin ou gestor |
| `/metas`                                 | —                                    | admin ou gestor |
| `/metas-atividades`                      | MetasAtividades                      | autenticado     |
| `/times`                                 | —                                    | admin ou gestor |
| `/territorios`                           | Territorios                          | autenticado     |
| `/estoque`                               | —                                    | admin ou gestor |
| `/nps`                                   | NPSDashboard                         | autenticado     |
| `/deduplicacao`                          | —                                    | admin ou gestor |
| `/importar-exportar`                     | —                                    | admin ou gestor |
| `/onboarding-tracking`                   | OnboardingTracking                   | autenticado     |
| `/gatilhos-inatividade`                  | —                                    | admin ou gestor |
| `/bitrix24`                              | —                                    | autenticado     |
| `/bitrix24/*`                            | —                                    | autenticado     |
| `/assistente`                            | Assistente                           | autenticado     |
| `/meu-assistente`                        | MeuAssistente                        | autenticado     |
| `/perguntar`                             | AskAnything                          | autenticado     |
| `/busca-inteligente`                     | SmartSearch                          | autenticado     |
| `/busca`                                 | SemanticSearch                       | autenticado     |
| `/agentes`                               | AIAgents                             | autenticado     |
| `/notificacoes`                          | Notificacoes                         | autenticado     |
| `/configuracoes`                         | Configuracoes                        | autenticado     |
| `/admin`                                 | —                                    | admin           |
| `/admin/conexoes`                        | —                                    | admin           |
| `/admin/v4-callbacks`                    | —                                    | admin           |
| `/admin/analise-credito`                 | —                                    | admin           |
| `/admin/quote-sync-inbound`              | —                                    | admin           |
| `/admin/design-inbound`                  | —                                    | admin           |
| `/admin/quote-conversions`               | —                                    | admin           |
| `/admin/saude-operacional`               | —                                    | admin           |
| `/admin/regras-de-preco`                 | —                                    | admin ou gestor |
| `/admin/experimentos`                    | —                                    | admin ou gestor |
| `/admin/coaching-config`                 | —                                    | admin           |
| `/admin/apostas`                         | —                                    | admin           |
| `/admin/seguranca`                       | —                                    | admin           |
| `/admin/platform-slo`                    | —                                    | admin           |
| `/admin/web-vitals`                      | —                                    | admin           |
| `/admin/ranking-api`                     | —                                    | admin           |
| `/admin/telemetria`                      | —                                    | admin ou gestor |
| `/admin/saude-secrets`                   | —                                    | admin           |
| `/admin/comercial`                       | —                                    | admin ou gestor |
| `/usage-analytics`                       | —                                    | admin           |
| `/feature-flags`                         | —                                    | admin           |
| `/seguranca`                             | —                                    | admin           |
| `/admin/tarefas`                         | —                                    | admin           |
| `/admin/webhooks-dead-letters`           | —                                    | admin           |
| `/admin/webhooks-timeline`               | —                                    | admin           |
| `/admin/webhooks-alert-history`          | —                                    | admin           |
| `/admin/webhooks-alert-settings`         | —                                    | admin           |
| `/meus-pedidos`                          | —                                    | autenticado     |
| `/meus-pedidos/:id`                      | —                                    | autenticado     |
| `/vendas/:id`                            | —                                    | autenticado     |
| `/contas/:id`                            | LegacyAccountRedirect                | autenticado     |
| `/acompanhamento-pedidos`                | —                                    | autenticado     |
| `/acompanhamento-pedidos/:id`            | —                                    | autenticado     |
| `/acesso-negado`                         | AccessDenied                         | autenticado     |
| `*`                                      | NotFound                             | autenticado     |

## RPCs (Postgres functions)

Functions SQL criadas nas migrations. "Uso no front" = chamada `.rpc()`
encontrada em `src/`; EXECUTE grants conforme `GRANT EXECUTE` nas migrations.

| RPC                                       | Última definição                                                     | Grants                                | Uso no front  |
| ----------------------------------------- | -------------------------------------------------------------------- | ------------------------------------- | ------------- |
| `_revoga_anon_em_ddl`                     | 20261208451000_event_trigger_revoga_anon.sql                         | —                                     | —             |
| `actor_autenticado`                       | 20261210090000_comissao_usa_auth_uid_sem_funcao_auxiliar.sql         | —                                     | —             |
| `add_league_weekly_xp`                    | 20261214120000_resgate_funcoes_mortas_e_guarda_gamificacao.sql       | authenticated, service_role           | —             |
| `add_salesperson_xp`                      | 20261001214000_app_config_sla_xp.sql                                 | —                                     | —             |
| `admin_capture_rollback_snapshot`         | 20260712215611_39d586d5-863d-4617-903b-cbfcc9f544a7.sql              | service_role                          | —             |
| `admin_edge_cron_status`                  | 20261013122000_admin_edge_cron_status.sql                            | authenticated, service_role           | 1 arquivo(s)  |
| `admin_get_cron_job_stats`                | 20260712213630_85d48e51-71fa-4a2f-8161-ece309fe0345.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `admin_get_rollback_rate_series`          | 20260712215611_39d586d5-863d-4617-903b-cbfcc9f544a7.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `admin_reset_query_stats`                 | 20261219330000_maintenance_log_grava_falha.sql                       | authenticated                         | 1 arquivo(s)  |
| `admin_settle_performance_bets`           | 20261216051502_liquidacao_de_apostas_admin.sql                       | authenticated, service_role           | 1 arquivo(s)  |
| `admin_top_queries`                       | 20260712220239_7d875e88-07c9-45c0-a739-7cc51a5dce4a.sql              | authenticated                         | 2 arquivo(s)  |
| `aggregate_sales_stats`                   | 20260105000005_stored_procedures.sql                                 | —                                     | —             |
| `anonymize_data_subject`                  | 20261027140000_lgpd_gamificacao_r3.sql                               | authenticated, service_role           | 1 arquivo(s)  |
| `anonymize_jsonb_pii`                     | 20261208120000_jsonb_pii_varredura_automatica.sql                    | authenticated, service_role           | 1 arquivo(s)  |
| `aplicar_decisao_credito`                 | 20261128130000_analise_credito_primeira_venda.sql                    | service_role                          | —             |
| `append_agent_step`                       | 20261027130000_agent_runs_owner_check_e_grants.sql                   | service_role                          | —             |
| `approve_agent_run`                       | 20261027130000_agent_runs_owner_check_e_grants.sql                   | —                                     | 1 arquivo(s)  |
| `archive_old_activities`                  | 20261202120000_corrige_rpcs_deals_e_activities_archive.sql           | —                                     | 1 arquivo(s)  |
| `archive_old_data`                        | 20260104170153_stored_procedures.sql                                 | —                                     | —             |
| `assign_cadence_variant`                  | 20261215143417_g4_preco_estoque_experimentos_cadencia.sql            | authenticated, service_role           | —             |
| `assign_task_to_squad`                    | 20260418151200_f3721bce-9ab4-4188-aacd-524d2fbc3ffe.sql              | —                                     | 1 arquivo(s)  |
| `audit_activity_changes`                  | 20260509184206_ce500ccc-d327-4234-abad-200a7a136bac.sql              | —                                     | —             |
| `audit_log_row_change`                    | 20261001193100_audit_log_canonical.sql                               | —                                     | —             |
| `audit_scrub`                             | 20261001193100_audit_log_canonical.sql                               | —                                     | —             |
| `audit_trigger`                           | 20260104200100_audit_trail_complete.sql                              | —                                     | —             |
| `audit_trigger_func`                      | 20260814210000_fix_clients_update_triggers.sql                       | —                                     | —             |
| `audit_user_roles_change`                 | 20261001203000_audit_trigger_user_roles.sql                          | —                                     | —             |
| `auto_add_client_to_portfolio`            | 20260706160605_b3261767-3d5c-4a1e-9f5a-f5a5847ecc3d.sql              | service_role                          | —             |
| `auto_assign_lead`                        | 20261202090000_roteamento_de_lead_dispara_na_venda.sql               | authenticated, service_role           | —             |
| `auto_create_commission`                  | 20260512174142_73f7e0f7-d80e-4c9f-8493-97027a0d9672.sql              | —                                     | —             |
| `auto_create_sale_followup`               | 20260509162507_90a60455-df25-4ebc-844e-d47c5dc02cdf.sql              | —                                     | —             |
| `auto_enroll_in_cadence`                  | 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql              | —                                     | —             |
| `auto_enroll_quote_cadence`               | 20260420123930_76e7578c-8365-49dc-84a7-448a1307ab4f.sql              | —                                     | —             |
| `auto_link_sale_to_account`               | 20260417174827_5d14e75f-67d1-4c4d-b663-cac1ab830b39.sql              | —                                     | —             |
| `auto_pause_cadence_on_response`          | 20260416194617_15964d76-f47d-46e4-8278-553b2a12f680.sql              | —                                     | —             |
| `auto_pause_enrollment`                   | 20261013121000_wrappers_private_sequence_rpcs.sql                    | service_role                          | —             |
| `auto_promote_sequence_winners`           | 20261013121000_wrappers_private_sequence_rpcs.sql                    | authenticated, service_role           | —             |
| `auto_set_forecast_category`              | 20260416231940_a82b593c-b778-454c-b3ac-97ab40286cfd.sql              | —                                     | —             |
| `auto_victory_post`                       | 20260814190000_fix_broken_sales_triggers.sql                         | —                                     | —             |
| `award_achievement_if_not_exists`         | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `award_bonus_if_eligible`                 | 20261219610000_premiacao_percentual_valor_calculado_no_servidor.sql  | authenticated                         | 1 arquivo(s)  |
| `award_sale_xp`                           | 20261202004500_award_sale_xp_mantem_total_e_backfill.sql             | authenticated, service_role           | 1 arquivo(s)  |
| `award_salesperson_xp`                    | 20261019153000_lgpd_gamificacao_r2.sql                               | service_role                          | —             |
| `award_xp_on_quote_approved_via_cadence`  | 20260420164159_cf92ebaa-ec97-47bc-8050-148172459663.sql              | —                                     | —             |
| `award_xp_on_quote_cadence_task_complete` | 20260420164159_cf92ebaa-ec97-47bc-8050-148172459663.sql              | —                                     | —             |
| `backfill_orders_conversion_seq`          | 20260708134149_43dd5c32-2363-4663-8718-3469140ad8fd.sql              | service_role                          | —             |
| `bi_atividades_por_dia`                   | 20261219440000_bi_atividades_agregadas_no_banco.sql                  | authenticated                         | 1 arquivo(s)  |
| `bi_atividades_por_vendedor`              | 20261219440000_bi_atividades_agregadas_no_banco.sql                  | authenticated                         | 1 arquivo(s)  |
| `bi_benchmark_do_ramo`                    | 20261219430000_bi_setor_sem_baixar_carteira.sql                      | authenticated                         | 1 arquivo(s)  |
| `bi_compras_por_fornecedor`               | 20261219420000_bi_topo_clientes_e_compras_no_banco.sql               | authenticated                         | 1 arquivo(s)  |
| `bi_empresas_do_ramo`                     | 20261219430000_bi_setor_sem_baixar_carteira.sql                      | authenticated                         | 1 arquivo(s)  |
| `bi_sazonalidade_do_ramo`                 | 20261219430000_bi_setor_sem_baixar_carteira.sql                      | authenticated                         | 1 arquivo(s)  |
| `bi_top_clientes_do_periodo`              | 20261219420000_bi_topo_clientes_e_compras_no_banco.sql               | authenticated                         | 1 arquivo(s)  |
| `bi_top_produtos_do_ramo`                 | 20261219430000_bi_setor_sem_baixar_carteira.sql                      | authenticated                         | 1 arquivo(s)  |
| `bi_vendas_por_periodo`                   | 20261219410000_bi_vendas_por_periodo.sql                             | authenticated                         | 1 arquivo(s)  |
| `broadcast_sale_completed`                | 20261027210000_r3_db_kpis_fixes.sql                                  | —                                     | —             |
| `bulk_approve_assignments`                | 20260418151200_f3721bce-9ab4-4188-aacd-524d2fbc3ffe.sql              | —                                     | 1 arquivo(s)  |
| `bulk_recompute_engagement`               | 20260417105640_f90fe72d-ce4d-4999-9ab0-239b02795e32.sql              | —                                     | —             |
| `bulk_transition_sale_status`             | 20261211150000_bulk_transition_sale_status.sql                       | authenticated                         | 1 arquivo(s)  |
| `bulk_update_deal_stages`                 | 20261202120000_corrige_rpcs_deals_e_activities_archive.sql           | —                                     | 1 arquivo(s)  |
| `bump_row_version`                        | 20261001193200_optimistic_locking.sql                                | —                                     | —             |
| `calculate_account_score`                 | 20260416195950_1a2c27e7-aa6b-4149-8cfa-9fe6cf894af3.sql              | —                                     | 1 arquivo(s)  |
| `calculate_asset_efficiency`              | 20261201021500_fix_metricas_usam_deal_status.sql                     | —                                     | 2 arquivo(s)  |
| `calculate_daily_challenge_streak`        | 20251220142553_58df5395-4e0a-4a82-83ea-f398f8977013.sql              | —                                     | 1 arquivo(s)  |
| `calculate_deal_health`                   | 20261112190200_funcoes_activities_ignoram_soft_delete.sql            | —                                     | —             |
| `calculate_deal_health_score`             | 20260104181001_stored_procedures_additional.sql                      | —                                     | —             |
| `calculate_deal_probability`              | 20260105000005_stored_procedures.sql                                 | —                                     | —             |
| `calculate_deal_risk_score`               | 20261216030000_g3_pipeline_vendas_rpcs_e_politicas.sql               | authenticated, service_role           | 1 arquivo(s)  |
| `calculate_lead_distribution`             | 20260513192039_fd28a7be-6453-4c57-8641-e230e85db2f5.sql              | —                                     | —             |
| `calculate_performance_pace`              | 20260511192130_c4275dc5-b910-48d1-b4ac-77964f83aaee.sql              | —                                     | —             |
| `calculate_source_roi`                    | 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql              | —                                     | —             |
| `calculate_team_performance`              | 20260104181001_stored_procedures_additional.sql                      | —                                     | —             |
| `canonical_phone_key`                     | 20261019153000_lgpd_gamificacao_r2.sql                               | authenticated, service_role           | —             |
| `capture_salesperson_telemetry`           | 20261216100000_produtores_telemetria_e_stats_de_cadencia.sql         | authenticated, service_role           | —             |
| `channel_credentials_limpa_segredos`      | 20261219590000_channel_credentials_segredo_fora_do_navegador.sql     | —                                     | —             |
| `check_2fa_failed_attempts`               | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | 1 arquivo(s)  |
| `check_battle_achievements`               | 20260619145322_df537bec-72b5-4e50-8778-17637a1e009d.sql              | —                                     | —             |
| `check_failed_attempts`                   | 20260104183000_security_enhancements.sql                             | —                                     | 1 arquivo(s)  |
| `check_is_first_activation`               | 20260517141803_59e85b61-a7ba-42e9-ace3-190cf721e280.sql              | —                                     | —             |
| `check_is_first_sale`                     | 20260517132342_8859b5fc-de51-484f-ada7-1992f48a62c7.sql              | —                                     | —             |
| `check_performance_bets_completion`       | 20260512184157_4fb6807e-164e-43ef-92ea-00266e437054.sql              | —                                     | —             |
| `check_price_threats`                     | 20260513192039_fd28a7be-6453-4c57-8641-e230e85db2f5.sql              | —                                     | —             |
| `check_quote_expirations`                 | 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql              | —                                     | —             |
| `check_rate_limit`                        | 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql              | —                                     | 1 arquivo(s)  |
| `check_report_embed_rate`                 | 20261217090000_rate_limit_embed_persistente.sql                      | service_role                          | —             |
| `check_sla_violations`                    | 20261202190000_sla_politicas_reseed_e_estagio_canonico.sql           | —                                     | 1 arquivo(s)  |
| `check_webhook_rate_limit`                | 20261117050000_webhook_ssrf_e_rate_limit.sql                         | service_role                          | —             |
| `claim_credit_outbox`                     | 20261128130000_analise_credito_primeira_venda.sql                    | service_role                          | —             |
| `claim_daily_challenge_reward`            | 20261018190100_gamificacao_claim_matchups_rotations.sql              | authenticated                         | 2 arquivo(s)  |
| `claim_email_bulk_drafts_for_retry`       | 20261202070000_claim_email_bulk_drafts_for_retry.sql                 | service_role                          | —             |
| `claim_pending_cadence_tasks`             | 20261213090000_cadencia_follow_up_em_horas_uteis.sql                 | service_role                          | —             |
| `claim_streak_achievements`               | 20261018190100_gamificacao_claim_matchups_rotations.sql              | authenticated                         | 1 arquivo(s)  |
| `claim_supply_outbox`                     | 20261126090000_champions_supply_outbox.sql                           | service_role                          | —             |
| `claim_webhook_outbox`                    | 20261208530000_webhook_outbox_generico.sql                           | service_role                          | —             |
| `claim_weekly_challenge_reward`           | 20261018190100_gamificacao_claim_matchups_rotations.sql              | authenticated                         | 1 arquivo(s)  |
| `claim_winloss_outbox`                    | 20261201234500_winloss_webhook_outbox.sql                            | service_role                          | —             |
| `cleanup_deleted_records`                 | 20260104210000_soft_delete_enhanced.sql                              | —                                     | —             |
| `cleanup_expired_narrative_cache`         | 20260712222949_56531d44-d326-4545-84ff-2aafdde2d2a3.sql              | service_role                          | —             |
| `cleanup_old_audit_logs`                  | 20260105000002_audit_trail.sql                                       | —                                     | —             |
| `cleanup_old_records`                     | 20260105000005_stored_procedures.sql                                 | —                                     | 1 arquivo(s)  |
| `coaching_progress_by_salesperson`        | 20260417193918_df10455e-4b6a-486a-8fcc-3ebc3d43dccf.sql              | —                                     | 1 arquivo(s)  |
| `complete_agent_run`                      | 20261027130000_agent_runs_owner_check_e_grants.sql                   | service_role                          | —             |
| `complete_call_recording_ingest_job`      | 20260712230117_598d71a5-beaa-46b3-876a-df1bde70d0f7.sql              | service_role                          | —             |
| `compute_challenge_progress_value`        | 20261019153000_lgpd_gamificacao_r2.sql                               | service_role                          | —             |
| `compute_cohort_retention`                | 20261216030000_g3_pipeline_vendas_rpcs_e_politicas.sql               | authenticated, service_role           | 1 arquivo(s)  |
| `compute_customer_health_v2`              | 20261216030000_g3_pipeline_vendas_rpcs_e_politicas.sql               | authenticated, service_role           | 1 arquivo(s)  |
| `compute_forecast_rollup`                 | 20260416231940_a82b593c-b778-454c-b3ac-97ab40286cfd.sql              | —                                     | —             |
| `compute_optimal_send_time`               | 20260417011542_fc8fac96-2267-42a9-83f9-fde79549238b.sql              | authenticated, service_role           | —             |
| `compute_pipeline_inspection`             | 20261112190200_funcoes_activities_ignoram_soft_delete.sql            | —                                     | 1 arquivo(s)  |
| `compute_salesperson_retention_cohort`    | 20261027120000_sales_status_canonizacao_rpcs.sql                     | authenticated, service_role           | 1 arquivo(s)  |
| `compute_scheduled_report_next_run`       | 20261027210000_r3_db_kpis_fixes.sql                                  | —                                     | —             |
| `convert_quote_to_order`                  | 20260718000005_fix_trg_convert_quote_to_order_guard.sql              | service_role                          | —             |
| `count_failed_login_attempts`             | 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql              | —                                     | 1 arquivo(s)  |
| `count_reset_requests_24h`                | 20251231131342_a0f87441-d86b-49d8-a197-f97973da46fc.sql              | —                                     | 1 arquivo(s)  |
| `create_activities_from_action_items`     | 20261202180000_action_items_viram_tarefas.sql                        | authenticated                         | 1 arquivo(s)  |
| `create_agent_run`                        | 20261027131000_agent_runs_r3_rls_lockdown.sql                        | —                                     | —             |
| `create_channel_credential`               | 20261219590000_channel_credentials_segredo_fora_do_navegador.sql     | authenticated                         | —             |
| `create_version`                          | 20250102000003_versioning.sql                                        | —                                     | —             |
| `create_winloss_webhook_subscription`     | 20261219360000_gera_segredo_webhook_winloss_no_servidor.sql          | authenticated                         | 1 arquivo(s)  |
| `data_subject_requests_guard_payload`     | 20261027140000_lgpd_gamificacao_r3.sql                               | authenticated, service_role           | —             |
| `decide_approval_request`                 | 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql                | authenticated                         | 1 arquivo(s)  |
| `decide_commercial_approval`              | 20261219690000_aprovacao_comercial_atomica.sql                       | authenticated, service_role           | 1 arquivo(s)  |
| `declare_step_winner`                     | 20260417004724_5b69c678-9bcb-4757-afa3-c7f08a0bd49c.sql              | —                                     | 1 arquivo(s)  |
| `dequeue_call_recording_ingest_jobs`      | 20260712230117_598d71a5-beaa-46b3-876a-df1bde70d0f7.sql              | service_role                          | —             |
| `detect_renewal_risks`                    | 20260416232618_f6dcab79-5212-4086-b46f-7ff5f3532a80.sql              | —                                     | —             |
| `detect_slow_queries`                     | 20261219330000_maintenance_log_grava_falha.sql                       | service_role                          | —             |
| `detect_stalled_cron_jobs`                | 20261125100000_cron_job_run_details_sem_seq_scan.sql                 | service_role                          | —             |
| `disable_sms`                             | 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql              | —                                     | 1 arquivo(s)  |
| `disable_totp`                            | 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql              | —                                     | 1 arquivo(s)  |
| `encerrar_cadencias_no_prazo`             | 20261213090000_cadencia_follow_up_em_horas_uteis.sql                 | service_role                          | —             |
| `enforce_status_transition`               | 20261001213000_status_transitions_state_machine.sql                  | —                                     | —             |
| `enforce_telemetry_retention`             | 20260712213509_3b994669-1c3f-47ef-90fa-a5e71a1093b2.sql              | service_role                          | —             |
| `enqueue_v4_callback`                     | 20260706160203_849fd5c0-44df-47ae-8fe5-96a9dddd27e7.sql              | service_role                          | —             |
| `enqueue_webhook_event`                   | 20261208530000_webhook_outbox_generico.sql                           | service_role                          | —             |
| `enrich_lead_data`                        | 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql              | —                                     | —             |
| `enroll_quote_in_cadence`                 | 20261213090000_cadencia_follow_up_em_horas_uteis.sql                 | authenticated, service_role           | 1 arquivo(s)  |
| `ensure_single_default_filter`            | 20260106183941_1d5b39a6-d3ee-48cb-9840-c9a068f5d84b.sql              | —                                     | —             |
| `expire_pending_approval_requests`        | 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql                | —                                     | —             |
| `extensions`                              | 20251228000003_move_extensions_to_schema.sql                         | —                                     | —             |
| `finalize_race_season`                    | 20260418162310_4e1bd709-f02a-48bd-a65e-c9a4f0036498.sql              | authenticated                         | 1 arquivo(s)  |
| `find_matching_cadence_rule`              | 20260416194432_c11a9419-4322-4cbb-a68e-c82a354b1440.sql              | —                                     | —             |
| `finish_credit_outbox`                    | 20261128130000_analise_credito_primeira_venda.sql                    | service_role                          | —             |
| `finish_supply_outbox`                    | 20261126090000_champions_supply_outbox.sql                           | service_role                          | —             |
| `finish_webhook_outbox`                   | 20261208530000_webhook_outbox_generico.sql                           | service_role                          | —             |
| `finish_winloss_outbox`                   | 20261201234500_winloss_webhook_outbox.sql                            | service_role                          | —             |
| `fn_admin_cleanup_stale_logs`             | 20260711153757_a957a586-25a5-45a6-8ace-6f4e9f859d0f.sql              | authenticated                         | 1 arquivo(s)  |
| `fn_admin_conversion_trail`               | 20260711151406_fd14194a-1b24-422f-bd8a-c274b1fe60e6.sql              | authenticated, service_role           | —             |
| `fn_admin_cron_alert_breakdown`           | 20261005150000_fix_fn_admin_cron_alert_breakdown.sql                 | authenticated, service_role           | 1 arquivo(s)  |
| `fn_admin_cron_alert_metrics`             | 20260712231310_b4d39c3c-b39d-45f4-a1f5-ae4cb06587aa.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `fn_admin_csp_violations`                 | 20261219560000_relatorios_de_csp.sql                                 | authenticated, service_role           | —             |
| `fn_admin_get_new_cron_failures`          | 20261219460000_alerter_de_error_logs.sql                             | service_role                          | —             |
| `fn_admin_get_new_error_logs`             | 20261219460000_alerter_de_error_logs.sql                             | service_role                          | —             |
| `fn_admin_list_dead_letter_ingest_jobs`   | 20260712231649_1cc215fd-80c1-4e9e-badb-b88ef75c6317.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `fn_admin_mark_cron_failure_alerted`      | 20260712214818_6474e22f-a332-4b40-928d-0e4b1c15ea6d.sql              | service_role                          | —             |
| `fn_admin_mark_error_logs_alerted`        | 20261219460000_alerter_de_error_logs.sql                             | service_role                          | —             |
| `fn_admin_platform_slo`                   | 20260711145130_b2c8eda9-8da9-46fe-aefe-3b950fa412d1.sql              | authenticated                         | 1 arquivo(s)  |
| `fn_admin_replay_dead_letter_ingest_job`  | 20260712232718_6cfc1884-5c14-4d44-b3b3-ba91edde064a.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `fn_admin_reset_circuit`                  | 20260711153757_a957a586-25a5-45a6-8ace-6f4e9f859d0f.sql              | authenticated                         | 1 arquivo(s)  |
| `fn_admin_security_definer_exposure`      | 20260711134320_f46c46d9-295a-4e9e-a0da-ca57174d135d.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `fn_admin_wal_health`                     | 20260711134320_f46c46d9-295a-4e9e-a0da-ca57174d135d.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `fn_admin_web_vitals_p75`                 | 20260711153757_a957a586-25a5-45a6-8ace-6f4e9f859d0f.sql              | authenticated                         | 1 arquivo(s)  |
| `fn_apply_data_retention`                 | 20261001151000_log_retention_indexes_and_purge.sql                   | service_role                          | —             |
| `fn_auto_map_inbound_seller`              | 20260707102536_6fc73674-9a8f-4a4d-93a5-98d8e1e9ca36.sql              | service_role                          | —             |
| `fn_backfill_orders_conversion_seq`       | 20260708134842_fd3e5f78-b315-4078-8bb1-315778671975.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `fn_calculate_icp_score`                  | 20260511203112_2dd0b918-e14b-411d-bfd7-1c4018d0432d.sql              | —                                     | —             |
| `fn_check_slo_burn_rate`                  | 20261002000100_slo_burn_rate.sql                                     | service_role                          | —             |
| `fn_cleanup_stale_logs`                   | 20260711153757_a957a586-25a5-45a6-8ace-6f4e9f859d0f.sql              | service_role                          | —             |
| `fn_cleanup_webhook_dedupe`               | 20261219330000_maintenance_log_grava_falha.sql                       | service_role                          | —             |
| `fn_commission_rate_for`                  | 20261219620000_comissao_taxa_unica_por_venda.sql                     | authenticated                         | —             |
| `fn_commission_rates_for_salespeople`     | 20261219620000_comissao_taxa_unica_por_venda.sql                     | authenticated                         | —             |
| `fn_convert_quote_to_sale`                | 20261214100000_venda_de_orcamento_nasce_com_territorio.sql           | authenticated, service_role           | 1 arquivo(s)  |
| `fn_cron_expected_interval`               | 20260715184427_8e4ec70a-caf2-4a8d-9042-e26e29fa3a54.sql              | anon, authenticated, service_role     | —             |
| `fn_cron_stalled_threshold`               | 20260715184427_8e4ec70a-caf2-4a8d-9042-e26e29fa3a54.sql              | anon, authenticated, service_role     | —             |
| `fn_csp_report_ingest`                    | 20261219560000_relatorios_de_csp.sql                                 | service_role                          | —             |
| `fn_csp_reports_purge`                    | 20261219560000_relatorios_de_csp.sql                                 | service_role                          | —             |
| `fn_gc_call_recording_ingest_jobs`        | 20260712232346_aec818ed-0486-4b47-8528-f607bf2d2811.sql              | service_role                          | —             |
| `fn_get_orders_conversion_seq_last`       | 20260708134842_fd3e5f78-b315-4078-8bb1-315778671975.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `fn_list_cron_jobs`                       | 20260707114840_4586855c-9d65-4288-9eee-e06b1b311446.sql              | authenticated, service_role           | 2 arquivo(s)  |
| `fn_normalize_quotes_inbound`             | 20260707102536_6fc73674-9a8f-4a4d-93a5-98d8e1e9ca36.sql              | —                                     | —             |
| `fn_notify_victory`                       | 20261112190000_feed_batalha_post_unico.sql                           | —                                     | —             |
| `fn_purge_rollback_snapshots`             | 20260712215611_39d586d5-863d-4617-903b-cbfcc9f544a7.sql              | service_role                          | —             |
| `fn_quotes_inbound_ordering_guard`        | 20261117070000_reconcilia_objetos_orfaos_producao.sql                | —                                     | —             |
| `fn_record_conversion_attempt`            | 20260711151406_fd14194a-1b24-422f-bd8a-c274b1fe60e6.sql              | authenticated, service_role           | —             |
| `fn_sales_outbox_payload`                 | 20261219100000_sales_outbox_payload_contrato_finance.sql             | service_role                          | —             |
| `fn_slo_burn_rate`                        | 20261002000100_slo_burn_rate.sql                                     | service_role                          | —             |
| `fn_test_backdate_cron_alert`             | 20260712230734_420fceb1-d58c-42bb-bf6e-5b61c50d6020.sql              | anon, authenticated, service_role     | —             |
| `fn_test_cleanup_cron_alerts`             | 20260712230734_420fceb1-d58c-42bb-bf6e-5b61c50d6020.sql              | anon, authenticated, service_role     | —             |
| `fn_test_cleanup_dedupe_privileges`       | 20260707112143_36a63a51-b9c2-4922-a4c8-0ebfa1dbfba3.sql              | anon, authenticated, service_role     | —             |
| `fn_test_mark_cron_failure`               | 20260712230906_1031d7dd-3d6d-4eca-9312-36fdb4432c9b.sql              | anon, authenticated, service_role     | —             |
| `fn_test_simulate_stalled_check`          | 20260712230734_420fceb1-d58c-42bb-bf6e-5b61c50d6020.sql              | anon, authenticated, service_role     | —             |
| `fn_wal_health_interno`                   | 20261208440000_wal_health_leitura_interna.sql                        | service_role                          | —             |
| `fn_website_visitor_log_consent`          | 20261001150100_lgpd_consent_and_anonymization.sql                    | —                                     | —             |
| `generate_api_token`                      | 20260330135126_2e3c42f1-5cc7-4566-8e0b-2196a312249f.sql              | —                                     | 1 arquivo(s)  |
| `generate_cadence_tasks`                  | 20261213090000_cadencia_follow_up_em_horas_uteis.sql                 | —                                     | —             |
| `generate_device_fingerprint`             | 20251231121413_c4826621-81ba-45f1-86f9-092fac5d9ee4.sql              | —                                     | 1 arquivo(s)  |
| `generate_mfa_backup_codes`               | 20251231120846_562120aa-f001-412e-8054-805485a4cfb6.sql              | —                                     | —             |
| `generate_sales_forecast`                 | 20260104181001_stored_procedures_additional.sql                      | —                                     | —             |
| `gerar_codigo_sms_mfa`                    | 20261209010000_mfa_sms_entrega_real.sql                              | authenticated                         | —             |
| `get_ab_test_results`                     | 20261201021500_fix_metricas_usam_deal_status.sql                     | —                                     | 1 arquivo(s)  |
| `get_account_engagement_summary`          | 20260417174827_5d14e75f-67d1-4c4d-b663-cac1ab830b39.sql              | —                                     | 1 arquivo(s)  |
| `get_active_salespeople`                  | 20260317232651_91700624-5f5f-49e4-b7fb-32b621dd1b10.sql              | —                                     | 7 arquivo(s)  |
| `get_app_config_number`                   | 20261001214000_app_config_sla_xp.sql                                 | authenticated, service_role           | —             |
| `get_auto_paused_count`                   | 20260416194617_15964d76-f47d-46e4-8278-553b2a12f680.sql              | —                                     | 1 arquivo(s)  |
| `get_bulk_job_summary`                    | 20260417172401_58a897ab-98e9-45fb-a275-94c9112b6be4.sql              | authenticated                         | 1 arquivo(s)  |
| `get_cadence_metrics`                     | 20261201021500_fix_metricas_usam_deal_status.sql                     | —                                     | 1 arquivo(s)  |
| `get_campaign_delivery_stats`             | 20260726201829_a1a4c133-a273-49ce-90de-29793d0be153.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `get_campaign_optout_rates`               | 20260726201605_3607fd5d-02c0-4cd5-954f-0934fc3b2dbe.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `get_campaign_recovery_rates`             | 20260802150910_dbc250ba-8d86-47fb-8b72-f7ce31d58576.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `get_client_purchase_heatmap`             | 20261027210000_r3_db_kpis_fixes.sql                                  | authenticated                         | 1 arquivo(s)  |
| `get_client_seasonality`                  | 20261117030000_fix_seasonality_extract_cast.sql                      | authenticated, service_role           | 3 arquivo(s)  |
| `get_client_top_products`                 | 20260524194411_8e8af783-c606-4d73-9c4f-d79d5bfa277b.sql              | —                                     | 2 arquivo(s)  |
| `get_current_salesperson_id`              | 20251214025653_0cf4785a-e064-43d9-9147-8030f118c23c.sql              | anon, authenticated                   | 12 arquivo(s) |
| `get_current_user_email`                  | 20251214203613_0747efdb-aa79-4b67-96d1-43465422df9a.sql              | —                                     | —             |
| `get_dashboard_kpis`                      | 20261201021500_fix_metricas_usam_deal_status.sql                     | authenticated, service_role           | 4 arquivo(s)  |
| `get_deleted_records`                     | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | 1 arquivo(s)  |
| `get_detailed_kpis`                       | 20260522142405_6778f36e-85b5-459c-86da-b477c1f1e694.sql              | —                                     | —             |
| `get_dialer_queue_stats`                  | 20260417181059_373308ac-cd9e-4c9f-b695-1c5b3ba6d799.sql              | —                                     | 1 arquivo(s)  |
| `get_embedded_report_by_token`            | 20260416234424_66fbe1df-5677-4a6c-bea6-daf700e06009.sql              | anon, authenticated                   | 1 arquivo(s)  |
| `get_engagement_leaderboard`              | 20260417174122_6ffab81c-1745-49c8-9551-aa285faf02f3.sql              | —                                     | 1 arquivo(s)  |
| `get_global_send_time_stats`              | 20260417173508_8c5e3567-b605-4680-883e-e4e336d4b305.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `get_historical_benchmark`                | 20261201021500_fix_metricas_usam_deal_status.sql                     | —                                     | 1 arquivo(s)  |
| `get_industry_benchmark_stats`            | 20261201220000_benchmark_setorial_real.sql                           | authenticated, service_role           | 1 arquivo(s)  |
| `get_industry_seasonality`                | 20261117030000_fix_seasonality_extract_cast.sql                      | authenticated, service_role           | 1 arquivo(s)  |
| `get_industry_top_products`               | 20261013152000_fix_kpis_auditoria_top25.sql                          | authenticated, service_role           | 1 arquivo(s)  |
| `get_login_lockout_status`                | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | anon, authenticated, service_role     | 1 arquivo(s)  |
| `get_mfa_status`                          | 20261001203500_mfa_native_migration_flag.sql                         | authenticated                         | 1 arquivo(s)  |
| `get_monthly_sales_benchmark`             | 20261116220000_lost_deals_benchmark.sql                              | authenticated, service_role           | 1 arquivo(s)  |
| `get_purchase_intelligence_summary`       | 20261027210000_r3_db_kpis_fixes.sql                                  | authenticated                         | 1 arquivo(s)  |
| `get_recovery_by_failure_type`            | 20260802150910_dbc250ba-8d86-47fb-8b72-f7ce31d58576.sql              | authenticated, service_role           | 1 arquivo(s)  |
| `get_revenue_forecast`                    | 20260416195725_4d7ca4a9-1812-4b95-83ca-d216d7fc129c.sql              | —                                     | —             |
| `get_salesperson_activity_report`         | 20261219700000_get_salesperson_activity_report.sql                   | authenticated, service_role           | —             |
| `get_score_trend`                         | 20260417163016_10247063-3375-460e-b955-9678367cde57.sql              | —                                     | 1 arquivo(s)  |
| `get_semantic_coverage`                   | 20261112190200_funcoes_activities_ignoram_soft_delete.sql            | authenticated                         | —             |
| `get_stage_probability`                   | 20261001220000_stage_probabilities.sql                               | authenticated, service_role           | 1 arquivo(s)  |
| `get_top_accounts`                        | 20260417174827_5d14e75f-67d1-4c4d-b663-cac1ab830b39.sql              | —                                     | 1 arquivo(s)  |
| `get_user_permissions`                    | 20251231125636_26067a0b-d8f7-4c1e-9081-28906716994d.sql              | —                                     | 1 arquivo(s)  |
| `get_user_role`                           | 20261005160000_restrict_role_helpers_to_self.sql                     | anon                                  | —             |
| `grant_task_xp`                           | 20260418150311_9352a6b4-c8a3-4503-a0ff-c3fc0f22d8f3.sql              | —                                     | 1 arquivo(s)  |
| `grants`                                  | 20260722112916_c7c2c805-f441-4f27-995c-8c0dada0b675.sql              | —                                     | —             |
| `handle_audit_logging`                    | 20260511142015_6c8cb361-ec2c-4387-9718-d90205a9fb1b.sql              | —                                     | —             |
| `handle_client_activation`                | 20260517164212_34ed2f20-28ad-4b7b-8602-d1aa2b9aa499.sql              | —                                     | —             |
| `handle_client_ltv_update`                | 20260509162507_90a60455-df25-4ebc-844e-d47c5dc02cdf.sql              | —                                     | —             |
| `handle_new_user_role`                    | 20251214103344_640296e4-5119-4bf4-aefe-f0749de6003f.sql              | —                                     | —             |
| `handle_performance_update`               | 20260512191103_395a3146-26cb-43f1-904d-59fa4d441723.sql              | —                                     | —             |
| `handle_sale_commissions`                 | 20260517141803_59e85b61-a7ba-42e9-ace3-190cf721e280.sql              | —                                     | —             |
| `handle_stock_management`                 | 20261209020000_estoque_merge_e_comissao.sql                          | —                                     | —             |
| `handle_stock_on_sale`                    | 20260513192039_fd28a7be-6453-4c57-8641-e230e85db2f5.sql              | —                                     | —             |
| `handle_template_versioning`              | 20260513192524_0d483376-feda-4a3b-8407-4904a6a0b6d1.sql              | —                                     | —             |
| `handle_territory_conquest`               | 20260512191103_395a3146-26cb-43f1-904d-59fa4d441723.sql              | —                                     | —             |
| `handle_updated_at`                       | 20260519114051_b744fae6-d3fd-45c5-9f94-6032cff12b8e.sql              | —                                     | —             |
| `hard_delete_record`                      | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | —             |
| `harden_function`                         | 20260514211202_a6925846-148b-41a2-a354-f5391d6c5051.sql              | —                                     | —             |
| `has_active_consent`                      | 20261001150100_lgpd_consent_and_anonymization.sql                    | authenticated, service_role           | —             |
| `has_pending_reset_request`               | 20251231131342_a0f87441-d86b-49d8-a197-f97973da46fc.sql              | —                                     | 1 arquivo(s)  |
| `has_permission`                          | 20251231125636_26067a0b-d8f7-4c1e-9081-28906716994d.sql              | —                                     | —             |
| `has_phone_consent`                       | 20261018190000_lgpd_fixes_consent_anonymize.sql                      | authenticated, service_role           | 1 arquivo(s)  |
| `has_role`                                | 20261005160000_restrict_role_helpers_to_self.sql                     | authenticated                         | —             |
| `increment_asset_view_count`              | 20260416215425_1ba06426-5891-47eb-bac8-3f8aea6119f4.sql              | —                                     | —             |
| `increment_combo`                         | 20261214120000_resgate_funcoes_mortas_e_guarda_gamificacao.sql       | authenticated, service_role           | —             |
| `increment_embed_view`                    | 20261212110000_contador_visualizacao_embed_atomico.sql               | service_role                          | —             |
| `increment_goal_progress`                 | 20261214120000_resgate_funcoes_mortas_e_guarda_gamificacao.sql       | authenticated, service_role           | 1 arquivo(s)  |
| `increment_race_car_overtakes`            | 20260418105237_c858c8c8-9022-4de0-8bc3-07202890cc53.sql              | service_role                          | —             |
| `increment_race_car_wins`                 | 20260418105237_c858c8c8-9022-4de0-8bc3-07202890cc53.sql              | service_role                          | —             |
| `increment_sales_streak`                  | 20261214120000_resgate_funcoes_mortas_e_guarda_gamificacao.sql       | —                                     | —             |
| `increment_v4_callback_metric`            | 20260706163053_2452df1f-1769-439c-87fd-46103e8bedbc.sql              | service_role                          | —             |
| `initialize_totp`                         | 20261216120000_endurece_funcoes_totp_legadas.sql                     | —                                     | —             |
| `internal_edge_job_timeout_ms`            | 20261214130000_cron_sales_dispatch_fila_finance.sql                  | service_role                          | —             |
| `is_admin_or_manager`                     | 20261005160000_restrict_role_helpers_to_self.sql                     | anon, authenticated                   | —             |
| `is_authenticated`                        | 20251214025653_0cf4785a-e064-43d9-9147-8030f118c23c.sql              | —                                     | —             |
| `is_country_blocked`                      | 20261117070000_reconcilia_objetos_orfaos_producao.sql                | —                                     | 1 arquivo(s)  |
| `is_email_opted_out`                      | 20260726200015_4da82c03-38f9-4478-b6f8-5ba0e25d9cbe.sql              | authenticated, service_role           | —             |
| `is_ip_blocked`                           | 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql              | —                                     | 1 arquivo(s)  |
| `is_ip_whitelisted`                       | 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql              | —                                     | 1 arquivo(s)  |
| `is_known_device`                         | 20251231121413_c4826621-81ba-45f1-86f9-092fac5d9ee4.sql              | —                                     | 1 arquivo(s)  |
| `is_mfa_enabled`                          | 20251231120846_562120aa-f001-412e-8054-805485a4cfb6.sql              | —                                     | 1 arquivo(s)  |
| `is_recipient_opted_out`                  | 20261018190000_lgpd_fixes_consent_anonymize.sql                      | authenticated, service_role           | —             |
| `is_salesperson_active`                   | 20261027120000_sales_status_canonizacao_rpcs.sql                     | authenticated, service_role           | —             |
| `is_valid_status_transition`              | 20261001213000_status_transitions_state_machine.sql                  | authenticated, service_role           | —             |
| `is_webhook_host_allowed`                 | 20261117050000_webhook_ssrf_e_rate_limit.sql                         | authenticated, service_role           | —             |
| `jsonb_folhas`                            | 20261208120000_jsonb_pii_varredura_automatica.sql                    | —                                     | —             |
| `jsonb_pii_keys`                          | 20261208120000_jsonb_pii_varredura_automatica.sql                    | —                                     | —             |
| `jsonb_pii_reescrever`                    | 20261208120000_jsonb_pii_varredura_automatica.sql                    | —                                     | —             |
| `log_audit`                               | 20250102000001_audit_log.sql                                         | —                                     | —             |
| `log_audit_event`                         | 20261001193100_audit_log_canonical.sql                               | authenticated, postgres, service_role | 1 arquivo(s)  |
| `log_data_access`                         | 20260104183000_security_enhancements.sql                             | —                                     | —             |
| `log_lead_stage_transition`               | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `log_order_creation`                      | 20260422151947_37e13489-51d3-4414-8a2d-9f0b34c481b0.sql              | —                                     | —             |
| `log_order_status_change`                 | 20260422151947_37e13489-51d3-4414-8a2d-9f0b34c481b0.sql              | —                                     | —             |
| `log_rate_limit`                          | 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql              | —                                     | —             |
| `log_security_event`                      | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | 1 arquivo(s)  |
| `log_soft_delete`                         | 20251228000001_add_soft_delete.sql                                   | —                                     | —             |
| `maintain_sales_streaks`                  | 20260815110000_fix_maintain_sales_streaks.sql                        | —                                     | —             |
| `manage_stock_on_sale`                    | 20261209020000_estoque_merge_e_comissao.sql                          | —                                     | —             |
| `manual_xp_adjustment`                    | 20260418150311_9352a6b4-c8a3-4503-a0ff-c3fc0f22d8f3.sql              | —                                     | 1 arquivo(s)  |
| `mark_all_notifications_read`             | 20260416204457_1d50cec8-6696-4792-9bd7-9c8aec65f8b2.sql              | —                                     | 1 arquivo(s)  |
| `mark_entity_for_reindex`                 | 20260417155732_08d9a90e-f30b-4744-8c96-8f455d1b5a03.sql              | authenticated                         | 1 arquivo(s)  |
| `match_reply_to_enrollment`               | 20261117210000_match_reply_to_enrollment_contato_de_conta.sql        | —                                     | —             |
| `match_semantic`                          | 20260417123624_68ec9996-f000-46cf-958d-418554185750.sql              | —                                     | —             |
| `match_weekly_players`                    | 20260831130001_repair_cron_and_fk_indexes.sql                        | service_role                          | —             |
| `match_whatsapp_reply_to_enrollment`      | 20261027211000_match_whatsapp_reply_e_lock_release.sql               | service_role                          | —             |
| `merge_clients`                           | 20261209020000_estoque_merge_e_comissao.sql                          | —                                     | 1 arquivo(s)  |
| `mfa_sms_status`                          | 20261209010000_mfa_sms_entrega_real.sql                              | authenticated                         | 1 arquivo(s)  |
| `nao`                                     | 20261117090000_marca_594_migrations_como_aplicadas.sql               | —                                     | —             |
| `next_dialer_item`                        | 20260417181059_373308ac-cd9e-4c9f-b695-1c5b3ba6d799.sql              | —                                     | 1 arquivo(s)  |
| `normalize_bulk_failure_reason`           | 20260802150910_dbc250ba-8d86-47fb-8b72-f7ce31d58576.sql              | —                                     | —             |
| `notify_asset_ai_status`                  | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `notify_asset_influence_boost`            | 20260511193055_5e3b9a97-97de-4f2d-af49-4b5fc1d4672c.sql              | —                                     | —             |
| `notify_critical_moment_created`          | 20260417202813_6803938d-e003-42c1-8b38-f8515132e8f5.sql              | —                                     | —             |
| `notify_critical_winloss_pattern`         | 20260420210849_5e5fd280-33bb-4015-9d44-9aea02b83b83.sql              | —                                     | —             |
| `notify_sale_completion`                  | 20261027210000_r3_db_kpis_fixes.sql                                  | —                                     | —             |
| `notify_salesperson_on_bonus_paid`        | 20260723132212_21cd0f38-cda7-4ffd-9fff-31d375ce1722.sql              | —                                     | —             |
| `pick_step_variant`                       | 20260417004724_5b69c678-9bcb-4757-afa3-c7f08a0bd49c.sql              | —                                     | —             |
| `post_internal_edge_job`                  | 20261219370000_restaura_timeout_por_funcao_no_dispatcher.sql         | service_role                          | —             |
| `private`                                 | 20261219660000_comissao_sem_regra_vai_para_revisao.sql               | authenticated, service_role           | —             |
| `process_audit_log`                       | 20260519114133_a91a5ce9-d50c-49a6-b517-de49bed3abf9.sql              | —                                     | —             |
| `process_lead_intent_event`               | 20260508140523_28e78fde-2027-440d-b35a-5630b561af6d.sql              | —                                     | 1 arquivo(s)  |
| `process_performance_bet_event`           | 20260512184157_4fb6807e-164e-43ef-92ea-00266e437054.sql              | —                                     | —             |
| `process_race_event_on_sale`              | 20261014000000_gamificacao_server_side.sql                           | —                                     | —             |
| `process_weekly_league_reset`             | 20260512143013_d0ee44c6-25d4-42a1-8f86-4492bda7491c.sql              | —                                     | 1 arquivo(s)  |
| `protect_pa_nudge_content`                | 20260723122258_04332939-3a35-43e1-b47e-9ec896a02355.sql              | —                                     | —             |
| `purge_old_telemetry`                     | 20261219330000_maintenance_log_grava_falha.sql                       | service_role                          | —             |
| `purge_telemetry_retention`               | 20260831130001_repair_cron_and_fk_indexes.sql                        | service_role                          | —             |
| `race_cars_guard_counters`                | 20261019153000_lgpd_gamificacao_r2.sql                               | —                                     | —             |
| `reassign_inactive_client_portfolio`      | 20260830000002_harden_lead_routing.sql                               | service_role                          | —             |
| `recompute_engagement_score`              | 20260417105640_f90fe72d-ce4d-4999-9ab0-239b02795e32.sql              | —                                     | —             |
| `reconcile_forecast_accuracy`             | 20261201021500_fix_metricas_usam_deal_status.sql                     | —                                     | —             |
| `record_email_opt_out`                    | 20260726200015_4da82c03-38f9-4478-b6f8-5ba0e25d9cbe.sql              | service_role                          | —             |
| `record_engagement_signal`                | 20260417011542_fc8fac96-2267-42a9-83f9-fde79549238b.sql              | authenticated, service_role           | —             |
| `record_failed_login_attempt`             | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | anon, authenticated, service_role     | 2 arquivo(s)  |
| `record_lead_score_history`               | 20260417163016_10247063-3375-460e-b955-9678367cde57.sql              | —                                     | —             |
| `record_login_attempt`                    | 20260719000001_restore_login_attempts_insert_policy.sql              | service_role                          | —             |
| `record_outbound_message`                 | 20260417112931_1cd3847f-3cf1-44bb-853f-20cd0066df36.sql              | —                                     | —             |
| `record_price_history`                    | 20251227180950_1c4db781-f1ed-4c0e-8e5a-feed06d3270d.sql              | —                                     | —             |
| `record_sale_stage_transition`            | 20260418122352_0616b0f7-20cd-4165-b811-f996899f13df.sql              | —                                     | —             |
| `record_successful_login_attempt`         | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | 2 arquivo(s)  |
| `refresh_cadence_advanced_stats`          | 20261216100000_produtores_telemetria_e_stats_de_cadencia.sql         | authenticated, service_role           | —             |
| `refresh_competitive_ranking`             | 20260517113746_ba2cd7eb-24e5-40ef-a0e6-2b2a233dedb2.sql              | authenticated                         | —             |
| `refresh_cron_job_last_run`               | 20261125100000_cron_job_run_details_sem_seq_scan.sql                 | service_role                          | —             |
| `refresh_materialized_views`              | 20260104181000_materialized_views_enhanced.sql                       | —                                     | —             |
| `refresh_monthly_sales_summary`           | 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql              | —                                     | —             |
| `refresh_session`                         | 20251231120846_562120aa-f001-412e-8054-805485a4cfb6.sql              | —                                     | 1 arquivo(s)  |
| `regenerate_backup_codes`                 | 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql              | —                                     | 1 arquivo(s)  |
| `register_race_daily_checkin`             | 20261216051503_checkin_diario_da_arena_com_recompensa.sql            | authenticated                         | 1 arquivo(s)  |
| `register_voice_recording_consent`        | 20261202073000_consentimento_de_gravacao_pelo_dialer.sql             | authenticated, service_role           | 1 arquivo(s)  |
| `reindex_tables`                          | 20260104184000_performance_indexes_additional.sql                    | —                                     | —             |
| `release_edge_job_lock`                   | 20261027211000_match_whatsapp_reply_e_lock_release.sql               | service_role                          | —             |
| `reset_pg_stat_statements_weekly`         | 20260831130001_repair_cron_and_fk_indexes.sql                        | service_role                          | —             |
| `resolve_weekly_matchups`                 | 20261018190100_gamificacao_claim_matchups_rotations.sql              | service_role                          | —             |
| `restore_deleted_record`                  | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | 1 arquivo(s)  |
| `restore_record`                          | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | 1 arquivo(s)  |
| `retry_pending_internal_edge_jobs`        | 20261219310000_restaura_retry_do_trigger_internal_edge_job.sql       | postgres, service_role                | —             |
| `revoke_voice_recording_consent`          | 20261202073000_consentimento_de_gravacao_pelo_dialer.sql             | authenticated, service_role           | 1 arquivo(s)  |
| `route_unassigned_client_portfolio`       | 20261027120000_sales_status_canonizacao_rpcs.sql                     | authenticated, service_role           | 2 arquivo(s)  |
| `sales_status_no_vocabulario`             | 20261219670000_sales_aceita_estagios_de_todos_pipelines.sql          | —                                     | —             |
| `schedule_next_qbrs`                      | 20260416232618_f6dcab79-5212-4086-b46f-7ff5f3532a80.sql              | —                                     | —             |
| `search_call_library`                     | 20260417193322_744fd297-7c0e-4c6d-8ce7-79fb68e00dca.sql              | —                                     | 1 arquivo(s)  |
| `search_products_semantic`                | 20260416182649_6e133557-89ac-41bc-b1b9-0f6b89b01f1c.sql              | —                                     | —             |
| `search_products_vector`                  | 20260512175755_6b79f43e-8c98-44cd-83ca-31fdacae57e4.sql              | —                                     | —             |
| `send_notification`                       | 20260512213357_15e3dcb3-7cf3-4f6e-9af2-21233a6401d4.sql              | —                                     | 1 arquivo(s)  |
| `set_designs_inbound_updated_at`          | 20261125150000_designs_inbound.sql                                   | —                                     | —             |
| `set_mfa_preferred_method`                | 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql              | —                                     | 1 arquivo(s)  |
| `set_quotes_inbound_updated_at`           | 20260706211719_475beda8-d84e-451f-b5f1-b6f483b8a782.sql              | —                                     | —             |
| `set_sdr_id_on_insert`                    | 20260517131244_419ed71c-170d-4a29-a1b9-66aa785fd0ec.sql              | —                                     | —             |
| `set_updated_at`                          | 20260706215158_5ff9ab03-a44a-40de-a023-912020d1cb3e.sql              | —                                     | —             |
| `settle_performance_bets`                 | 20260512174528_edb98a5b-cb15-451f-928c-7bb53757cd11.sql              | —                                     | —             |
| `setup_sms_mfa`                           | 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql              | —                                     | 1 arquivo(s)  |
| `snapshot_committee_coverage`             | 20260418121800_50392e48-27b4-44b2-a825-26ca2f846981.sql              | —                                     | —             |
| `snapshot_engagement_score`               | 20260417174122_6ffab81c-1745-49c8-9551-aa285faf02f3.sql              | —                                     | —             |
| `snapshot_race_daily`                     | 20260418182126_59dea17a-40da-48e8-9327-fe84ef6d6194.sql              | authenticated                         | —             |
| `soft_delete_record`                      | 20260831130000_harden_public_access_and_privileged_rpcs.sql          | authenticated, service_role           | —             |
| `spin_prize_wheel`                        | 20261215000100_premios_da_roleta_configuraveis.sql                   | authenticated                         | 1 arquivo(s)  |
| `start_of_week`                           | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `sync_battle_score`                       | 20261112140200_activities_soft_delete_apostas_placar.sql             | —                                     | —             |
| `sync_challenge_progress`                 | 20261019153000_lgpd_gamificacao_r2.sql                               | authenticated, service_role           | 3 arquivo(s)  |
| `sync_combo_on_activity`                  | 20261117001000_combo_gamificacao_trigger.sql                         | —                                     | —             |
| `sync_performance_bets`                   | 20261112140200_activities_soft_delete_apostas_placar.sql             | —                                     | —             |
| `sync_product_stock_from_log`             | 20261215143417_g4_preco_estoque_experimentos_cadencia.sql            | —                                     | —             |
| `sync_quote_from_webhook`                 | 20261219200000_consolida_rebaixamento_cotacao_expirada.sql           | service_role                          | —             |
| `sync_quote_to_sale_status`               | 20261219580000_quote_sync_usa_maquina_de_estados.sql                 | —                                     | —             |
| `sync_sales_statuses`                     | 20260513192524_0d483376-feda-4a3b-8407-4904a6a0b6d1.sql              | —                                     | —             |
| `sync_territory_ownership`                | 20261208541000_territorio_fonte_unica.sql                            | —                                     | —             |
| `sync_total_xp`                           | 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql              | —                                     | —             |
| `sync_weekly_xp`                          | 20260513192524_0d483376-feda-4a3b-8407-4904a6a0b6d1.sql              | —                                     | —             |
| `tg_auto_assign_lead_on_sale`             | 20261202090000_roteamento_de_lead_dispara_na_venda.sql               | —                                     | —             |
| `tg_credit_enqueue_from_order`            | 20261128130000_analise_credito_primeira_venda.sql                    | —                                     | —             |
| `tg_order_marca_primeira_venda`           | 20261128130000_analise_credito_primeira_venda.sql                    | —                                     | —             |
| `tg_sales_outbox_from_order`              | 20261219100000_sales_outbox_payload_contrato_finance.sql             | —                                     | —             |
| `tg_sales_outbox_touch_updated_at`        | 20261211120000_sales_outbox_para_finance.sql                         | —                                     | —             |
| `tg_supply_enqueue_from_order_item`       | 20261128130000_analise_credito_primeira_venda.sql                    | —                                     | —             |
| `tg_webhook_outbox_from_approval`         | 20261208530000_webhook_outbox_generico.sql                           | —                                     | —             |
| `tg_webhook_outbox_from_client`           | 20261208530000_webhook_outbox_generico.sql                           | —                                     | —             |
| `tg_webhook_outbox_from_sale`             | 20261208530000_webhook_outbox_generico.sql                           | —                                     | —             |
| `tg_webhook_outbox_from_task`             | 20261208530000_webhook_outbox_generico.sql                           | —                                     | —             |
| `tg_webhook_outbox_touch_updated_at`      | 20261208530000_webhook_outbox_generico.sql                           | —                                     | —             |
| `tg_winloss_enqueue_from_sale`            | 20261201234500_winloss_webhook_outbox.sql                            | —                                     | —             |
| `tg_winloss_outbox_touch_updated_at`      | 20261201234500_winloss_webhook_outbox.sql                            | —                                     | —             |
| `to`                                      | 20260511203112_2dd0b918-e14b-411d-bfd7-1c4018d0432d.sql              | authenticated, service_role           | —             |
| `toggle_workflow_active`                  | 20260416200128_9a349ada-690b-440b-b745-6f94b7e4160e.sql              | —                                     | 2 arquivo(s)  |
| `touch_winloss_alert_settings`            | 20260422163009_2c772f27-0fbe-4eaa-a764-e0a4d67a0837.sql              | —                                     | —             |
| `track_bulk_draft_recovery`               | 20260802150910_dbc250ba-8d86-47fb-8b72-f7ce31d58576.sql              | —                                     | —             |
| `track_deal_health_change`                | 20260417233223_364fa3d6-8e4f-4f76-8e5c-071358f29020.sql              | —                                     | —             |
| `transition_commission_status`            | 20261001213000_status_transitions_state_machine.sql                  | authenticated, service_role           | 1 arquivo(s)  |
| `transition_sale_status`                  | 20261002020100_transition_sale_status_closer_owner.sql               | authenticated, service_role           | 4 arquivo(s)  |
| `trg_activities_auto_pause_sequences`     | 20260417110613_75829d1b-cd98-4ce9-b51b-2c0ba819bf43.sql              | —                                     | —             |
| `trg_award_sale_xp`                       | 20261201200000_credita_xp_de_venda_no_servidor.sql                   | —                                     | —             |
| `trg_deal_stage_history`                  | 20261018200000_fix_stage_history_views_e_forecast_category.sql       | —                                     | —             |
| `trg_invalidate_forecast_narrative_cache` | 20260712232606_1587a3f1-2450-4a43-acc5-c7d6b47ad17b.sql              | —                                     | —             |
| `trg_process_email_tracking_event`        | 20260513192524_0d483376-feda-4a3b-8407-4904a6a0b6d1.sql              | —                                     | —             |
| `trg_recompute_engagement`                | 20260417105640_f90fe72d-ce4d-4999-9ab0-239b02795e32.sql              | —                                     | —             |
| `trg_recording_generate_coaching`         | 20261117070000_reconcilia_objetos_orfaos_producao.sql                | —                                     | —             |
| `trg_refresh_ranking_on_sale`             | 20261005200000_trg_refresh_ranking_security_definer.sql              | —                                     | —             |
| `trg_sales_stamp_closed_at`               | 20261201103000_backfill_closed_at_e_race_leaderboard_deal_status.sql | —                                     | —             |
| `trigger_auto_coaching_on_recording`      | 20261117070000_reconcilia_objetos_orfaos_producao.sql                | —                                     | —             |
| `trigger_campaign_health_alert`           | 20261001160000_centralize_internal_edge_calls.sql                    | service_role                          | —             |
| `trigger_detect_client_churn_alerts`      | 20260831163000_secure_churn_and_task_crons.sql                       | service_role                          | —             |
| `trigger_generate_urgent_client_tasks`    | 20260831163000_secure_churn_and_task_crons.sql                       | service_role                          | —             |
| `trigger_internal_edge_job`               | 20261219310000_restaura_retry_do_trigger_internal_edge_job.sql       | service_role                          | —             |
| `trigger_recalculate_deal_health`         | 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql              | —                                     | —             |
| `trigger_refresh_monthly_summary`         | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `trigger_update_performance_bets`         | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `trigger_update_territories`              | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `try_edge_job_lock`                       | 20261027120100_edge_job_lock_lease.sql                               | service_role                          | —             |
| `unlock_race_item`                        | 20260904190000_fix_unlock_race_item_missing_arena_user_stats.sql     | —                                     | 1 arquivo(s)  |
| `update_2fa_updated_at`                   | 20260105000001_2fa_system.sql                                        | —                                     | —             |
| `update_call_recording_diarization`       | 20260417120210_00a66fee-a4de-44a1-97ab-db5926583629.sql              | —                                     | —             |
| `update_call_recording_summary`           | 20260417122626_dc9224cc-f218-47fe-8306-93dcad7150f4.sql              | —                                     | —             |
| `update_call_recording_transcript`        | 20260417115509_514f0fe4-af62-4b72-aec8-3ce37b4ed9ac.sql              | —                                     | —             |
| `update_call_recording_tsv`               | 20260417193322_744fd297-7c0e-4c6d-8ce7-79fb68e00dca.sql              | —                                     | —             |
| `update_client_ltv_on_sale`               | 20260513191959_5056e64f-3123-42f4-b84c-03035d301fa5.sql              | —                                     | —             |
| `update_client_portfolio_status`          | 20260827000001_harden_webhooks_portfolio_and_idempotency.sql         | authenticated                         | 2 arquivo(s)  |
| `update_client_score`                     | 20260105000005_stored_procedures.sql                                 | —                                     | —             |
| `update_client_total_value`               | 20260513192524_0d483376-feda-4a3b-8407-4904a6a0b6d1.sql              | —                                     | —             |
| `update_lead_score`                       | 20261216030000_g3_pipeline_vendas_rpcs_e_politicas.sql               | authenticated, service_role           | 1 arquivo(s)  |
| `update_own_profile`                      | 20260317230752_59f7cd10-885e-4b37-8df8-d05cf8731a58.sql              | —                                     | 1 arquivo(s)  |
| `update_own_sale`                         | 20260412115357_dcf9ab46-7f4b-484f-bf6f-7a87bcbc40f7.sql              | —                                     | 1 arquivo(s)  |
| `update_performance_bet_progress`         | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `update_product_stock`                    | 20261209020000_estoque_merge_e_comissao.sql                          | —                                     | —             |
| `update_saved_filters_updated_at`         | 20241231000000_saved_filters.sql                                     | —                                     | —             |
| `update_territory_conquests`              | 20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql              | —                                     | —             |
| `update_updated_at_column`                | 20260513191959_5056e64f-3123-42f4-b84c-03035d301fa5.sql              | —                                     | —             |
| `update_user_mfa_settings`                | 20261216120000_endurece_funcoes_totp_legadas.sql                     | —                                     | —             |
| `upsert_client_from_quote`                | 20261001190000_dedupe_unique_constraints.sql                         | service_role                          | —             |
| `upsert_semantic_entry`                   | 20260417123624_68ec9996-f000-46cf-958d-418554185750.sql              | —                                     | —             |
| `user_owns_engagement_contact`            | 20260417105640_f90fe72d-ce4d-4999-9ab0-239b02795e32.sql              | —                                     | —             |
| `user_owns_sequence_step`                 | 20260417004724_5b69c678-9bcb-4757-afa3-c7f08a0bd49c.sql              | —                                     | —             |
| `validate_api_token`                      | 20260330135126_2e3c42f1-5cc7-4566-8e0b-2196a312249f.sql              | —                                     | —             |
| `validate_mood_value`                     | 20260402110711_bc8566d0-e7aa-476b-870c-7d517defb199.sql              | —                                     | —             |
| `validate_race_event`                     | 20260419145440_18e5089e-576c-497e-8cb9-3fce68746a1b.sql              | —                                     | —             |
| `validate_session`                        | 20251231120846_562120aa-f001-412e-8054-805485a4cfb6.sql              | —                                     | 1 arquivo(s)  |
| `verify_and_enable_sms`                   | 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql              | —                                     | 1 arquivo(s)  |
| `verify_and_enable_totp`                  | 20260402114944_69ceffa7-70a2-44d1-9c6d-ba4872fdbc77.sql              | —                                     | —             |
| `verify_mfa_code`                         | 20260402114944_69ceffa7-70a2-44d1-9c6d-ba4872fdbc77.sql              | —                                     | 1 arquivo(s)  |
| `verify_reauth_request`                   | 20261001203400_reauth_stepup_hardening.sql                           | authenticated                         | 1 arquivo(s)  |
| `win_rate_breakdown`                      | 20261027120000_sales_status_canonizacao_rpcs.sql                     | —                                     | —             |

### RPCs chamadas no front sem definição encontrada nas migrations

Nenhuma.
