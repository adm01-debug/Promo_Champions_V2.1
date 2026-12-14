# Matriz de cobertura — suites SQL × tabelas public

Gerado por `scripts/sql-coverage-matrix.mjs` em 2026-12-12.

- Tabelas `public.*` criadas em migrations: **427**
- Tocadas por ao menos uma suite: **100**
- Sem nenhuma referência nas suites: **327**

## Cobertura por suite

| Suite                                                                     | Tabelas referenciadas |
| ------------------------------------------------------------------------- | --------------------: |
| `supabase/tests/auto_enroll_log_assertions.sql`                           |                     1 |
| `supabase/tests/award_bonus_if_eligible_assertions.sql`                   |                     3 |
| `supabase/tests/bitrix_fora_do_ecossistema_assertions.sql`                |                     1 |
| `supabase/tests/cadence_tasks_status_check_assertions.sql`                |                     2 |
| `supabase/tests/canonical_post_migration_assertions.sql`                  |                    15 |
| `supabase/tests/canonical_role_simulation.sql`                            |                     4 |
| `supabase/tests/comissao_reabertura_venda_assertions.sql`                 |                     2 |
| `supabase/tests/commission_status_transitions_assertions.sql`             |                     2 |
| `supabase/tests/conquista_territorio_e_conversao_coaching_assertions.sql` |                     6 |
| `supabase/tests/credenciais_grants_diagnostics.sql`                       |                    10 |
| `supabase/tests/cron_jobs_diagnostics.sql`                                |                     0 |
| `supabase/tests/dados_de_teste_diagnostics.sql`                           |                     8 |
| `supabase/tests/db01_default_acl_assertions.sql`                          |                     0 |
| `supabase/tests/grant_anon_nucleo_de_negocio_assertions.sql`              |                    19 |
| `supabase/tests/hardening_catalogo_assertions.sql`                        |                     2 |
| `supabase/tests/internal_edge_job_allowlist_assertions.sql`               |                     1 |
| `supabase/tests/jsonb_pii_varredura_assertions.sql`                       |                     0 |
| `supabase/tests/policy_permissiva_tabela_sensivel_assertions.sql`         |                    16 |
| `supabase/tests/quorum_aprovacao_assertions.sql`                          |                     4 |
| `supabase/tests/quote-to-sale-stress.sql`                                 |                     6 |
| `supabase/tests/quote_to_sale_audit_failure_assertions.sql`               |                     5 |
| `supabase/tests/retry_dispatcher_assertions.sql`                          |                     2 |
| `supabase/tests/revoga_anon_em_ddl_assertions.sql`                        |                     0 |
| `supabase/tests/rls_cadeia_de_dinheiro_assertions.sql`                    |                     6 |
| `supabase/tests/rls_desempenho_por_papel_assertions.sql`                  |                    18 |
| `supabase/tests/rls_test_suite.sql`                                       |                    31 |
| `supabase/tests/role_helpers_matrix_assertions.sql`                       |                     1 |
| `supabase/tests/sales_trigger_profile_assertions.sql`                     |                     1 |
| `supabase/tests/supply_outbox_diagnostics.sql`                            |                     3 |
| `supabase/tests/supply_outbox_estado.sql`                                 |                     4 |
| `supabase/tests/sync_quote_rejection_loss_reason_assertions.sql`          |                     2 |

## Tabelas sem cobertura (ordem alfabética)

- `ab_tests`
- `access_denied_logs`
- `account_activities`
- `account_contacts`
- `account_plans`
- `achievements`
- `active_sessions`
- `activity_audit_logs`
- `activity_goals`
- `ai_agent_runs`
- `ai_narrative_cache`
- `ai_sales_insights`
- `as`
- `asset_usage_logs`
- `audit_log`
- `auto_task_queue_settings`
- `automation_runs`
- `battle_participants`
- `bitrix24_sync_logs`
- `blocked_ips`
- `buying_committee`
- `buying_signals`
- `cadence_ab_assignments`
- `cadence_ab_tests`
- `cadence_advanced_stats`
- `cadence_alert_templates`
- `cadence_enrollment_rules`
- `cadence_enrollments`
- `cadence_funnel_rules`
- `cadence_outcome_rules`
- `cadence_steps`
- `cadences`
- `call_critical_moments`
- `call_intelligence_triggers`
- `call_metric_benchmarks`
- `call_objection_analysis`
- `call_objections`
- `call_question_analysis`
- `call_questions`
- `call_recording_ingest_jobs`
- `call_sentiment_timeline`
- `call_tracking`
- `call_transcripts`
- `category_metrics`
- `challenge_progress`
- `channel_interactions`
- `churn_alert_settings`
- `circuit_breaker_events`
- `client_churn_alerts_state`
- `client_interactions`
- `client_renewals`
- `coaching_scorecard_config`
- `coaching_skill_benchmarks`
- `cohort_analyses`
- `collectible_badges`
- `combo_tracking`
- `committee_coverage_history`
- `committee_extraction_runs`
- `competitive_chat_messages`
- `competitive_seasons`
- `competitor_mentions`
- `competitors_pricing`
- `competitors_registry`
- `consent_records`
- `contact_send_time_profile`
- `conversation_analyses`
- `credit_outbox`
- `critical_moment_notifications`
- `cron_failure_alerts`
- `cron_job_last_run`
- `cron_job_last_run_cursor`
- `cs_tickets`
- `csat_ces_surveys`
- `custom_reports`
- `daily_streak_achievements`
- `dashboard_layouts`
- `data_access_log`
- `data_retention_policies`
- `data_subject_requests`
- `db_rollback_snapshots`
- `dead_letter_replay_audit`
- `deal_chat_history`
- `deal_committee_coverage`
- `deal_health_scores`
- `deal_outcomes`
- `deal_risk_signals`
- `deal_stage_history`
- `deal_stakeholders`
- `deal_velocity_alerts`
- `deal_velocity_predictions`
- `demand_forecasts`
- `designs_inbound`
- `dialer_queue_items`
- `dialer_queues`
- `digital_signatures`
- `document_signers`
- `duplicate_block_logs`
- `edge_job_locks`
- `email_bulk_drafts`
- `email_bulk_jobs`
- `email_engagement_score_history`
- `email_engagement_scores`
- `email_logs`
- `email_opt_outs`
- `email_tracking_events`
- `engagement_score_history`
- `enriched_company_intelligence`
- `error_logs`
- `executive_briefings`
- `expansion_opportunities`
- `expansion_playbooks`
- `experiment_assignments`
- `experiment_variants`
- `experiments`
- `external_seller_map`
- `feature_flags`
- `feed_comments`
- `feed_reactions`
- `follow_up_audit_logs`
- `follow_up_notifications`
- `follow_up_settings`
- `follow_up_templates`
- `follow_up_territory_rules`
- `forecast_deal_contributions`
- `forecast_narrative_dead_letters`
- `geo_access_logs`
- `geo_blocked_regions`
- `geocode_cache`
- `icp_data`
- `icp_parameters`
- `if`
- `inbound_reply_events`
- `integration_autotest_jobs`
- `integration_autotest_settings`
- `integration_health_checks`
- `integration_logs`
- `intent_audit_logs`
- `inventory_levels`
- `ip_whitelist`
- `known_devices`
- `kudos`
- `lead_assignments`
- `lead_churn_risk`
- `lead_detailed_logs`
- `lead_intelligence_metrics`
- `lead_routing_log`
- `lead_routing_rules`
- `lead_score_explanations`
- `lead_score_history`
- `lead_score_trends`
- `lead_scores`
- `lead_source_configs`
- `league_history`
- `league_members`
- `leagues`
- `login_alerts`
- `message_templates`
- `mfa_verification_attempts`
- `migration_log`
- `monthly_sales_summary`
- `mood_entries`
- `mql_qualifications`
- `notification_preferences`
- `objection_library`
- `objections_library`
- `onboarding_journeys`
- `onboarding_steps`
- `outbound_messages`
- `page_analytics`
- `password_history`
- `password_reset_requests`
- `performance_bets`
- `performance_impact_factors`
- `permissions`
- `person_intelligence`
- `personal_assistant_briefings`
- `personal_assistant_nudges`
- `pipeline_coverage_recommendations`
- `pipeline_coverage_snapshots`
- `pipeline_inspection_snapshots`
- `pipeline_inspections`
- `pipeline_stages`
- `pipelines`
- `plan_rollback_ddl`
- `playbook_items`
- `playbook_progress`
- `playbooks`
- `portfolio_settings`
- `price_alerts`
- `price_history`
- `price_protection_rules`
- `pricing_rules`
- `prize_wheel_prizes`
- `product_stock_log`
- `product_usage`
- `product_usage_events`
- `product_usage_summary`
- `progressive_goals`
- `push_subscriptions`
- `qbr_reports`
- `qbr_schedule`
- `query_telemetry`
- `quote_sync_logs`
- `race_badges`
- `race_events`
- `race_overlay_telemetry`
- `race_powerups`
- `race_reactions`
- `race_rivalries_persistent`
- `race_scoring_rules`
- `race_seasons`
- `race_team_members`
- `race_teams`
- `race_unlocks`
- `race_user_daily_checkins`
- `rank_change_notifications`
- `ranking_notifications`
- `rate_limit_logs`
- `rate_limit_settings`
- `reauthentication_requests`
- `renewals`
- `report_embed_rate`
- `report_executions`
- `report_schedules`
- `revenue_forecasts`
- `role_permissions`
- `sale_notifications_audit`
- `sales_battles`
- `sales_enablement_assets`
- `sales_outbox`
- `sales_streaks`
- `sales_territories`
- `salesperson_badges`
- `salesperson_commission_configs`
- `salesperson_custom_field_values`
- `salesperson_leagues`
- `salesperson_performance_telemetry`
- `salesperson_preferences`
- `saved_filters`
- `scheduled_report_runs`
- `scheduled_reports`
- `scheduled_sends`
- `score_change_logs`
- `sdr_alert_configs`
- `security_alert_history`
- `security_alert_settings`
- `security_events`
- `semantic_index`
- `send_time_profiles`
- `sequence_enrollments`
- `sequence_step_assignments`
- `sequence_step_executions`
- `sequence_step_variants`
- `sequence_steps`
- `sequences`
- `session_activity`
- `skill_development_tracks`
- `sla_policies`
- `sla_violations`
- `slow_query_alerts`
- `sms_verification_codes`
- `squad_members`
- `squads`
- `stage_bottleneck_insights`
- `stage_conversion_metrics`
- `stage_inactivity_rules`
- `stage_probabilities`
- `stage_velocity_baselines`
- `stock_movements`
- `supplier_order_items`
- `supplier_orders`
- `supplier_products`
- `supplier_risk_assessments`
- `support_tickets`
- `task_assignments`
- `task_catalog`
- `team_closers`
- `team_custom_fields`
- `tournament_matches`
- `tournament_participants`
- `tournaments`
- `twilio_call_sessions`
- `user_2fa`
- `user_2fa_backup_codes`
- `user_2fa_log`
- `user_app_settings`
- `user_mfa_settings`
- `user_permissions_cache`
- `user_winloss_preferences`
- `v4_callback_alert_settings`
- `v4_callback_alerts`
- `v4_callback_dead_letters`
- `v4_callback_metrics`
- `victory_feed`
- `web_vitals_samples`
- `webauthn_challenges`
- `webhook_allowed_domains`
- `webhook_deliveries`
- `webhook_dispatch_rate`
- `webhook_events`
- `webhook_inbound_dedupe`
- `webhook_inbound_log`
- `webhook_logs`
- `webhook_outbox`
- `webhooks`
- `website_visitor_logs`
- `weekly_challenges`
- `weekly_matchups`
- `whatsapp_conversations`
- `whatsapp_template_versions`
- `win_calibration_buckets`
- `win_loss_analyses`
- `win_loss_insight_comments`
- `win_probability_calibrations`
- `win_probability_deal_calibrations`
- `winloss_alert_settings`
- `winloss_webhook_dead_letters`
- `winloss_webhook_deliveries`
- `winloss_webhook_dispatch_metrics`
- `winloss_webhook_outbox`
- `winloss_webhook_replay_audit`
- `winloss_webhook_replay_invocations`
- `winloss_webhook_subscriptions`
- `workflow_executions`
- `workflow_rules`
- `workflows`
- `xp_adjustments`

## Suíte × tabela (apenas tabelas cobertas)

| Tabela                            | Suites                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `_internal_secrets`               | canonical_post_migration_assertions<br>credenciais_grants_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>supply_outbox_estado                                                                                                                                                                                                                                             |
| `accounts`                        | dados_de_teste_diagnostics                                                                                                                                                                                                                                                                                                                                                           |
| `active_power_ups`                | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `activities`                      | canonical_post_migration_assertions<br>policy_permissiva_tabela_sensivel_assertions                                                                                                                                                                                                                                                                                                  |
| `agenda_events`                   | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `ai_agent_actions`                | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `api_tokens`                      | credenciais_grants_diagnostics<br>rls_test_suite                                                                                                                                                                                                                                                                                                                                     |
| `app_config`                      | canonical_post_migration_assertions<br>dados_de_teste_diagnostics                                                                                                                                                                                                                                                                                                                    |
| `approval_decisions`              | quorum_aprovacao_assertions                                                                                                                                                                                                                                                                                                                                                          |
| `approval_requests`               | quorum_aprovacao_assertions                                                                                                                                                                                                                                                                                                                                                          |
| `approval_workflows`              | quorum_aprovacao_assertions                                                                                                                                                                                                                                                                                                                                                          |
| `audit_logs`                      | quote_to_sale_audit_failure_assertions                                                                                                                                                                                                                                                                                                                                               |
| `automation_workflows`            | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `available_spins`                 | credenciais_grants_diagnostics                                                                                                                                                                                                                                                                                                                                                       |
| `buying_committee_members`        | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `cadence_tasks`                   | cadence_tasks_status_check_assertions                                                                                                                                                                                                                                                                                                                                                |
| `call_coaching_scorecards`        | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `call_conversation_metrics`       | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `call_insights`                   | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `call_logs`                       | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `call_recordings`                 | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `campaign_health_alerts`          | canonical_post_migration_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `channel_credentials`             | credenciais_grants_diagnostics                                                                                                                                                                                                                                                                                                                                                       |
| `chat_conversations`              | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `chat_messages`                   | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `client_portfolio`                | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions                                                                                                                                                                                                                                                                                              |
| `clients`                         | canonical_post_migration_assertions<br>canonical_role_simulation<br>dados_de_teste_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>rls_test_suite                                                                                                                                                                          |
| `coaching_actions`                | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `coaching_opportunities`          | rls_desempenho_por_papel_assertions<br>rls_test_suite                                                                                                                                                                                                                                                                                                                                |
| `coaching_sessions`               | conquista_territorio_e_conversao_coaching_assertions<br>rls_test_suite                                                                                                                                                                                                                                                                                                               |
| `commercial_approval_requests`    | rls_desempenho_por_papel_assertions<br>rls_test_suite                                                                                                                                                                                                                                                                                                                                |
| `commission_bonus_awards`         | award_bonus_if_eligible_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>rls_cadeia_de_dinheiro_assertions                                                                                                                                                                                                                   |
| `commission_bonuses`              | award_bonus_if_eligible_assertions                                                                                                                                                                                                                                                                                                                                                   |
| `commission_rules`                | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `commissions`                     | comissao_reabertura_venda_assertions<br>commission_status_transitions_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>rls_cadeia_de_dinheiro_assertions<br>rls_test_suite                                                                                                                                                   |
| `contact_engagement_score`        | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `daily_challenge_progress`        | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `daily_challenge_rotations`       | grant_anon_nucleo_de_negocio_assertions                                                                                                                                                                                                                                                                                                                                              |
| `daily_challenges`                | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `daily_metrics`                   | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `deal_health_history`             | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `deal_probability_scores`         | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `deal_stage_transitions`          | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `edge_call_failures`              | quote_to_sale_audit_failure_assertions                                                                                                                                                                                                                                                                                                                                               |
| `edge_retry_events`               | retry_dispatcher_assertions<br>supply_outbox_diagnostics                                                                                                                                                                                                                                                                                                                             |
| `embedded_report_tokens`          | credenciais_grants_diagnostics                                                                                                                                                                                                                                                                                                                                                       |
| `entity_versions`                 | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `for`                             | canonical_role_simulation                                                                                                                                                                                                                                                                                                                                                            |
| `forecast_accuracy`               | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `forecast_confidence_scores`      | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `forecast_snapshots`              | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `integration_connections`         | credenciais_grants_diagnostics                                                                                                                                                                                                                                                                                                                                                       |
| `integration_secret_refs`         | credenciais_grants_diagnostics                                                                                                                                                                                                                                                                                                                                                       |
| `internal_edge_job_allowlist`     | bitrix_fora_do_ecossistema_assertions<br>internal_edge_job_allowlist_assertions                                                                                                                                                                                                                                                                                                      |
| `login_attempts`                  | canonical_post_migration_assertions<br>canonical_role_simulation<br>hardening_catalogo_assertions                                                                                                                                                                                                                                                                                    |
| `maintenance_log`                 | canonical_post_migration_assertions<br>canonical_role_simulation<br>hardening_catalogo_assertions                                                                                                                                                                                                                                                                                    |
| `notifications`                   | retry_dispatcher_assertions<br>supply_outbox_diagnostics                                                                                                                                                                                                                                                                                                                             |
| `nps_surveys`                     | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `order_items`                     | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>supply_outbox_estado                                                                                                                                                                                                                                                                      |
| `order_status_events`             | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions                                                                                                                                                                                                                                                                                              |
| `orders`                          | dados_de_teste_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quote-to-sale-stress<br>rls_cadeia_de_dinheiro_assertions<br>supply_outbox_estado                                                                                                                                                                           |
| `prize_wheel_spins`               | canonical_post_migration_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `products`                        | canonical_post_migration_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `prospect_cadences`               | auto_enroll_log_assertions                                                                                                                                                                                                                                                                                                                                                           |
| `quota_attainment_actions`        | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `quota_attainment_alerts`         | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `quota_attainment_forecasts`      | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `quota_attainment_predictions`    | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `quote_conversion_audit`          | grant_anon_nucleo_de_negocio_assertions                                                                                                                                                                                                                                                                                                                                              |
| `quote_items`                     | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quote-to-sale-stress<br>quote_to_sale_audit_failure_assertions                                                                                                                                                                                                                            |
| `quote_sync_inbound_log`          | grant_anon_nucleo_de_negocio_assertions                                                                                                                                                                                                                                                                                                                                              |
| `quotes`                          | dados_de_teste_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quote-to-sale-stress<br>quote_to_sale_audit_failure_assertions<br>rls_cadeia_de_dinheiro_assertions<br>sync_quote_rejection_loss_reason_assertions                                                                                                          |
| `quotes_inbound`                  | grant_anon_nucleo_de_negocio_assertions                                                                                                                                                                                                                                                                                                                                              |
| `race_cars`                       | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `race_daily_snapshots`            | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `race_user_preferences`           | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `report_embed_tokens`             | credenciais_grants_diagnostics<br>grant_anon_nucleo_de_negocio_assertions                                                                                                                                                                                                                                                                                                            |
| `roles`                           | credenciais_grants_diagnostics                                                                                                                                                                                                                                                                                                                                                       |
| `sales`                           | canonical_post_migration_assertions<br>comissao_reabertura_venda_assertions<br>conquista_territorio_e_conversao_coaching_assertions<br>dados_de_teste_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>rls_cadeia_de_dinheiro_assertions<br>sales_trigger_profile_assertions<br>sync_quote_rejection_loss_reason_assertions |
| `sales_goals`                     | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions                                                                                                                                                                                                                                                                                              |
| `salespeople`                     | award_bonus_if_eligible_assertions<br>conquista_territorio_e_conversao_coaching_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quote-to-sale-stress<br>rls_cadeia_de_dinheiro_assertions                                                                                                                                   |
| `salesperson_coaching_aggregates` | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `salesperson_xp`                  | canonical_post_migration_assertions<br>dados_de_teste_diagnostics                                                                                                                                                                                                                                                                                                                    |
| `sdr_alert_history`               | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `sdr_performance_settings`        | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `skill_assessments`               | rls_desempenho_por_papel_assertions                                                                                                                                                                                                                                                                                                                                                  |
| `status_transitions`              | commission_status_transitions_assertions                                                                                                                                                                                                                                                                                                                                             |
| `suppliers`                       | canonical_post_migration_assertions<br>policy_permissiva_tabela_sensivel_assertions                                                                                                                                                                                                                                                                                                  |
| `supply_outbox`                   | supply_outbox_diagnostics<br>supply_outbox_estado                                                                                                                                                                                                                                                                                                                                    |
| `tasks`                           | cadence_tasks_status_check_assertions                                                                                                                                                                                                                                                                                                                                                |
| `teams`                           | canonical_post_migration_assertions<br>policy_permissiva_tabela_sensivel_assertions                                                                                                                                                                                                                                                                                                  |
| `territories`                     | conquista_territorio_e_conversao_coaching_assertions                                                                                                                                                                                                                                                                                                                                 |
| `territory_history`               | conquista_territorio_e_conversao_coaching_assertions                                                                                                                                                                                                                                                                                                                                 |
| `to`                              | canonical_post_migration_assertions<br>conquista_territorio_e_conversao_coaching_assertions<br>quote-to-sale-stress<br>rls_test_suite                                                                                                                                                                                                                                                |
| `user_roles`                      | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quorum_aprovacao_assertions<br>quote-to-sale-stress<br>quote_to_sale_audit_failure_assertions<br>role_helpers_matrix_assertions                                                                                                                                                           |
| `webauthn_credentials`            | credenciais_grants_diagnostics                                                                                                                                                                                                                                                                                                                                                       |
| `win_loss_insights`               | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `win_loss_patterns`               | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `winloss_webhook_alerts`          | rls_test_suite                                                                                                                                                                                                                                                                                                                                                                       |
| `xp_history`                      | canonical_post_migration_assertions<br>dados_de_teste_diagnostics                                                                                                                                                                                                                                                                                                                    |
