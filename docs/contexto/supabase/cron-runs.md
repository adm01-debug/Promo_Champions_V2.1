# Cron — execuções recentes

Últimas 3 por job (7 dias). Definições em `cron.md`.


## 1 · weekly-league-reset

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 00:00:00 | succeeded | 0.02 | 1 row |


## 3 · purge-webhook-inbound-dedupe-30d

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:00:00 | succeeded | 0.02 | DELETE 0 |
| 2026-12-03 03:00:00 | succeeded | 0.02 | DELETE 0 |
| 2026-12-02 03:00:00 | succeeded | 0.04 | DELETE 0 |


## 4 · purge-quote-sync-inbound-log-30d

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:15:00 | succeeded | 0.03 | DELETE 0 |
| 2026-12-03 03:15:00 | succeeded | 0.06 | DELETE 1 |
| 2026-12-02 03:15:00 | succeeded | 0.05 | DELETE 0 |


## 6 · cleanup-webhook-dedupe

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 06:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-04 00:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-03 18:00:00 | succeeded | 0.13 | 1 row |


## 7 · cleanup-stale-logs-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:15:00 | succeeded | 0.11 | 9 rows |
| 2026-12-03 03:15:00 | succeeded | 0.06 | 9 rows |
| 2026-12-02 03:15:00 | succeeded | 0.06 | 9 rows |


## 8 · purge-telemetry-retention-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:30:00 | succeeded | 0.03 | 3 rows |
| 2026-12-03 03:30:00 | succeeded | 0.08 | 3 rows |
| 2026-12-02 03:30:00 | succeeded | 0.03 | 3 rows |


## 9 · reset-pg-stat-statements-weekly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 04:00:00 | succeeded | 0.01 | 1 row |


## 10 · enforce-telemetry-retention-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:30:00 | succeeded | 0.08 | 1 row |
| 2026-12-03 03:30:00 | succeeded | 0.12 | 1 row |
| 2026-12-02 03:30:00 | succeeded | 0.07 | 1 row |


## 11 · gc-call-recording-ingest-jobs

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:15:00 | succeeded | 0.02 | 1 row |
| 2026-12-03 03:15:00 | succeeded | 0.03 | 1 row |
| 2026-12-02 03:15:00 | succeeded | 0.04 | 1 row |


## 12 · campaign-health-alert-30min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:30:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 10:30:00 | succeeded | 0.03 | 1 row |


## 13 · capture-rollback-snapshot-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:30:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 11:25:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:20:00 | succeeded | 0.02 | 1 row |


## 14 · purge-rollback-snapshots-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:20:00 | succeeded | 0.03 | 1 row |
| 2026-12-03 03:20:00 | succeeded | 0.03 | 1 row |
| 2026-12-02 03:20:00 | succeeded | 0.03 | 1 row |


## 15 · purge_old_telemetry_daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:15:00 | succeeded | 0.13 | 15 rows |
| 2026-12-03 03:15:00 | succeeded | 0.09 | 15 rows |
| 2026-12-02 03:15:00 | succeeded | 0.15 | 15 rows |


## 16 · detect_slow_queries_hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:20:00 | succeeded | 0.09 | 1 row |
| 2026-12-04 10:20:00 | succeeded | 0.10 | 1 row |
| 2026-12-04 09:20:00 | succeeded | 0.11 | 1 row |


## 17 · detect-stalled-cron-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:30:00 | succeeded | 0.09 | 1 row |
| 2026-12-04 11:15:00 | succeeded | 0.07 | 1 row |
| 2026-12-04 11:00:00 | succeeded | 0.06 | 1 row |


## 21 · deal-risk-digest-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:00:00 | succeeded | 0.01 | 1 row |
| 2026-12-03 11:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-02 11:00:00 | succeeded | 0.02 | 1 row |


## 26 · email-bulk-retry-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:31:00 | succeeded | 0.01 | 1 row |
| 2026-12-04 11:16:00 | succeeded | 0.01 | 1 row |
| 2026-12-04 11:01:00 | succeeded | 0.02 | 1 row |


## 29 · auto-task-queue-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:00:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 10:00:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 09:00:00 | succeeded | 0.03 | 1 row |


## 30 · detect-client-churn-alerts-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:15:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 10:15:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 09:15:00 | succeeded | 0.02 | 1 row |


## 36 · notify-v4-quote-status-every-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:31:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:26:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 11:21:00 | succeeded | 0.02 | 1 row |


## 37 · check-v4-callback-alerts-every-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:32:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:27:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:22:00 | succeeded | 0.03 | 1 row |


## 38 · cron-failure-alerter-10min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:30:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:20:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:10:00 | succeeded | 0.06 | 1 row |


## 39 · process-call-recording-ingest-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:34:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:33:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:32:00 | succeeded | 0.03 | 1 row |


## 40 · edge-retry-threshold-alert-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:32:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 11:17:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:02:00 | succeeded | 0.04 | 1 row |


## 41 · wal-health-alert-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:33:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:28:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:23:00 | succeeded | 0.02 | 1 row |


## 42 · winloss-webhook-health-monitor-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:33:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:18:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:03:00 | succeeded | 0.03 | 1 row |


## 44 · webvitals-regression-alert-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:15:00 | succeeded | 0.03 | 1 row |
| 2026-12-03 11:15:00 | succeeded | 0.04 | 1 row |
| 2026-12-02 11:15:00 | succeeded | 0.02 | 1 row |


## 45 · data-retention-purge-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:45:00 | succeeded | 0.17 | 1 row |
| 2026-12-03 03:45:00 | succeeded | 0.27 | 1 row |
| 2026-12-02 03:45:00 | succeeded | 0.15 | 1 row |


## 46 · rotate-daily-challenges-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:10:00 | succeeded | 0.04 | 1 row |
| 2026-12-03 03:10:00 | succeeded | 0.03 | 1 row |
| 2026-12-02 03:10:00 | succeeded | 0.03 | 1 row |


## 47 · weekly-matchmaking

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 00:01:00 | succeeded | 0.05 | 1 row |


## 48 · bitrix24-sync-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:17:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 10:17:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 09:17:00 | succeeded | 0.07 | 1 row |


## 49 · weekly-matchups-resolution

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-11-30 00:05:00 | succeeded | 0.03 | 1 row |


## 76 · challenge-progress-sync

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 03:15:00 | succeeded | 0.13 | 1 row |
| 2026-12-03 03:15:00 | succeeded | 0.15 | 1 row |
| 2026-12-02 03:15:00 | succeeded | 0.19 | 1 row |


## 77 · sequence-runner-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:34:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:29:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:24:00 | succeeded | 0.04 | 1 row |


## 78 · process-cadence-tasks-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:30:00 | succeeded | 0.05 | 1 row |
| 2026-12-04 11:25:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:20:00 | succeeded | 0.04 | 1 row |


## 79 · process-scheduled-sends-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:34:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:19:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:04:00 | succeeded | 0.03 | 1 row |


## 80 · check-quote-expiration-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 08:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-03 08:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-02 08:00:00 | succeeded | 0.05 | 1 row |


## 81 · check-lead-sla-15min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:20:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:05:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 10:50:00 | succeeded | 0.02 | 1 row |


## 82 · sdr-consecutive-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:00:00 | succeeded | 0.05 | 1 row |
| 2026-12-03 11:00:00 | succeeded | 0.01 | 1 row |
| 2026-12-02 11:00:00 | succeeded | 0.04 | 1 row |


## 83 · activity-goal-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-03 18:00:00 | succeeded | 0.21 | 1 row |
| 2026-12-02 18:00:00 | succeeded | 0.06 | 1 row |
| 2026-12-01 18:00:00 | succeeded | 0.03 | 1 row |


## 84 · challenge-expiration-alerts-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-03 12:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-02 12:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-01 12:00:00 | succeeded | 0.06 | 1 row |


## 85 · send-alert-notifications-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:32:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 11:27:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:22:00 | succeeded | 0.03 | 1 row |


## 86 · auto-reassign-inactive-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 09:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-03 09:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-02 09:00:00 | succeeded | 0.04 | 1 row |


## 87 · access-denied-alerts-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 10:00:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 09:00:00 | succeeded | 0.04 | 1 row |


## 88 · scheduled-reports-runner-hourly

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:10:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 10:10:00 | succeeded | 0.05 | 1 row |
| 2026-12-04 09:10:00 | succeeded | 0.08 | 1 row |


## 95 · semantic-reindex-daily

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 05:00:00 | succeeded | 0.07 | 1 row |
| 2026-12-03 05:00:00 | succeeded | 0.03 | 1 row |
| 2026-12-02 05:00:00 | succeeded | 0.05 | 1 row |


## 98 · retry-pending-internal-edge-jobs-2min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:34:00 | succeeded | 0.05 | 1 row |
| 2026-12-04 11:32:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 11:30:00 | succeeded | 0.06 | 1 row |


## 125 · supply-dispatch-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:34:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:33:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:32:00 | succeeded | 0.03 | 1 row |


## 126 · credit-dispatch-1min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:34:00 | succeeded | 0.04 | 1 row |
| 2026-12-04 11:33:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:32:00 | succeeded | 0.03 | 1 row |


## 127 · winloss-webhook-drain-5min

| início (UTC) | status | duração (s) | mensagem |
|---|---|---|---|
| 2026-12-04 11:31:00 | succeeded | 0.02 | 1 row |
| 2026-12-04 11:26:00 | succeeded | 0.03 | 1 row |
| 2026-12-04 11:21:00 | succeeded | 0.02 | 1 row |
