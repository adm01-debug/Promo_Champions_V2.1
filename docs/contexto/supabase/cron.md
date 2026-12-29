# Cron (pg_cron)

Horários em UTC. Execuções recentes em `cron-runs.md`.

| id | nome | schedule | ativo | database | usuário | comando |
|---|---|---|---|---|---|---|
| 1 | weekly-league-reset | `0 0 * * 1` | sim | postgres | postgres | `SELECT public.process_weekly_league_reset()` |
| 6 | cleanup-webhook-dedupe | `0 */6 * * *` | sim | postgres | postgres | `SELECT public.fn_cleanup_webhook_dedupe();` |
| 7 | cleanup-stale-logs-daily | `15 3 * * *` | não | postgres | postgres | ` SELECT public.fn_cleanup_stale_logs(90); ` |
| 8 | purge-telemetry-retention-daily | `30 3 * * *` | não | postgres | postgres | `SELECT public.purge_telemetry_retention();` |
| 9 | reset-pg-stat-statements-weekly | `0 4 * * 1` | sim | postgres | postgres | `SELECT public.reset_pg_stat_statements_weekly();` |
| 11 | gc-call-recording-ingest-jobs | `15 3 * * *` | não | postgres | postgres | ` SELECT public.fn_gc_call_recording_ingest_jobs(); ` |
| 12 | campaign-health-alert-30min | `*/30 * * * *` | sim | postgres | postgres | `SELECT public.trigger_campaign_health_alert();` |
| 13 | capture-rollback-snapshot-5min | `0-59/5 * * * *` | sim | postgres | postgres | `SELECT public.admin_capture_rollback_snapshot()` |
| 14 | purge-rollback-snapshots-daily | `20 3 * * *` | não | postgres | postgres | `SELECT public.fn_purge_rollback_snapshots()` |
| 15 | purge_old_telemetry_daily | `15 3 * * *` | não | postgres | postgres | `SELECT public.purge_old_telemetry(90)` |
| 16 | detect_slow_queries_hourly | `20 * * * *` | sim | postgres | postgres | `SELECT public.detect_slow_queries(500, 100)` |
| 17 | detect-stalled-cron-15min | `0-59/15 * * * *` | sim | postgres | postgres | `SELECT public.detect_stalled_cron_jobs()` |
| 29 | auto-task-queue-hourly | `0 * * * *` | sim | postgres | postgres | `SELECT public.trigger_generate_urgent_client_tasks();` |
| 30 | detect-client-churn-alerts-hourly | `15 * * * *` | sim | postgres | postgres | `SELECT public.trigger_detect_client_churn_alerts();` |
| 36 | notify-v4-quote-status-every-5min | `1-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('notify-v4-quote-status');` |
| 37 | check-v4-callback-alerts-every-5min | `2-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('check-v4-callback-alerts');` |
| 38 | cron-failure-alerter-10min | `*/10 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('cron-failure-alerter');` |
| 39 | process-call-recording-ingest-1min | `* * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('process-call-recording-ingest');` |
| 40 | edge-retry-threshold-alert-15min | `2-59/15 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('edge-retry-threshold-alert');` |
| 41 | wal-health-alert-5min | `3-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('wal-health-alert');` |
| 42 | winloss-webhook-health-monitor-15min | `3-59/15 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('winloss-webhook-health-monitor');` |
| 44 | webvitals-regression-alert-daily | `15 11 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('webvitals-regression-alert');` |
| 46 | rotate-daily-challenges-daily | `10 3 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('rotate-daily-challenges');` |
| 47 | weekly-matchmaking | `1 0 * * 1` | sim | postgres | postgres | `SELECT public.match_weekly_players()` |
| 49 | weekly-matchups-resolution | `5 0 * * 1` | sim | postgres | postgres | `SELECT public.resolve_weekly_matchups()` |
| 76 | challenge-progress-sync | `15 3 * * *` | sim | postgres | postgres | `SELECT public.sync_challenge_progress()` |
| 77 | sequence-runner-5min | `4-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('sequence-runner');` |
| 78 | process-cadence-tasks-5min | `0-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('process-cadence-tasks');` |
| 79 | process-scheduled-sends-15min | `4-59/15 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('process-scheduled-sends');` |
| 80 | check-quote-expiration-daily | `0 8 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('check-quote-expiration');` |
| 81 | check-lead-sla-15min | `5-59/15 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('check-lead-sla');` |
| 82 | sdr-consecutive-alerts-daily | `0 11 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('sdr-consecutive-alerts');` |
| 83 | activity-goal-alerts-daily | `0 18 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('activity-goal-alerts');` |
| 84 | challenge-expiration-alerts-daily | `0 12 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('challenge-expiration-alerts');` |
| 85 | send-alert-notifications-5min | `2-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('send-alert-notifications');` |
| 86 | auto-reassign-inactive-daily | `0 9 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('auto-reassign-inactive');` |
| 87 | access-denied-alerts-hourly | `0 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('access-denied-alerts');` |
| 88 | scheduled-reports-runner-hourly | `10 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('scheduled-reports-runner');` |
| 95 | semantic-reindex-daily | `0 5 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('semantic-reindex-batch');` |
| 125 | supply-dispatch-1min | `* * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('supply-dispatch');` |
| 126 | credit-dispatch-1min | `* * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('credit-dispatch');` |
| 127 | winloss-webhook-drain-5min | `6-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('winloss-webhook-drain');` |
| 250 | deal-risk-digest-daily | `0 11 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('deal-risk-digest');` |
| 251 | email-bulk-retry-15min | `1-59/15 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('email-bulk-retry');` |
| 253 | qbr-scheduler-daily | `15 6 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('qbr-scheduler');` |
| 254 | qbr-generator-daily | `30 6 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('qbr-generator');` |
| 255 | compute-forecast-accuracy-daily | `45 6 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('compute-forecast-accuracy');` |
| 256 | generate-executive-briefing-daily | `0 7 * * *` | não | postgres | postgres | `SELECT public.trigger_internal_edge_job('generate-executive-briefing');` |
| 258 | calibrate-win-probability-weekly | `0 4 * * 1` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('calibrate-win-probability');` |
| 260 | detect-stuck-deals-hourly | `10 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('detect-stuck-deals');` |
| 261 | engagement-score-recompute-daily | `40 2 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('engagement-score-recompute');` |
| 262 | email-engagement-scorer-daily | `50 2 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('email-engagement-scorer');` |
| 263 | send-time-optimizer-daily | `0 3 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('send-time-optimizer');` |
| 265 | calculate-committee-coverage-daily | `30 5 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('calculate-committee-coverage');` |
| 266 | create-stagnant-tasks-daily | `0 8 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('create-stagnant-tasks');` |
| 267 | cleanup-expired-narrative-cache-hourly | `15 * * * *` | sim | postgres | postgres | `SELECT public.cleanup_expired_narrative_cache();` |
| 268 | slo-burn-rate-check-15min | `*/15 * * * *` | sim | postgres | postgres | `SELECT public.fn_check_slo_burn_rate();` |
| 270 | webhook-outbox-drain-5min | `7-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('webhook-outbox-drain');` |
| 271 | expansion-detector-daily | `20 6 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('expansion-detector');` |
| 272 | helpdesk-sync-daily | `35 6 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('helpdesk-sync');` |
| 273 | renewal-automation-daily | `50 6 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('renewal-automation');` |
| 275 | analyze-win-loss-daily | `40 4 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('analyze-win-loss');` |
| 276 | mine-win-loss-patterns-daily | `40 5 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('mine-win-loss-patterns');` |
| 283 | capture-salesperson-telemetry-daily | `50 2 * * *` | sim | postgres | postgres | `SELECT public.capture_salesperson_telemetry();` |
| 284 | refresh-cadence-advanced-stats-daily | `55 2 * * *` | sim | postgres | postgres | `SELECT public.refresh_cadence_advanced_stats();` |
| 286 | recompute-stage-baselines-daily | `0 4 * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('recompute-stage-baselines');` |
| 288 | snapshot-forecast-hourly | `15 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('snapshot-forecast');` |
| 289 | winloss-webhook-dispatcher-5min | `2,7,12,17,22,27,32,37,42,47,52,57 * * * *` | não | postgres | postgres | `SELECT public.trigger_internal_edge_job('winloss-webhook-dispatcher');` |
| 291 | retry-pending-internal-edge-jobs-2min | `*/2 * * * *` | sim | postgres | postgres | `SELECT public.retry_pending_internal_edge_jobs();` |
| 292 | webhook-deliveries-reenvio | `*/5 * * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := (SELECT value FROM public._internal_secrets WHERE key = 'functions_base_url') \|\| '/dispatch-webhook-retry',     headers := jsonb_build_object(       'Content-Type', 'application/json',       'apikey', (SELECT value FROM public._internal_secrets WHERE key = 'anon_key'),       'Authorization', 'Bearer ' \|\| (SELECT value FROM public._internal_secrets WHERE key = 'anon_key'),       'X-Cron-Secret', (SELECT value FROM public._internal_secrets WHERE key = 'coaching_cron_secret')     ),     body := jsonb_build_object('trigger', 'cron')   );   ` |
| 293 | error-log-alerter-10min | `*/10 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('error-log-alerter');` |
| 294 | csp-reports-purge-diario | `20 4 * * *` | não | postgres | postgres | `SELECT public.fn_csp_reports_purge(90);` |
| 302 | sales-dispatch-outbox-5min | `4-59/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('sales-dispatch');` |
| 305 | sales-dispatch-1min | `* * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('sales-dispatch');` |
| 306 | comissao_provisoria_vira_firme | `10 8 * * *` | sim | postgres | postgres | `SELECT private.fn_confirma_comissoes_maduras();` |
| 309 | refresh-product-usage-summary-daily | `37 5 * * *` | sim | postgres | postgres | `SELECT public.refresh_product_usage_summary();` |
| 311 | run-integration-autotests-5min | `*/5 * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('run-integration-autotests');` |
| 312 | eventos-despachante-1min | `* * * * *` | sim | postgres | postgres | `SELECT public.trigger_internal_edge_job('eventos-despachante');` |
| 314 | expire-pending-approval-requests | `*/15 * * * *` | sim | postgres | postgres | `SELECT public.expire_pending_approval_requests();` |
| 315 | follow-up-rotina-diaria | `20 11 * * *` | sim | postgres | postgres | `SELECT private.follow_up_rotina_diaria();` |
| 316 | conceder-badges-ranking-mensal | `17 4 1 * *` | sim | postgres | postgres | `SELECT private.conceder_badges_ranking_mensal();` |
| 317 | alteracao-pedido-cobrar-30min | `*/30 11-21 * * 1-5` | sim | postgres | postgres | `SELECT private.alteracao_pedido_cobrar_atraso();` |
| 318 | pedido-formalizado-pendentes-30min | `*/30 * * * *` | sim | postgres | postgres | `SELECT private.pedido_formalizado_tentar_pendentes();` |
| 319 | acesso-dp-aplicar-15min | `7-59/15 * * * *` | sim | postgres | postgres | `SELECT private.acesso_aplicar();` |
| 320 | eventos-republicar-sem-destino | `*/10 * * * *` | sim | postgres | postgres | `select public.eventos_republicar_sem_destino(null, 500)` |
| 321 | lembrete-aprovacao-30min | `*/30 11-21 * * 1-5` | sim | postgres | postgres | `SELECT private.orcamento_lembrar_aprovacao();` |
