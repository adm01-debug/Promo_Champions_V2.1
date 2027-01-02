# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 803.7 MB |
| schema public | 574.6 MB |
| schema private | 1.3 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.audit_logs | ~69k | 397.0 MB | 240.4 MB | 77.2 MB | ~11k | ~650 | ~49.7k | 2027-01-01 |
| public.notifications | ~29.7k | 34.7 MB | 20.9 MB | 13.8 MB | ~2.5k | ~2.5k | ~41.1k | 2027-01-02 |
| public.semantic_index | ~3.3k | 28.4 MB | 1.2 MB | 14.1 MB | ~510 | ~710 | ~39.7k | 2026-11-21 |
| public.web_vitals_samples | ~24.6k | 13.3 MB | 6.6 MB | 6.7 MB | 0 | ~90 | ~300 | 2026-12-31 |
| public.active_sessions | ~14.6k | 7.7 MB | 6.6 MB | 1.1 MB | ~140 | ~2.9k | ~11.6k | 2026-12-24 |
| public.edge_retry_events | ~13.3k | 7.4 MB | 3.2 MB | 4.1 MB | ~760 | ~540 | ~338.9k | 2027-01-02 |
| public.sale_notifications_audit | ~21.7k | 7.3 MB | 5.1 MB | 2.1 MB | ~4.6k | ~2.1k | ~9.5k | 2027-01-01 |
| public.tasks | ~4.6k | 4.4 MB | 2.4 MB | 2.0 MB | ~330 | ~100.4k | ~40.9k | 2027-01-02 |
| public.webhook_inbound_log | ~7.4k | 3.6 MB | 1.1 MB | 2.4 MB | 0 | ~100 | ~800 | 2026-12-31 |
| public.evento_publicacao_falha | ~510 | 3.4 MB | 2.0 MB | 1.4 MB | ~150 | ~3.2k | ~46.4k | 2027-01-02 |
| public.quotes | ~2.8k | 3.4 MB | 1.7 MB | 1.7 MB | ~600 | ~16k | ~2.5M | 2027-01-02 |
| public.sales | ~730 | 2.9 MB | 552.0 KB | 2.3 MB | ~140 | ~686.8k | ~13M | 2027-01-02 |
| public.outbox | ~1.1k | 2.3 MB | 1.2 MB | 1.1 MB | ~300 | ~460 | ~155.8k | 2027-01-02 |
| public.cron_failure_alerts | ~3.3k | 2.3 MB | 1.3 MB | 976.0 KB | ~320 | ~1.5k | ~242.5k | 2027-01-01 |
| public.db_rollback_snapshots | ~10.3k | 1.9 MB | 1000.0 KB | 952.0 KB | ~290 | ~60 | ~50 | 2026-12-24 |
| public.lead_scores | ~1.1k | 1.9 MB | 1.6 MB | 248.0 KB | ~220 | ~840 | ~56.8k | 2027-01-01 |
| public.maintenance_log | ~4.3k | 1.8 MB | 1.1 MB | 752.0 KB | 0 | ~430 | ~1k |  |
| public.activities | ~2.2k | 1.7 MB | 392.0 KB | 1.3 MB | ~210 | ~920 | ~111.9k | 2027-01-01 |
| public.race_powerups | ~3.1k | 1.7 MB | 944.0 KB | 720.0 KB | 0 | ~480 | ~5k | 2026-12-22 |
| public.quote_client_approval_evidence | ~1.3k | 1.6 MB | 856.0 KB | 696.0 KB | ~200 | ~2.4k | ~485.7k | 2027-01-02 |
| public.error_logs | ~20 | 1.5 MB | 1.2 MB | 152.0 KB | ~60 | ~180 | ~9.8k |  |
| public.quote_sync_inbound_log | ~3.9k | 1.5 MB | 464.0 KB | 928.0 KB | 0 | ~490 | ~1.1k | 2026-12-25 |
| public.orders | ~540 | 1.4 MB | 688.0 KB | 688.0 KB | ~300 | ~23.2k | ~2.3M | 2027-01-02 |
| public.lead_score_history | ~2.3k | 1.4 MB | 1.0 MB | 328.0 KB | ~180 | ~960 | ~12k | 2027-01-01 |
| public.territories | ~320 | 1.2 MB | 896.0 KB | 256.0 KB | ~40 | ~113.4k | ~7.8M | 2027-01-02 |
| public.commissions | ~330 | 1.0 MB | 520.0 KB | 496.0 KB | ~120 | ~11.8k | ~264k | 2027-01-02 |
| public.clients | ~100 | 984.0 KB | 48.0 KB | 896.0 KB | ~20 | ~2.6k | ~104.7k | 2027-01-02 |
| public.quote_items | ~3.2k | 904.0 KB | 440.0 KB | 424.0 KB | ~500 | ~490 | ~1.1M | 2027-01-02 |
| public.daily_challenge_progress | ~2.6k | 888.0 KB | 304.0 KB | 552.0 KB | ~220 | ~830 | ~4.8k | 2026-12-30 |
| private.marca_de_teste_aplicada | ~6.2k | 760.0 KB | 376.0 KB | 344.0 KB | 0 | 5 | ~6.2k | 2026-12-29 |
| public.security_events | ~720 | 696.0 KB | 312.0 KB | 344.0 KB | ~190 | ~500 | ~1.4k | 2026-12-31 |
| public.login_attempts | ~110 | 688.0 KB | 216.0 KB | 432.0 KB | ~470 | ~130 | ~182.4k | 2027-01-01 |
| public.quote_conversion_audit | ~1k | 680.0 KB | 312.0 KB | 328.0 KB | ~140 | ~950 | ~7.3k | 2026-12-12 |
| public.forecast_snapshots | ~2.4k | 672.0 KB | 376.0 KB | 256.0 KB | 0 | ~80 | ~520 | 2026-12-19 |
| public.credit_outbox | ~600 | 648.0 KB | 400.0 KB | 208.0 KB | ~200 | ~54.9k | ~296.6k | 2027-01-02 |
| public.deal_health_scores | ~900 | 632.0 KB | 400.0 KB | 200.0 KB | 0 | ~860 | ~18.5k |  |
| public.deal_stage_transitions | ~1.4k | 608.0 KB | 208.0 KB | 360.0 KB | ~420 | ~190 | ~11.6k | 2027-01-02 |
| public.audit_log | ~340 | 568.0 KB | 304.0 KB | 224.0 KB | 0 | ~460 | ~3.6k | 2026-12-29 |
| public.competitive_chat_messages | ~1.7k | 568.0 KB | 296.0 KB | 232.0 KB | ~230 | ~440 | ~2.2k | 2027-01-02 |
| public.win_loss_analyses | ~760 | 544.0 KB | 208.0 KB | 296.0 KB | 9 | ~520 | ~16.1k | 2026-12-29 |
| public.deal_stage_history | ~1.4k | 536.0 KB | 168.0 KB | 328.0 KB | ~420 | ~840 | ~263k | 2027-01-02 |
| public.asset_usage_logs | 0 | 496.0 KB | 120.0 KB | 336.0 KB | ~1k | ~13.1k | ~2.5k | 2027-01-02 |
| public.page_analytics | ~520 | 496.0 KB | 208.0 KB | 248.0 KB | ~140 | ~190 | ~20 |  |
| public.activity_audit_logs | 0 | 472.0 KB | 56.0 KB | 376.0 KB | ~40 | ~350 | ~150 | 2027-01-01 |
| public.deal_velocity_predictions | ~900 | 408.0 KB | 240.0 KB | 136.0 KB | 0 | ~840 | ~11.3k |  |
| public.salesperson_performance_telemetry | ~1.9k | 408.0 KB | 192.0 KB | 176.0 KB | 0 | ~190 | 8 | 2026-12-23 |
| public.order_items | ~1.3k | 400.0 KB | 184.0 KB | 176.0 KB | ~200 | ~9.3k | ~865.7k | 2027-01-02 |
| public.supply_outbox | ~280 | 400.0 KB | 200.0 KB | 160.0 KB | 3 | ~64.1k | ~357.3k | 2026-11-26 |
| public.quotes_inbound | ~150 | 360.0 KB | 48.0 KB | 144.0 KB | ~20 | ~470 | ~1.3k |  |
| public.sales_outbox | ~240 | 360.0 KB | 216.0 KB | 104.0 KB | 0 | ~500 | ~37.9k | 2026-12-29 |
| public.order_status_events | ~1.1k | 352.0 KB | 136.0 KB | 176.0 KB | ~300 | ~130 | ~11.6k | 2027-01-02 |
| public.webhook_inbound_dedupe | 0 | 352.0 KB | 88.0 KB | 96.0 KB | ~190 | ~1.7k | ~700 |  |
| public.deal_stakeholders | ~600 | 336.0 KB | 136.0 KB | 168.0 KB | 0 | ~850 | ~11.9k |  |
| public.cadence_tasks | ~480 | 312.0 KB | 104.0 KB | 168.0 KB | ~130 | ~19.5k | ~62.6k | 2027-01-01 |
| public.deal_outcomes | ~500 | 312.0 KB | 104.0 KB | 168.0 KB | ~230 | ~80 | ~166.1k | 2027-01-02 |
| public.email_logs | ~430 | 288.0 KB | 168.0 KB | 88.0 KB | 0 | ~460 | ~6.5k |  |
| public.deal_probability_scores | ~530 | 280.0 KB | 144.0 KB | 104.0 KB | 0 | ~6.2k | ~9.5k |  |
| public.forecast_accuracy | ~510 | 272.0 KB | 104.0 KB | 128.0 KB | 0 | ~2.1k | ~4.5k | 2027-01-01 |
| public.products | ~20 | 272.0 KB | 8.0 KB | 224.0 KB | 2 | ~119.4k | ~1.8k | 2027-01-02 |
| public.deal_health_history | ~900 | 240.0 KB | 96.0 KB | 112.0 KB | 0 | ~470 | ~10.3k |  |
| public.prospect_cadences | ~120 | 216.0 KB | 32.0 KB | 144.0 KB | ~50 | ~99.2k | ~235.7k | 2027-01-01 |
| public.qbr_reports | 0 | 216.0 KB | 48.0 KB | 48.0 KB | 0 | ~440 | ~3.7k |  |
| public.win_loss_insights | 5 | 208.0 KB | 120.0 KB | 48.0 KB | ~40 | ~260 | ~1.3k | 2026-12-29 |
| public.account_activities | ~360 | 200.0 KB | 56.0 KB | 112.0 KB | 0 | ~470 | ~1.1k |  |
| public.accounts | ~120 | 200.0 KB | 40.0 KB | 120.0 KB | ~120 | ~15.5k | ~736.3k | 2027-01-02 |
| public.xp_history | ~390 | 200.0 KB | 88.0 KB | 72.0 KB | ~130 | ~45.3k | ~3.1k | 2027-01-02 |
| public.rate_limit_logs | 3 | 192.0 KB | 48.0 KB | 112.0 KB | ~400 | ~370 | ~270 |  |
| public.salespeople | ~20 | 184.0 KB | 16.0 KB | 128.0 KB | ~50 | ~25.3M | ~6.7M | 2027-01-02 |
| public.client_portfolio | ~100 | 168.0 KB | 16.0 KB | 120.0 KB | ~20 | ~110 | ~780 |  |
| public.stock_movements | ~480 | 168.0 KB | 48.0 KB | 88.0 KB | 1 | ~860 | ~800 |  |
| public.data_access_log | ~270 | 160.0 KB | 32.0 KB | 88.0 KB | 4 | ~60 | ~120 | 2027-01-02 |
| public.icp_data | ~100 | 160.0 KB | 40.0 KB | 80.0 KB | ~210 | ~2.5k | ~11.8k | 2027-01-02 |
| public.feed_reactions | ~150 | 152.0 KB | 24.0 KB | 88.0 KB | ~50 | ~70 | ~3.4k | 2027-01-01 |
| public.agenda_events | 4 | 144.0 KB | 8.0 KB | 96.0 KB | ~10 | ~10.1k | ~60 | 2027-01-01 |
| public.channel_interactions | 0 | 144.0 KB | 8.0 KB | 96.0 KB | ~10 | ~10k | ~20 | 2027-01-02 |
| public.deal_velocity_alerts | ~90 | 144.0 KB | 40.0 KB | 64.0 KB | 0 | ~9.5k | ~11.8k | 2027-01-02 |
| public.price_history | ~200 | 144.0 KB | 32.0 KB | 80.0 KB | 0 | ~70 | 0 |  |
| public.renewals | ~100 | 144.0 KB | 24.0 KB | 80.0 KB | ~10 | ~120 | ~140 | 2026-12-08 |
| public.salesperson_xp | 6 | 136.0 KB | 72.0 KB | 32.0 KB | ~230 | ~4.3k | ~130.1k | 2027-01-02 |
| public.sdr_alert_history | 0 | 136.0 KB | 72.0 KB | 32.0 KB | 0 | ~440 | ~70 |  |
| public.v4_callback_dead_letters | 5 | 136.0 KB | 32.0 KB | 64.0 KB | ~30 | ~90.2k | ~48k | 2026-12-16 |
| public.win_loss_patterns | ~40 | 136.0 KB | 16.0 KB | 80.0 KB | 0 | ~150 | 0 | 2027-01-01 |
| public.achievements | 4 | 128.0 KB | 8.0 KB | 80.0 KB | ~40 | ~1k | ~1.1k | 2027-01-01 |
| public.call_recordings | 0 | 128.0 KB | 8.0 KB | 112.0 KB | 3 | ~10k | 1 |  |
| public.coaching_sessions | 0 | 128.0 KB | 16.0 KB | 72.0 KB | ~40 | ~540 | 2 | 2027-01-01 |
| public.daily_challenges | ~120 | 128.0 KB | 24.0 KB | 64.0 KB | ~70 | ~1.5k | ~4.1k | 2026-12-31 |
| public.slow_query_alerts | ~20 | 128.0 KB | 24.0 KB | 64.0 KB | ~30 | ~2.3k | ~2.2k | 2027-01-01 |
| public.task_assignments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~10 | ~820 | 0 | 2027-01-01 |
| public.weekly_matchups | ~100 | 128.0 KB | 24.0 KB | 64.0 KB | ~30 | ~160 | ~1.2k | 2027-01-01 |
| public.win_probability_calibrations | ~100 | 128.0 KB | 24.0 KB | 64.0 KB | 0 | ~70 | ~320 | 2026-12-28 |
| public.access_denied_logs | ~10 | 120.0 KB | 40.0 KB | 48.0 KB | ~50 | ~360 | ~2k |  |
| public.battle_participants | 1 | 120.0 KB | 16.0 KB | 64.0 KB | 0 | ~100 | ~20 |  |
| public.client_churn_alerts_state | ~20 | 120.0 KB | 16.0 KB | 64.0 KB | ~50 | ~1.1k | ~1.2k | 2027-01-01 |
| public.nps_surveys | ~250 | 120.0 KB | 40.0 KB | 48.0 KB | ~20 | ~190 | ~9.5k |  |
| public.suppliers | 6 | 120.0 KB | 8.0 KB | 104.0 KB | 8 | ~90 | ~100 |  |
| public.support_tickets | ~150 | 120.0 KB | 24.0 KB | 64.0 KB | 0 | ~460 | ~1.3k |  |
| public.victory_feed | ~80 | 120.0 KB | 32.0 KB | 48.0 KB | ~10 | ~450 | ~7.4k | 2027-01-02 |
| public.approval_requests | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~60 | ~50.2k | ~10 | 2027-01-02 |
| public.monthly_sales_summary | ~30 | 112.0 KB | 56.0 KB | 16.0 KB | ~100 | ~50 | ~503.9k | 2027-01-02 |
| public.onboarding_journeys | ~100 | 112.0 KB | 16.0 KB | 64.0 KB | 0 | ~80 | 1 |  |
| public.price_alerts | ~20 | 112.0 KB | 8.0 KB | 64.0 KB | ~40 | ~450 | 0 | 2027-01-01 |
| public.quote_sync_logs | 0 | 112.0 KB | 16.0 KB | 64.0 KB | 1 | ~460 | ~430 |  |
| public.supplier_products | ~40 | 112.0 KB | 16.0 KB | 64.0 KB | ~40 | ~70 | 0 |  |
| public.commission_bonuses | 0 | 104.0 KB | 16.0 KB | 48.0 KB | 5 | ~8k | ~740 | 2027-01-02 |
| public.winloss_webhook_deliveries | 1 | 104.0 KB | 8.0 KB | 56.0 KB | 9 | ~11k | 0 | 2027-01-02 |
| public.approval_decisions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~50 | ~12.7k | ~10.2k | 2027-01-01 |
| public.cadence_steps | 5 | 96.0 KB | 8.0 KB | 48.0 KB | ~10 | ~24.5k | 0 | 2027-01-01 |
| public.cadence_versions | 0 | 96.0 KB | 32.0 KB | 32.0 KB | ~30 | ~260 | ~140 | 2027-01-01 |
| public.commission_bonus_awards | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~7.8k | ~3.2k | 2027-01-01 |
| public.csat_ces_surveys | ~110 | 96.0 KB | 16.0 KB | 48.0 KB | 0 | ~450 | ~1.2k |  |
| public.data_subject_requests | 1 | 96.0 KB | 8.0 KB | 80.0 KB | 2 | ~720 | 0 |  |
| public.designs_inbound | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~440 | 2 |  |
| public.expansion_opportunities | ~10 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~80 | 0 |  |
| public.feed_comments | ~90 | 96.0 KB | 16.0 KB | 48.0 KB | 0 | ~70 | ~3k |  |
| public.follow_up_audit_logs | 0 | 96.0 KB | 8.0 KB | 48.0 KB | ~60 | ~14.6k | ~840 | 2027-01-01 |
| public.integration_secret_refs | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~240 | ~90 | 2027-01-01 |
| public.progressive_goals | 0 | 96.0 KB | 16.0 KB | 48.0 KB | ~110 | ~84k | ~46.3k | 2027-01-02 |
| public.race_seasons | 3 | 96.0 KB | 8.0 KB | 80.0 KB | ~20 | ~25.7k | ~1.5k |  |
| public.sequence_enrollments | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 4 | ~12.9k | ~20 |  |
| public.teams | 3 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~90 | 6 |  |
| public.territory_history | ~20 | 96.0 KB | 8.0 KB | 48.0 KB | ~50 | ~1.5k | ~10 | 2027-01-01 |
| public.whatsapp_conversations | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~10 | ~9.5k | ~1.1k | 2027-01-01 |
| public.xp_adjustments | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~20 | ~60 | 1 | 2027-01-02 |
| public.evento_inbox | 0 | 88.0 KB | 16.0 KB | 40.0 KB | ~40 | ~560 | ~240 | 2026-12-29 |
| public.integration_logs | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~520 | 0 |  |
| public.plan_rollback_ddl | ~80 | 88.0 KB | 40.0 KB | 16.0 KB | 0 | ~60 | 0 |  |
| public.sales_goals | ~10 | 88.0 KB | 8.0 KB | 80.0 KB | 6 | ~10.6k | ~3.2k |  |
| public.salesperson_badges | 0 | 88.0 KB | 8.0 KB | 64.0 KB | ~70 | ~7.6k | ~85.3k | 2027-01-02 |
| public.user_roles | ~10 | 88.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20.1M | ~972.2k | 2027-01-02 |
| private.progressive_goal_sales | 0 | 80.0 KB | 16.0 KB | 32.0 KB | ~110 | ~50.1k | ~3.4k | 2027-01-02 |
| public.api_tokens | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~20 | ~1.5k | ~740 | 2027-01-01 |
| public.cadence_outcome_rules | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 4 | ~80 | 0 |  |
| public.cadences | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~10 | ~25.5k | ~50 | 2027-01-02 |
| public.commission_rules | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~198.2k | 0 |  |
| public.competitors_pricing | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~80 | 0 | 2027-01-01 |
| public.contact_engagement_score | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 4 | ~70 | 0 |  |
| public.contact_send_time_profile | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 4 | ~80 | 0 |  |
| public.csp_violation_reports | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~30 | ~30 |  |
| public.forecast_confidence_scores | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~80 | ~20 |  |
| public.known_devices | 2 | 80.0 KB | 8.0 KB | 64.0 KB | ~20 | ~140 | ~70 |  |
| public.lead_routing_log | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 6 | ~90 | 0 |  |
| public.outbox_entregas | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 4 | ~90 | ~17.9k |  |
| public.race_badges | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~70 | ~720 |  |
| public.rank_change_notifications | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~20 | ~1.2k | 0 | 2027-01-01 |
| public.report_embed_tokens | 0 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~110 | 0 |  |
| public.revenue_forecasts | 3 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~460 | ~1k |  |
| public.sales_enablement_assets | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~50 | ~382.4k | 1 | 2027-01-01 |
| public.stage_conversion_metrics | 6 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~80 | 0 |  |
| public.stage_velocity_baselines | ~10 | 80.0 KB | 8.0 KB | 64.0 KB | ~10 | ~200 | ~270 |  |
| public.webhook_outbox | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 4 | ~7.7k | ~10 |  |
| public.combo_tracking | 0 | 72.0 KB | 8.0 KB | 48.0 KB | ~30 | ~80 | ~3.6k | 2027-01-02 |
| public.email_bulk_drafts | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~2.8k | 0 |  |
| public.evento_destinos | 6 | 72.0 KB | 16.0 KB | 16.0 KB | ~50 | ~165.3k | ~310 | 2027-01-01 |
| public.league_members | 0 | 72.0 KB | 8.0 KB | 48.0 KB | ~50 | ~47.4k | 0 | 2027-01-02 |
| public.mood_entries | 0 | 72.0 KB | 8.0 KB | 48.0 KB | 8 | ~440 | ~1.1k | 2027-01-02 |
| public.prize_wheel_spins | 0 | 72.0 KB | 8.0 KB | 40.0 KB | ~10 | ~80 | ~740 | 2027-01-01 |
| public.qbr_schedule | ~20 | 72.0 KB | 8.0 KB | 64.0 KB | ~20 | ~670 | ~30 |  |
| public.role_permissions | ~30 | 72.0 KB | 8.0 KB | 48.0 KB | ~10 | ~340 | 2 |  |
| public.sales_streaks | 9 | 72.0 KB | 8.0 KB | 32.0 KB | ~10 | ~10.9k | 0 | 2027-01-01 |
| public.team_closers | 6 | 72.0 KB | 8.0 KB | 64.0 KB | 0 | ~80 | 2 |  |
| public.winloss_webhook_subscriptions | 1 | 72.0 KB | 8.0 KB | 24.0 KB | ~30 | ~199.5k | 0 | 2027-01-01 |
| private.acesso_dp | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | 7 | ~550 |  |
| private.giros_creditados | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~50 | 3 | ~2.7k | 2027-01-02 |
| public._internal_secrets | 3 | 64.0 KB | 8.0 KB | 16.0 KB | ~40 | ~1.2M | ~180 | 2027-01-01 |
| public.active_power_ups | 4 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~70 | ~40 |  |
| public.approval_workflows | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~50 | ~27k | 0 | 2027-01-01 |
| public.automation_runs | ~40 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~460 | ~4.5k |  |
| public.automation_workflows | 7 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~490 | ~1.6k |  |
| public.cadence_funnel_rules | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~10 | ~1.5k | 0 | 2027-01-01 |
| public.coaching_actions | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 6 | ~120 | ~200 |  |
| public.collectible_badges | ~10 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~218.4k | 0 | 2027-01-02 |
| public.commercial_approval_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~520 | 0 |  |
| public.competitors_registry | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~10 | ~450 | 0 | 2027-01-01 |
| public.cron_job_last_run | ~110 | 64.0 KB | 16.0 KB | 16.0 KB | ~70 | ~248.2k | ~106.3k | 2027-01-01 |
| public.deal_committee_coverage | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~9.9k | ~460 |  |
| public.email_tracking_events | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~10.1k | 0 |  |
| public.engagement_score_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~70 | 0 |  |
| public.external_seller_map | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~110 | ~10 |  |
| public.follow_up_settings | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~50 | ~4.6k | 0 | 2027-01-01 |
| public.intent_audit_logs | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~40 | ~1.6k | 0 | 2027-01-01 |
| public.leagues | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~50 | ~9.3k | ~5k | 2027-01-01 |
| public.pedido_envio_parcial | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~400 | ~20 |  |
| public.permissions | ~10 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~330 | ~510 |  |
| public.personal_assistant_briefings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~660 | ~280 |  |
| public.playbook_items | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~80 | 0 |  |
| public.race_reactions | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~80 | 0 |  |
| public.race_scoring_rules | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~47.4k | 0 |  |
| public.sales_battles | 3 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~492.5k | 0 |  |
| public.sequences | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~130 | ~20 |  |
| public.user_mfa_settings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | ~190 | 4 |  |
| public.webauthn_challenges | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~70 | 0 |  |
| public.webhooks | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~378.6k | 0 |  |
| public.winloss_alert_settings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 1 | ~4.2k | 0 |  |
| public.activity_goals | 9 | 56.0 KB | 8.0 KB | 48.0 KB | ~20 | ~170 | ~100 |  |
| public.available_spins | 0 | 56.0 KB | 8.0 KB | 32.0 KB | ~50 | ~90 | ~2.7k | 2027-01-02 |
| public.conversation_analyses | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~10k | 0 |  |
| public.cron_job_last_run_cursor | 1 | 56.0 KB | 8.0 KB | 16.0 KB | 9 | ~7.7k | ~100 | 2027-01-02 |
| public.custom_reports | 0 | 56.0 KB | 8.0 KB | 40.0 KB | 5 | ~470 | 0 |  |
| public.daily_metrics | ~30 | 56.0 KB | 8.0 KB | 48.0 KB | 7 | ~80 | ~1.4k |  |
| public.experiment_assignments | 0 | 56.0 KB | 8.0 KB | 48.0 KB | 1 | ~100 | 7 |  |
| public.inventory_levels | ~20 | 56.0 KB | 8.0 KB | 48.0 KB | ~20 | ~80 | 0 |  |
| public.personal_assistant_nudges | 0 | 56.0 KB | 8.0 KB | 40.0 KB | 0 | ~440 | ~670 |  |
| public.query_telemetry | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~180 | 0 |  |
| public.skill_assessments | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~450 | 0 |  |
| public.sla_violations | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~9.9k | 0 |  |
| public.twilio_call_sessions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~9.5k | 0 |  |
| private.colaborador_dp | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~40 | 9 | ~1.2k |  |
| private.colaborador_dp_trilha | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~10 | 5 | 1 |  |
| private.vendedor_dp | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~20 | ~71.1k |  |
| public.ai_narrative_cache | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~750 | 0 |  |
| public.alteracao_pedido_aprovador | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~20 | ~30 |  |
| public.auto_task_queue_settings | 1 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.1k | 0 |  |
| public.blocked_ips | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~1.6k | 0 |  |
| public.cadence_advanced_stats | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~110 | 0 |  |
| public.calendario_feriado | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~50 | ~110 |  |
| public.call_logs | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~9.5k | 0 |  |
| public.call_metric_benchmarks | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~70 | 0 |  |
| public.call_recording_ingest_jobs | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~64k | 0 |  |
| public.category_metrics | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 8 | ~80 | 0 |  |
| public.channel_credentials | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~50 | ~4.2k | 0 |  |
| public.coaching_opportunities | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~70 | 0 |  |
| public.comercial_parametro_orcamento | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~20 | ~112.6k |  |
| public.comercial_politica | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~30 | 3 |  |
| public.comercial_politica_versao | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~400 | 1 |  |
| public.committee_coverage_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~9.9k | ~1.8k |  |
| public.consent_records | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~460 | 0 |  |
| public.deal_chat_history | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~9.5k | 0 |  |
| public.edge_call_failures | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | ~620 | 1 |  |
| public.email_opt_outs | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~460 | 0 |  |
| public.entity_versions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~450 | 0 |  |
| public.evento_inbox_erros | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 6 | ~20 | ~80 |  |
| public.experiment_variants | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 8 | ~450 | 7 |  |
| public.feature_flags | 1 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~9.2k | 1 |  |
| public.inbound_reply_events | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~480 | 0 |  |
| public.indicadores_360_chaves | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~20 | ~10.5k |  |
| public.lead_assignments | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~9.9k | 0 |  |
| public.login_alerts | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 2 | ~16.5k | 0 |  |
| public.outbound_messages | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~470 | 0 |  |
| public.pedido_fato | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~10 | ~1.9k |  |
| public.pipeline_stages | 7 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~113.3k | 0 |  |
| public.portfolio_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~140 | 0 |  |
| public.prize_wheel_prizes | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~50 | ~10 |  |
| public.quota_attainment_forecasts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~70 | 0 |  |
| public.race_cars | 8 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~9.1k | ~29.6k |  |
| public.race_events | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~12.3k | 0 |  |
| public.rate_limit_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~80 | 0 |  |
| public.reauthentication_requests | 1 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~80 | 1 |  |
| public.sales_territories | 8 | 48.0 KB | 8.0 KB | 32.0 KB | 8 | ~80 | 2 |  |
| public.salesperson_commission_configs | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~240 | ~64.3k |  |
| public.saved_filters | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~510 | 0 |  |
| public.scheduled_sends | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~14k | 0 |  |
| public.security_alert_history | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~70 | ~50 |  |
| public.sequence_step_assignments | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~70 | 0 |  |
| public.skill_development_tracks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~440 | 0 |  |
| public.sla_policies | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~90 | 6 |  |
| public.sms_verification_codes | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 4 | ~90 | 3 |  |
| public.stage_inactivity_rules | 6 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~80 | 0 |  |
| public.task_catalog | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~10 | ~450 | 0 | 2027-01-01 |
| public.tournament_matches | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~80 | 0 |  |
| public.v4_callback_alert_settings | 1 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~12.3k | 0 |  |
| public.weekly_challenges | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~1.2k | 0 |  |
| public.win_probability_deal_calibrations | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~9.5k | 0 |  |
| public.winloss_webhook_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~2.9k | 0 |  |
| public.winloss_webhook_replay_audit | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~70 | 0 |  |
| public.workflow_rules | ~20 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~470 | ~3.1k |  |
| public.ab_tests | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~100 | 0 |  |
| public.account_contacts | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~9.5k | 0 |  |
| public.account_plans | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~470 | 0 |  |
| public.ai_agent_runs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~490 | 0 |  |
| public.cadence_ab_assignments | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~210 | 0 |  |
| public.call_coaching_scorecards | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~630 | 0 |  |
| public.call_critical_moments | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~90 | 0 |  |
| public.call_question_analysis | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~440 | 0 |  |
| public.campaign_health_alerts | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~440 | 0 |  |
| public.circuit_breaker_events | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~490 | 0 |  |
| public.client_interactions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~460 | 0 |  |
| public.deal_risk_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~9.9k | 0 |  |
| public.dialer_queue_items | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~9.5k | 0 |  |
| public.email_engagement_scores | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~9.5k | 0 |  |
| public.embedded_report_tokens | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.follow_up_notifications | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~15.2k | 0 |  |
| public.geo_blocked_regions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~90 | 0 |  |
| public.integration_autotest_settings | 0 | 40.0 KB | 8.0 KB | 32.0 KB | 1 | ~2.8k | 0 |  |
| public.lead_score_explanations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~9.9k | 0 |  |
| public.message_templates | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~90 | 0 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.objections_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.pipeline_coverage_snapshots | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.playbook_progress | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~21k | 0 |  |
| public.product_usage_summary | 0 | 40.0 KB | 0 B | 16.0 KB | 0 | ~460 | ~1.2k | 2026-12-23 |
| public.quota_attainment_alerts | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.race_daily_snapshots | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.race_overlay_telemetry | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.race_rivalries_persistent | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~80 | 0 |  |
| public.race_team_members | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~70 | 0 |  |
| public.ranking_notifications | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~150 | 0 |  |
| public.salesperson_coaching_aggregates | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~60 | 0 |  |
| public.salesperson_custom_field_values | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.scheduled_reports | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~1.1k | 0 |  |
| public.sequence_step_executions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~460 | 0 |  |
| public.stage_bottleneck_insights | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~450 | 0 |  |
| public.user_2fa | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~450 | 0 |  |
| public.v4_callback_metrics | 1 | 40.0 KB | 8.0 KB | 32.0 KB | 0 | ~70 | 0 |  |
| public.webauthn_credentials | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~200 | 0 |  |
| public.webhook_deliveries | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~5.1k | 0 |  |
| public.webhook_events | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~440 | 0 |  |
| public.webhook_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~440 | 0 |  |
| public.website_visitor_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~100 | 0 |  |
| public.winloss_webhook_dead_letters | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~3.1k | 0 |  |
| public.winloss_webhook_outbox | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~8.6k | ~7.3k |  |
| public.winloss_webhook_replay_invocations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| private.destino_ligado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | 5 | 5 |  |
| private.pedido_cancelamento | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 7 | 1 |  |
| private.pedido_teste_saida | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~10 | ~3.1k |  |
| private.singu_responsavel_aplicado | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | 1 | ~40 |  |
| private.singu_responsavel_pendente | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | 1 | ~40 |  |
| public.alteracao_pedido | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~410 | ~130 |  |
| public.app_config | ~10 | 32.0 KB | 8.0 KB | 16.0 KB | 8 | ~332k | ~1.6k |  |
| public.cadence_ab_tests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~90 | 0 |  |
| public.cadence_alert_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~80 | 0 |  |
| public.cadence_enrollment_rules | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~407.6k | 0 |  |
| public.call_conversation_metrics | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~440 | 0 |  |
| public.call_objections | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~440 | 0 |  |
| public.call_questions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.challenge_progress | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~90 | 0 |  |
| public.chat_messages | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.churn_alert_settings | 1 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~1.1k | 0 |  |
| public.coaching_scorecard_config | 4 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~80 | 0 |  |
| public.comercial_alcada_desconto | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | 2 |  |
| public.committee_extraction_runs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~9.9k | 0 |  |
| public.competitive_seasons | 1 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~740 | 0 |  |
| public.competitor_mentions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.cs_tickets | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.daily_streak_achievements | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.data_retention_policies | ~20 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~120 | 1 |  |
| public.demand_forecasts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~450 | 0 |  |
| public.digital_signatures | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.document_signers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.duplicate_block_logs | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~540 | 0 |  |
| public.email_bulk_jobs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~2.2k | 0 |  |
| public.error_log_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~300 |  |
| public.executive_briefings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~460 | 0 |  |
| public.experiments | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 5 | ~110 | ~10 |  |
| public.follow_up_territory_rules | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~510 | 0 |  |
| public.forecast_deal_contributions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~9.5k | 0 |  |
| public.forecast_narrative_dead_letters | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.geo_access_logs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~170 | 0 |  |
| public.icp_parameters | 1 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~167.2k | 0 |  |
| public.integration_connections | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~490 | 2 |  |
| public.internal_edge_job_allowlist | ~50 | 32.0 KB | 8.0 KB | 16.0 KB | 7 | ~232.5k | ~30.5k |  |
| public.ip_whitelist | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~1.5k | 0 |  |
| public.kudos | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~120 | 0 |  |
| public.lead_detailed_logs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~450 | 0 |  |
| public.lead_routing_rules | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 3 | ~4.8k | 0 |  |
| public.migration_log | 5 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~70 | 0 |  |
| public.mql_qualifications | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~9.5k | 0 |  |
| public.orcamento_mudanca | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 6 | ~109.2k |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~16.4k | 0 |  |
| public.performance_bets | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~1.5M | 0 |  |
| public.pipeline_coverage_recommendations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.pipeline_inspection_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~9.9k | 0 |  |
| public.pipeline_inspections | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~9.9k | 0 |  |
| public.pipelines | 1 | 32.0 KB | 8.0 KB | 16.0 KB | 5 | ~110 | 0 |  |
| public.playbooks | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~170 | 0 |  |
| public.product_usage_events | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~570 | 0 |  |
| public.quota_attainment_actions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.quota_attainment_predictions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~640 | 0 |  |
| public.race_teams | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.race_unlocks | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.race_user_daily_checkins | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~70 | 1 |  |
| public.race_user_preferences | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.report_executions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.report_schedules | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.score_change_logs | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~440 | 0 |  |
| public.sequence_step_variants | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.sequence_steps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~470 | 0 |  |
| public.session_activity | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~470 | 0 |  |
| public.squads | 3 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~70 | 0 |  |
| public.stage_probabilities | ~10 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~720 | ~140 |  |
| public.status_transitions | ~100 | 32.0 KB | 8.0 KB | 16.0 KB | 2 | ~23.4k | ~25.4k |  |
| public.supplier_orders | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.team_custom_fields | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.tournament_participants | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~70 | 0 |  |
| public.user_2fa_backup_codes | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 1 |  |
| public.user_2fa_log | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 1 |  |
| public.webhook_allowed_domains | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.win_calibration_buckets | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.winloss_webhook_dispatch_metrics | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~440 | 0 |  |
| public.workflow_executions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~440 | 0 |  |
| public.workflows | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~450 | 0 |  |
| private.comissao_percentual_dp | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| private.marca_de_teste_historico | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 5 | 0 |  |
| public.ai_agent_actions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~460 | 0 |  |
| public.ai_sales_insights | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~9.9k | 0 |  |
| public.alteracao_pedido_decisao | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.buying_committee | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~9.5k | 0 |  |
| public.buying_committee_members | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~9.5k | 0 |  |
| public.buying_signals | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.call_insights | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~460 | 0 |  |
| public.call_intelligence_triggers | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.call_objection_analysis | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~440 | 0 |  |
| public.call_sentiment_timeline | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~80 | 0 |  |
| public.call_transcripts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~450 | 0 |  |
| public.chat_conversations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.client_renewals | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.coaching_skill_benchmarks | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~60 | 0 |  |
| public.cohort_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~450 | 0 |  |
| public.comercial_alcada_desconto_historico | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 0 |  |
| public.comercial_excecao | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.comercial_excecao_historico | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~400 | 0 |  |
| public.comercial_politica_avaliacao | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~400 | 0 |  |
| public.critical_moment_notifications | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~80 | 0 |  |
| public.daily_challenge_rotations | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~60 | ~40 |  |
| public.dashboard_layouts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~440 | 0 |  |
| public.dead_letter_replay_audit | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~60 | 0 |  |
| public.email_engagement_score_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~9.5k | 0 |  |
| public.enriched_company_intelligence | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.follow_up_templates | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~450 | 0 |  |
| public.geocode_cache | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.integration_autotest_jobs | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~3.1k | 0 |  |
| public.integration_health_checks | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~460 | 0 |  |
| public.lead_churn_risk | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10k | 0 |  |
| public.lead_source_configs | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~80 | 0 |  |
| public.league_history | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~90 | 0 |  |
| public.mfa_verification_attempts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~150 | 0 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~11.3k | 0 |  |
| public.onboarding_steps | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.password_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 1 |  |
| public.person_intelligence | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~440 | 0 |  |
| public.price_protection_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~1.2k | 0 |  |
| public.pricing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~1.2k | 0 |  |
| public.product_stock_log | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~80 | 0 |  |
| public.product_usage | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.push_subscriptions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~80 | 1 |  |
| public.salesperson_leagues | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~110 | 0 |  |
| public.salesperson_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~520 | 0 |  |
| public.scheduled_report_runs | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~80 | 0 |  |
| public.sdr_alert_configs | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 5 |  |
| public.sdr_performance_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~80 | 0 |  |
| public.security_alert_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 1 | ~1000 | 0 |  |
| public.send_time_profiles | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~9.9k | 0 |  |
| public.squad_members | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.supplier_order_items | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.supplier_risk_assessments | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~440 | 0 |  |
| public.tournaments | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~70 | 0 |  |
| public.user_app_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~80 | 1 |  |
| public.v4_callback_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~440 | 0 |  |
| public.win_loss_insight_comments | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~160 | 0 |  |
| private.alteracao_pedido_aprovador_previsto | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 7 | ~20 |  |
| private.pedido_direcao | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 7 | 2 |  |
| private.territorios_antes_20270348 | 0 | 16.0 KB | 8.0 KB | 0 B | 0 | 3 |  |  |
| public.comercial_periodo_pico | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.contratos_produzidos | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~10 | 1 |  |
| public.dialer_queues | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~480 | 0 |  |
| public.edge_job_locks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~60 | 0 |  |
| public.expansion_playbooks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~460 | 0 |  |
| public.lead_intelligence_metrics | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~440 | 0 |  |
| public.performance_impact_factors | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~70 | 0 |  |
| public.report_embed_rate | 0 | 16.0 KB | 0 B | 16.0 KB | 0 | ~30 | 0 |  |
| public.user_winloss_preferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~440 | 0 |  |
| public.webhook_dispatch_rate | 0 | 16.0 KB | 0 B | 16.0 KB | 0 | ~2.5k | 0 |  |
| public.whatsapp_template_versions | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~70 | 0 |  |
| private.marca_de_teste_correcao | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | 4 | ~150.6k |  |
| public.lead_score_trends | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~70 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_activity_audit_logs_activity_id | public.activity_audit_logs | 152.0 KB |
| idx_clients_email_trgm | public.clients | 96.0 KB |
| idx_clients_name_search | public.clients | 208.0 KB |
| idx_clients_name_trgm | public.clients | 232.0 KB |
| idx_cron_failure_alerts_jobname_alerted | public.cron_failure_alerts | 384.0 KB |
| idx_login_attempts_email_created | public.login_attempts | 88.0 KB |
| idx_notifications_user_unread | public.notifications | 3.8 MB |
| idx_quote_conversion_audit_request | public.quote_conversion_audit | 88.0 KB |
| idx_sales_status_created_at | public.sales | 88.0 KB |
| idx_security_events_severity | public.security_events | 88.0 KB |
| idx_security_events_type_created | public.security_events | 96.0 KB |
| idx_tasks_status_priority | public.tasks | 120.0 KB |
| idx_web_vitals_route_metric_created | public.web_vitals_samples | 2.5 MB |
| idx_web_vitals_user_created | public.web_vitals_samples | 1.6 MB |
| idx_webhook_inbound_log_correlation_key | public.webhook_inbound_log | 144.0 KB |
| idx_webhook_inbound_log_source_outcome_time | public.webhook_inbound_log | 624.0 KB |
| webhook_inbound_log_outcome_idx | public.webhook_inbound_log | 552.0 KB |


## Storage

| bucket | objetos (~) | tamanho |
|---|---|---|
| quote-approval-evidence | ~40 | 1.4 KB |


## Auth (agregados)

| métrica | valor |
|---|---|
| usuários (~) | 8 |
| confirmados (~) | 7 |
| criados últimos 30d (~) | 1 |

| provider | usuários (~) |
|---|---|
| email | 8 |


## Consultas mais custosas (pg_stat_statements, desde o último reset)
| role | chamadas (~) | total ms (~) | média ms | query |
|---|---|---|---|---|
| postgres | ~53.8k | ~1.3M | 25.03 | `SELECT public.trigger_internal_edge_job('?')` |
| postgres | ~310 | ~776k | 2503.29 | `SELECT coalesce(d.jobname, $1 \|\| d.jobid::text) AS jobname, d.status, d.start_time, left(coalesce(d.return_message, $2), $3) AS mensagem FROM ( SELECT DISTINCT ON (r.jobid) r.jobid, j.jobname, r.status, r.start_time, r.r` |
| service_role | ~710 | ~493.5k | 695.04 | `WITH pgrst_source AS (SELECT "pgrst_call".* FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_since_minutes" FROM json_to_record(pgrst_payload.json_data) AS _("_since_minutes" integer) LIMIT $4) pgrst_body ,` |
| postgres | 1 | ~296.2k | 296171.33 | `SELECT left(regexp_replace(public.anonymize_jsonb_pii(p_phone:=$1, p_dry_run:=$2)::text, $3,$4,$5), $6)` |
| postgres | 1 | ~288.5k | 288489.20 | `SELECT (public.anonymize_jsonb_pii(p_phone:=$1, p_dry_run:=$2) - $3)::text` |
| postgres | 7 | ~272.1k | 38870.17 | `SELECT public.anonymize_jsonb_pii(p_subject_email:=$1, p_dry_run:=$2) IS NOT NULL` |
| postgres | ~3.5k | ~230.9k | 65.08 | `SELECT public.retry_pending_internal_edge_jobs()` |
| postgres | ~310 | ~214.3k | 691.45 | `SELECT d.jobid, d.status, d.start_time, d.end_time, round(extract($1 FROM (d.end_time - d.start_time))::numeric, $2) AS segundos, left(coalesce(d.return_message, $3), $4) AS retorno FROM cron.job_run_details d JOIN cron.` |
| postgres | ~310 | ~195.6k | 631.07 | `SELECT j.jobname, j.schedule, j.active FROM cron.job j WHERE NOT EXISTS ( SELECT $1 FROM cron.job_run_details r WHERE r.jobid = j.jobid ) ORDER BY j.jobname` |
| postgres | ~310 | ~189.5k | 611.35 | `SELECT d.jobid, d.status, d.start_time, left(coalesce(d.return_message, $1), $2) AS retorno FROM cron.job_run_details d WHERE d.jobid IN ( SELECT jobid FROM cron.job WHERE jobname ILIKE $3 OR command ILIKE $4 ) ORDER BY ` |
| postgres | ~310 | ~179.8k | 579.97 | `SELECT coalesce(j.jobname, $1 \|\| r.jobid::text) AS jobname, count(*) AS falhas, max(r.start_time) AS ultima, left(coalesce(max(r.return_message), $2), $3) AS exemplo FROM cron.job_run_details r LEFT JOIN cron.job j ON j.` |
| anon | ~7.1k | ~105k | 14.81 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."indicadores_360_champions"("desde" := $1::timestamp with time zone) pgrst_scalar) pgrst_call) SELECT $4::bigint AS total_result_set, $5 AS page_` |
| postgres | ~110 | ~87.5k | 787.92 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| service_role | 1 | ~71.1k | 71138.17 | `SELECT r->>$1, left((r->$2)::text,$3) FROM (SELECT public.anonymize_jsonb_pii(p_subject_email:=$4, p_dry_run:=$5) AS r) s` |
| service_role | 1 | ~70.8k | 70780.03 | `SELECT r->>$1, left((r->$2)::text,$3) FROM (SELECT public.anonymize_jsonb_pii(p_phone:=$4, p_dry_run:=$5) AS r) s` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 5 |
| pgbouncer | idle | 2 |
| postgres | active | 3 |
| postgres | idle | 1 |
| postgres | idle in transaction | 1 |
| supabase_admin | idle | 2 |
| supabase_admin |  | 1 |
