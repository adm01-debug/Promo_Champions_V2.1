# Cron — execuções recentes

Últimas 3 por job (7 dias). Definições em `cron.md`.


## 1 · weekly-league-reset

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 00:00:00 | succeeded | 0.02 | 1 row |


## 3 · purge-webhook-inbound-dedupe-30d

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:00:00 | succeeded | 0.06 | DELETE 0 |
| 2026-12-04 03:00:00 | succeeded | 0.02 | DELETE 0 |
| 2026-12-03 03:00:00 | succeeded | 0.02 | DELETE 0 |


## 4 · purge-quote-sync-inbound-log-30d

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:15:00 | succeeded | 0.02 | DELETE 28 |
| 2026-12-04 03:15:00 | succeeded | 0.03 | DELETE 0 |
| 2026-12-03 03:15:00 | succeeded | 0.06 | DELETE 1 |


## 6 · cleanup-webhook-dedupe

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 06:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-05 00:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-04 18:00:00 | succeeded | 0.05 | 1 row |


## 7 · cleanup-stale-logs-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:15:00 | succeeded | 0.06 | 9 rows |
| 2026-12-04 03:15:00 | succeeded | 0.11 | 9 rows |
| 2026-12-03 03:15:00 | succeeded | 0.06 | 9 rows |


## 8 · purge-telemetry-retention-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:30:00 | succeeded | 0.26 | 3 rows |
| 2026-12-04 03:30:00 | succeeded | 0.03 | 3 rows |
| 2026-12-03 03:30:00 | succeeded | 0.08 | 3 rows |


## 9 · reset-pg-stat-statements-weekly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 04:00:00 | succeeded | 0.01 | 1 row |


## 10 · enforce-telemetry-retention-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:30:00 | succeeded | 0.24 | 1 row |
| 2026-12-04 03:30:00 | succeeded | 0.08 | 1 row |
| 2026-12-03 03:30:00 | succeeded | 0.12 | 1 row |


## 11 · gc-call-recording-ingest-jobs

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:15:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 03:15:00 | succeeded | 0.02 | 1 row |
| 2026-12-03 03:15:00 | succeeded | 0.03 | 1 row |


## 12 · campaign-health-alert-30min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:30:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-05 10:30:00 | succeeded | 0.04 | 1 row |


## 13 · capture-rollback-snapshot-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:40:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:35:00 | succeeded | 0.02 | 1 row |


## 14 · purge-rollback-snapshots-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:20:00 | succeeded | 0.08 | 1 row |
| 2026-12-04 03:20:00 | succeeded | 0.03 | 1 row |
| 2026-12-03 03:20:00 | succeeded | 0.03 | 1 row |


## 15 · purge_old_telemetry_daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:15:00 | succeeded | 0.05 | 15 rows |
| 2026-12-04 03:15:00 | succeeded | 0.13 | 15 rows |
| 2026-12-03 03:15:00 | succeeded | 0.09 | 15 rows |


## 16 · detect_slow_queries_hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:20:00 | succeeded | 0.08 | 1 row |
| 2026-12-05 10:20:00 | succeeded | 0.08 | 1 row |
| 2026-12-05 09:20:00 | succeeded | 0.09 | 1 row |


## 17 · detect-stalled-cron-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | succeeded | 0.07 | 1 row |
| 2026-12-05 11:30:00 | succeeded | 0.04 | 1 row |
| 2026-12-05 11:15:00 | succeeded | 0.07 | 1 row |


## 29 · auto-task-queue-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-05 10:00:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 09:00:00 | succeeded | 0.02 | 1 row |


## 30 · detect-client-churn-alerts-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:15:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 10:15:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 09:15:00 | succeeded | 0.01 | 1 row |


## 36 · notify-v4-quote-status-every-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:41:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:36:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:31:00 | succeeded | 0.02 | 1 row |


## 37 · check-v4-callback-alerts-every-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:42:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:37:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:32:00 | succeeded | 0.03 | 1 row |


## 38 · cron-failure-alerter-10min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:40:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:30:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:20:00 | succeeded | 0.02 | 1 row |


## 39 · process-call-recording-ingest-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:44:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:43:00 | succeeded | 0.01 | 1 row |


## 40 · edge-retry-threshold-alert-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:32:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:17:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:02:00 | succeeded | 0.03 | 1 row |


## 41 · wal-health-alert-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:43:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:38:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:33:00 | succeeded | 0.02 | 1 row |


## 42 · winloss-webhook-health-monitor-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:33:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:18:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:03:00 | succeeded | 0.01 | 1 row |


## 44 · webvitals-regression-alert-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:15:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:15:00 | succeeded | 0.03 | 1 row |
| 2026-12-03 11:15:00 | succeeded | 0.04 | 1 row |


## 45 · data-retention-purge-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:45:00 | succeeded | 0.17 | 1 row |
| 2026-12-04 03:45:00 | succeeded | 0.17 | 1 row |
| 2026-12-03 03:45:00 | succeeded | 0.27 | 1 row |


## 46 · rotate-daily-challenges-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:10:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 03:10:00 | succeeded | 0.04 | 1 row |
| 2026-12-03 03:10:00 | succeeded | 0.03 | 1 row |


## 47 · weekly-matchmaking

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 00:01:00 | succeeded | 0.05 | 1 row |


## 48 · bitrix24-sync-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:17:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 10:17:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 09:17:00 | succeeded | 0.01 | 1 row |


## 49 · weekly-matchups-resolution

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 00:05:00 | succeeded | 0.03 | 1 row |


## 76 · challenge-progress-sync

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:15:00 | succeeded | 0.08 | 1 row |
| 2026-12-04 03:15:00 | succeeded | 0.13 | 1 row |
| 2026-12-03 03:15:00 | succeeded | 0.15 | 1 row |


## 77 · sequence-runner-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:44:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:39:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:34:00 | succeeded | 0.01 | 1 row |


## 78 · process-cadence-tasks-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:40:00 | succeeded | 0.03 | 1 row |
| 2026-12-05 11:35:00 | succeeded | 0.02 | 1 row |


## 79 · process-scheduled-sends-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:34:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:19:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:04:00 | succeeded | 0.03 | 1 row |


## 80 · check-quote-expiration-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 08:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 08:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-03 08:00:00 | succeeded | 0.03 | 1 row |


## 81 · check-lead-sla-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:35:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:20:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:05:00 | succeeded | 0.01 | 1 row |


## 82 · sdr-consecutive-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-04 11:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-03 11:00:00 | succeeded | 0.01 | 1 row |


## 83 · activity-goal-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 18:00:00 | succeeded | 0.06 | 1 row |
| 2026-12-03 18:00:00 | succeeded | 0.21 | 1 row |
| 2026-12-02 18:00:00 | succeeded | 0.06 | 1 row |


## 84 · challenge-expiration-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 12:00:00 | succeeded | 0.06 | 1 row |
| 2026-12-03 12:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-02 12:00:00 | succeeded | 0.03 | 1 row |


## 85 · send-alert-notifications-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:42:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:37:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:32:00 | succeeded | 0.03 | 1 row |


## 86 · auto-reassign-inactive-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 09:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 09:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-03 09:00:00 | succeeded | 0.03 | 1 row |


## 87 · access-denied-alerts-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-05 10:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-05 09:00:00 | succeeded | 0.02 | 1 row |


## 88 · scheduled-reports-runner-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:10:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 10:10:00 | succeeded | 0.03 | 1 row |
| 2026-12-05 09:10:00 | succeeded | 0.02 | 1 row |


## 95 · semantic-reindex-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 05:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 05:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-03 05:00:00 | succeeded | 0.03 | 1 row |


## 98 · retry-pending-internal-edge-jobs-2min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:44:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:42:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:40:00 | succeeded | 0.02 | 1 row |


## 125 · supply-dispatch-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:44:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:43:00 | failed | 0.00 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 126 · credit-dispatch-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:44:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:43:00 | failed | 0.00 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 127 · winloss-webhook-drain-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:41:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:36:00 | failed | 0.00 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:31:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 250 · deal-risk-digest-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:00:00 | succeeded | 0.03 | 1 row |


## 251 · email-bulk-retry-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:31:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:16:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 11:01:00 | succeeded | 0.01 | 1 row |


## 253 · qbr-scheduler-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 06:15:00 | succeeded | 0.03 | 1 row |


## 254 · qbr-generator-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 06:30:00 | succeeded | 0.05 | 1 row |


## 255 · compute-forecast-accuracy-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 06:45:00 | succeeded | 0.05 | 1 row |


## 256 · generate-executive-briefing-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 07:00:00 | failed | 0.02 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 257 · snapshot-forecast-monthly

_nenhum_


## 258 · calibrate-win-probability-weekly

_nenhum_


## 259 · recompute-stage-baselines-weekly

_nenhum_


## 260 · detect-stuck-deals-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:10:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 10:10:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 09:10:00 | failed | 0.00 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 261 · engagement-score-recompute-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 02:40:00 | succeeded | 0.12 | 1 row |


## 262 · email-engagement-scorer-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 02:50:00 | succeeded | 0.06 | 1 row |


## 263 · send-time-optimizer-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 03:00:00 | succeeded | 0.03 | 1 row |


## 264 · winloss-webhook-dispatcher-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:40:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:35:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 265 · calculate-committee-coverage-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 05:30:00 | succeeded | 0.04 | 1 row |


## 266 · create-stagnant-tasks-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 08:00:00 | failed | 0.02 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 267 · cleanup-expired-narrative-cache-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:15:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 10:15:00 | succeeded | 0.01 | 1 row |
| 2026-12-05 09:15:00 | succeeded | 0.01 | 1 row |


## 268 · slo-burn-rate-check-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:45:00 | succeeded | 0.03 | 1 row |
| 2026-12-05 11:30:00 | succeeded | 0.02 | 1 row |
| 2026-12-05 11:15:00 | succeeded | 0.01 | 1 row |


## 270 · webhook-outbox-drain-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-05 11:42:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:37:00 | failed | 0.01 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |
| 2026-12-05 11:32:00 | failed | 0.00 | ERROR:  internal_edge_job_not_allowed CONTEXT:  PL/pgSQL function trigger_internal_edge_job(text) line 47 at RAISE  |


## 271 · expansion-detector-daily

_nenhum_


## 272 · helpdesk-sync-daily

_nenhum_


## 273 · renewal-automation-daily

_nenhum_


## 274 · qbr-scheduler-weekly

_nenhum_
