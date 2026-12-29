# Cron — execuções recentes

Últimas 3 por job (7 dias). Definições em `cron.md`.


## 1 · weekly-league-reset

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-28 00:00:00 | failed | 0.03 | ERROR:  Not authorized: apenas admin ou gestor pode resetar as ligas CONTEXT:  PL/pgSQL function process_weekly_league_reset() line 15 at RAISE  |


## 6 · cleanup-webhook-dedupe

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 18:00:00 | succeeded | 0.08 | 1 row |
| 2026-12-29 12:00:00 | succeeded | 0.17 | 1 row |
| 2026-12-29 06:00:00 | succeeded | 0.11 | 1 row |


## 7 · cleanup-stale-logs-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-25 03:15:00 | succeeded | 0.26 | 9 rows |
| 2026-12-24 03:15:00 | succeeded | 0.11 | 9 rows |
| 2026-12-23 03:15:00 | succeeded | 0.10 | 9 rows |


## 8 · purge-telemetry-retention-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-25 03:30:00 | succeeded | 0.12 | 3 rows |
| 2026-12-24 03:30:00 | succeeded | 0.22 | 3 rows |
| 2026-12-23 03:30:00 | succeeded | 0.10 | 3 rows |


## 9 · reset-pg-stat-statements-weekly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-28 04:00:00 | succeeded | 0.05 | 1 row |


## 11 · gc-call-recording-ingest-jobs

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-25 03:15:00 | succeeded | 0.10 | 1 row |
| 2026-12-24 03:15:00 | succeeded | 0.04 | 1 row |
| 2026-12-23 03:15:00 | succeeded | 0.05 | 1 row |


## 12 · campaign-health-alert-30min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.09 | 1 row |
| 2026-12-29 20:30:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 20:00:00 | succeeded | 0.04 | 1 row |


## 13 · capture-rollback-snapshot-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.08 | 1 row |
| 2026-12-29 21:05:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 21:00:00 | succeeded | 0.02 | 1 row |


## 14 · purge-rollback-snapshots-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-25 03:20:00 | succeeded | 0.06 | 1 row |
| 2026-12-24 03:20:00 | succeeded | 0.13 | 1 row |
| 2026-12-23 03:20:00 | succeeded | 0.04 | 1 row |


## 15 · purge_old_telemetry_daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-25 03:15:00 | succeeded | 0.17 | 8 rows |
| 2026-12-24 03:15:00 | succeeded | 0.18 | 12 rows |
| 2026-12-23 03:15:00 | succeeded | 0.14 | 12 rows |


## 16 · detect_slow_queries_hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 20:20:00 | succeeded | 0.14 | 1 row |
| 2026-12-29 19:20:00 | succeeded | 0.15 | 1 row |
| 2026-12-29 18:20:00 | succeeded | 0.10 | 1 row |


## 17 · detect-stalled-cron-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.27 | 1 row |
| 2026-12-29 20:45:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 20:30:00 | succeeded | 0.17 | 1 row |


## 29 · auto-task-queue-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 19:00:00 | succeeded | 0.04 | 1 row |


## 30 · detect-client-churn-alerts-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 20:15:00 | succeeded | 0.09 | 1 row |
| 2026-12-29 19:15:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 18:15:00 | succeeded | 0.05 | 1 row |


## 36 · notify-v4-quote-status-every-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:11:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:06:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:01:00 | succeeded | 0.03 | 1 row |


## 37 · check-v4-callback-alerts-every-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:07:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 21:02:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:57:00 | succeeded | 0.05 | 1 row |


## 38 · cron-failure-alerter-10min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 21:00:00 | succeeded | 0.11 | 1 row |
| 2026-12-29 20:50:00 | succeeded | 0.04 | 1 row |


## 39 · process-call-recording-ingest-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:11:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 21:10:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 21:09:00 | succeeded | 0.03 | 1 row |


## 40 · edge-retry-threshold-alert-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:02:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:47:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:32:00 | succeeded | 0.03 | 1 row |


## 41 · wal-health-alert-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:08:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 21:03:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 20:58:00 | succeeded | 0.04 | 1 row |


## 42 · winloss-webhook-health-monitor-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:03:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:48:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:33:00 | succeeded | 0.03 | 1 row |


## 44 · webvitals-regression-alert-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 11:15:00 | succeeded | 0.07 | 1 row |
| 2026-12-28 11:15:00 | succeeded | 0.06 | 1 row |
| 2026-12-27 11:15:00 | succeeded | 0.05 | 1 row |


## 46 · rotate-daily-challenges-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 03:10:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 03:10:00 | succeeded | 0.06 | 1 row |
| 2026-12-27 03:10:00 | succeeded | 0.04 | 1 row |


## 47 · weekly-matchmaking

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-28 00:01:00 | succeeded | 0.06 | 1 row |


## 49 · weekly-matchups-resolution

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-28 00:05:00 | succeeded | 0.07 | 1 row |


## 76 · challenge-progress-sync

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 03:15:00 | succeeded | 0.22 | 1 row |
| 2026-12-28 03:15:00 | succeeded | 0.25 | 1 row |
| 2026-12-27 03:15:00 | succeeded | 0.13 | 1 row |


## 77 · sequence-runner-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:09:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 21:04:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:59:00 | succeeded | 0.03 | 1 row |


## 78 · process-cadence-tasks-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 21:05:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 21:00:00 | succeeded | 0.12 | 1 row |


## 79 · process-scheduled-sends-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:04:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:49:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:34:00 | succeeded | 0.04 | 1 row |


## 80 · check-quote-expiration-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 08:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 08:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 08:00:00 | succeeded | 0.07 | 1 row |


## 81 · check-lead-sla-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:05:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:50:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:35:00 | succeeded | 0.05 | 1 row |


## 82 · sdr-consecutive-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 11:00:00 | succeeded | 0.08 | 1 row |
| 2026-12-28 11:00:00 | succeeded | 0.06 | 1 row |
| 2026-12-27 11:00:00 | succeeded | 0.07 | 1 row |


## 83 · activity-goal-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 18:00:00 | succeeded | 0.06 | 1 row |
| 2026-12-28 18:00:00 | succeeded | 0.02 | 1 row |
| 2026-12-27 18:00:00 | succeeded | 0.07 | 1 row |


## 84 · challenge-expiration-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 12:00:00 | succeeded | 0.12 | 1 row |
| 2026-12-28 12:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-27 12:00:00 | succeeded | 0.12 | 1 row |


## 85 · send-alert-notifications-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:07:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:02:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:57:00 | succeeded | 0.04 | 1 row |


## 86 · auto-reassign-inactive-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 09:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 09:00:00 | succeeded | 0.09 | 1 row |
| 2026-12-27 09:00:00 | succeeded | 0.05 | 1 row |


## 87 · access-denied-alerts-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.12 | 1 row |
| 2026-12-29 20:00:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 19:00:00 | succeeded | 0.02 | 1 row |


## 88 · scheduled-reports-runner-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 20:10:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 19:10:00 | succeeded | 0.06 | 1 row |


## 95 · semantic-reindex-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 05:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-28 05:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 05:00:00 | succeeded | 0.02 | 1 row |


## 125 · supply-dispatch-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:11:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 21:10:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 21:09:00 | succeeded | 0.03 | 1 row |


## 126 · credit-dispatch-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:11:00 | succeeded | 0.01 | 1 row |
| 2026-12-29 21:10:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 21:09:00 | succeeded | 0.04 | 1 row |


## 127 · winloss-webhook-drain-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:11:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:06:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:56:00 | succeeded | 0.03 | 1 row |


## 250 · deal-risk-digest-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 11:00:00 | succeeded | 0.15 | 1 row |
| 2026-12-28 11:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-27 11:00:00 | succeeded | 0.07 | 1 row |


## 251 · email-bulk-retry-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:01:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:46:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 20:31:00 | succeeded | 0.03 | 1 row |


## 253 · qbr-scheduler-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 06:15:00 | succeeded | 0.09 | 1 row |
| 2026-12-28 06:15:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 06:15:00 | succeeded | 0.03 | 1 row |


## 254 · qbr-generator-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 06:30:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 06:30:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 06:30:00 | succeeded | 0.08 | 1 row |


## 255 · compute-forecast-accuracy-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 06:45:00 | succeeded | 0.03 | 1 row |
| 2026-12-28 06:45:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 06:45:00 | succeeded | 0.04 | 1 row |


## 256 · generate-executive-briefing-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-27 07:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-26 07:00:00 | succeeded | 0.10 | 1 row |
| 2026-12-25 07:00:00 | succeeded | 0.08 | 1 row |


## 258 · calibrate-win-probability-weekly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-28 04:00:00 | succeeded | 0.05 | 1 row |


## 260 · detect-stuck-deals-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:10:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 19:10:00 | succeeded | 0.04 | 1 row |


## 261 · engagement-score-recompute-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 02:40:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 02:40:00 | succeeded | 0.06 | 1 row |
| 2026-12-27 02:40:00 | succeeded | 0.06 | 1 row |


## 262 · email-engagement-scorer-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 02:50:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 02:50:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 02:50:00 | succeeded | 0.06 | 1 row |


## 263 · send-time-optimizer-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 03:00:00 | succeeded | 0.10 | 1 row |
| 2026-12-28 03:00:00 | succeeded | 0.10 | 1 row |
| 2026-12-27 03:00:00 | succeeded | 0.04 | 1 row |


## 265 · calculate-committee-coverage-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 05:30:00 | succeeded | 0.06 | 1 row |
| 2026-12-28 05:30:00 | succeeded | 0.04 | 1 row |
| 2026-12-27 05:30:00 | succeeded | 0.06 | 1 row |


## 266 · create-stagnant-tasks-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 08:00:00 | succeeded | 0.02 | 1 row |
| 2026-12-28 08:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-27 08:00:00 | succeeded | 0.06 | 1 row |


## 267 · cleanup-expired-narrative-cache-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 20:15:00 | succeeded | 0.15 | 1 row |
| 2026-12-29 19:15:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 18:15:00 | succeeded | 0.05 | 1 row |


## 268 · slo-burn-rate-check-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.17 | 1 row |
| 2026-12-29 20:45:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 20:30:00 | succeeded | 0.10 | 1 row |


## 270 · webhook-outbox-drain-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:07:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:57:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 20:52:00 | succeeded | 0.04 | 1 row |


## 271 · expansion-detector-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 06:20:00 | succeeded | 0.06 | 1 row |
| 2026-12-28 06:20:00 | succeeded | 0.06 | 1 row |
| 2026-12-27 06:20:00 | succeeded | 0.07 | 1 row |


## 272 · helpdesk-sync-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 06:35:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 06:35:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 06:35:00 | succeeded | 0.06 | 1 row |


## 273 · renewal-automation-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 06:50:00 | succeeded | 0.04 | 1 row |
| 2026-12-28 06:50:00 | succeeded | 0.04 | 1 row |
| 2026-12-27 06:50:00 | succeeded | 0.04 | 1 row |


## 275 · analyze-win-loss-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 04:40:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 04:40:00 | succeeded | 0.03 | 1 row |
| 2026-12-27 04:40:00 | succeeded | 0.06 | 1 row |


## 276 · mine-win-loss-patterns-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 05:40:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 05:40:00 | succeeded | 0.04 | 1 row |
| 2026-12-27 05:40:00 | succeeded | 0.06 | 1 row |


## 283 · capture-salesperson-telemetry-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 02:50:00 | succeeded | 0.12 | 1 row |
| 2026-12-28 02:50:00 | succeeded | 0.13 | 1 row |
| 2026-12-27 02:50:00 | succeeded | 0.09 | 1 row |


## 284 · refresh-cadence-advanced-stats-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 02:55:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 02:55:00 | succeeded | 0.03 | 1 row |
| 2026-12-27 02:55:00 | succeeded | 0.06 | 1 row |


## 286 · recompute-stage-baselines-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 04:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-28 04:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-27 04:00:00 | succeeded | 0.08 | 1 row |


## 288 · snapshot-forecast-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 20:15:00 | succeeded | 0.08 | 1 row |
| 2026-12-29 19:15:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 18:15:00 | succeeded | 0.06 | 1 row |


## 289 · winloss-webhook-dispatcher-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-27 14:22:00 | succeeded | 0.04 | 1 row |
| 2026-12-27 14:17:00 | succeeded | 0.04 | 1 row |
| 2026-12-27 14:12:00 | succeeded | 0.03 | 1 row |


## 291 · retry-pending-internal-edge-jobs-2min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 21:08:00 | succeeded | 0.06 | 1 row |
| 2026-12-29 21:06:00 | succeeded | 0.07 | 1 row |


## 292 · webhook-deliveries-reenvio

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 21:05:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:00:00 | succeeded | 0.04 | 1 row |


## 293 · error-log-alerter-10min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 21:00:00 | succeeded | 0.13 | 1 row |
| 2026-12-29 20:50:00 | succeeded | 0.05 | 1 row |


## 294 · csp-reports-purge-diario

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-25 04:20:00 | succeeded | 0.07 | 1 row |
| 2026-12-24 04:20:00 | succeeded | 0.05 | 1 row |
| 2026-12-23 04:20:00 | succeeded | 0.03 | 1 row |


## 302 · sales-dispatch-outbox-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:09:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 21:04:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 20:59:00 | succeeded | 0.03 | 1 row |


## 305 · sales-dispatch-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:11:00 | succeeded | 0.04 | 1 row |
| 2026-12-29 21:10:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 21:09:00 | succeeded | 0.03 | 1 row |


## 306 · comissao_provisoria_vira_firme

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 08:10:00 | succeeded | 0.06 | 1 row |
| 2026-12-28 08:10:00 | succeeded | 0.11 | 1 row |
| 2026-12-27 08:10:00 | succeeded | 0.12 | 1 row |


## 309 · refresh-product-usage-summary-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 05:37:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 05:37:00 | succeeded | 0.05 | 1 row |
| 2026-12-27 05:37:00 | succeeded | 0.03 | 1 row |


## 311 · run-integration-autotests-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:05:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:00:00 | succeeded | 0.12 | 1 row |


## 312 · eventos-despachante-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:11:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 21:10:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 21:09:00 | succeeded | 0.03 | 1 row |


## 314 · expire-pending-approval-requests

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-29 20:45:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 20:30:00 | succeeded | 0.04 | 1 row |


## 315 · follow-up-rotina-diaria

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 11:20:00 | succeeded | 0.05 | 1 row |
| 2026-12-28 11:20:00 | succeeded | 0.03 | 1 row |
| 2026-12-27 11:20:00 | succeeded | 0.08 | 1 row |


## 316 · conceder-badges-ranking-mensal

_nenhum_


## 317 · alteracao-pedido-cobrar-30min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.08 | 1 row |
| 2026-12-29 20:30:00 | succeeded | 0.05 | 1 row |
| 2026-12-29 20:00:00 | succeeded | 0.04 | 1 row |


## 318 · pedido-formalizado-pendentes-30min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.24 | 1 row |
| 2026-12-29 20:30:00 | succeeded | 0.09 | 1 row |
| 2026-12-29 20:00:00 | succeeded | 0.05 | 1 row |


## 319 · acesso-dp-aplicar-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:07:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 20:52:00 | succeeded | 0.02 | 1 row |
| 2026-12-29 20:37:00 | succeeded | 0.03 | 1 row |


## 320 · eventos-republicar-sem-destino

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:10:00 | succeeded | 0.03 | 1 row |
| 2026-12-29 21:00:00 | succeeded | 0.11 | 1 row |
| 2026-12-29 20:50:00 | succeeded | 0.06 | 1 row |


## 321 · lembrete-aprovacao-30min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-29 21:00:00 | succeeded | 0.18 | 1 row |
| 2026-12-29 20:30:00 | succeeded | 0.16 | 1 row |
| 2026-12-29 20:00:00 | succeeded | 0.13 | 1 row |
