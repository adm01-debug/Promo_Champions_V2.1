# Matriz de cobertura — suites SQL × tabelas public

Gerado por `scripts/sql-coverage-matrix.mjs` em 2026-12-31.

- Tabelas `public.*` criadas em migrations: **456**
- Tocadas por ao menos uma suite: **178**
- Sem nenhuma referência nas suites: **278**

## Cobertura por suite

| Suite | Tabelas referenciadas |
| --- | ---: |
| `supabase/tests/acesso_segue_o_dp_assertions.sql` | 5 |
| `supabase/tests/administrador_corrige_marca_de_teste_assertions.sql` | 13 |
| `supabase/tests/anon-grant-estado.sql` | 1 |
| `supabase/tests/apagar_orcamento_leva_prova_e_cadencia_assertions.sql` | 1 |
| `supabase/tests/aprovacao_orcamento_email_rn24_assertions.sql` | 7 |
| `supabase/tests/aprovador_previsto_assertions.sql` | 7 |
| `supabase/tests/arena_metas_e_ultrapassagem_assertions.sql` | 5 |
| `supabase/tests/auto_enroll_log_assertions.sql` | 2 |
| `supabase/tests/auto_pause_cadence_on_response_assertions.sql` | 8 |
| `supabase/tests/aviso_de_comissao_paga_assertions.sql` | 8 |
| `supabase/tests/aviso_venda_fechada_trigger_assertions.sql` | 4 |
| `supabase/tests/avisos_antigos_como_historico_assertions.sql` | 7 |
| `supabase/tests/award_bonus_if_eligible_assertions.sql` | 4 |
| `supabase/tests/bitrix_fora_do_ecossistema_assertions.sql` | 1 |
| `supabase/tests/cadence_tasks_status_check_assertions.sql` | 2 |
| `supabase/tests/cancelamento_de_pedido_assertions.sql` | 17 |
| `supabase/tests/canonical_post_migration_assertions.sql` | 16 |
| `supabase/tests/canonical_role_simulation.sql` | 4 |
| `supabase/tests/champions_fato_sem_destino_fica_na_outbox_assertions.sql` | 5 |
| `supabase/tests/cliente_respondeu_assertions.sql` | 10 |
| `supabase/tests/combo_liga_escrita_direta_assertions.sql` | 4 |
| `supabase/tests/comissao_reabertura_venda_assertions.sql` | 3 |
| `supabase/tests/comissao_regras_resolucao_assertions.sql` | 3 |
| `supabase/tests/commission_status_transitions_assertions.sql` | 2 |
| `supabase/tests/concede_badges_assertions.sql` | 16 |
| `supabase/tests/conquista_territorio_e_conversao_coaching_assertions.sql` | 7 |
| `supabase/tests/create_channel_credential_assertions.sql` | 3 |
| `supabase/tests/credenciais_grants_diagnostics.sql` | 10 |
| `supabase/tests/cron_jobs_diagnostics.sql` | 0 |
| `supabase/tests/csp_violation_reports_assertions.sql` | 1 |
| `supabase/tests/dados_de_teste_diagnostics.sql` | 8 |
| `supabase/tests/db01_default_acl_assertions.sql` | 0 |
| `supabase/tests/dedup_updated_at_e_indices_assertions.sql` | 6 |
| `supabase/tests/desfecho_da_venda_assertions.sql` | 3 |
| `supabase/tests/etapas_do_pedido_assertions.sql` | 7 |
| `supabase/tests/follow_up_rotina_diaria_assertions.sql` | 8 |
| `supabase/tests/funcoes_internas_sem_execute_assertions.sql` | 0 |
| `supabase/tests/grant_anon_nucleo_de_negocio_assertions.sql` | 20 |
| `supabase/tests/grant_anon_views_telemetria_assertions.sql` | 0 |
| `supabase/tests/gravacoes_que_sempre_falham_assertions.sql` | 9 |
| `supabase/tests/hardening_catalogo_assertions.sql` | 2 |
| `supabase/tests/icp_nativo_sem_bitrix_assertions.sql` | 3 |
| `supabase/tests/integridade_comercial_assertions.sql` | 13 |
| `supabase/tests/integridade_tabelas_com_dados_assertions.sql` | 24 |
| `supabase/tests/internal_edge_job_allowlist_assertions.sql` | 1 |
| `supabase/tests/item_sem_valor_assertions.sql` | 12 |
| `supabase/tests/jsonb_pii_varredura_assertions.sql` | 0 |
| `supabase/tests/lembrete_da_aprovacao_assertions.sql` | 9 |
| `supabase/tests/ligacao_hello_historico_assertions.sql` | 4 |
| `supabase/tests/modo_fiscal_a_conferir_assertions.sql` | 7 |
| `supabase/tests/orcamento_pediu_mudanca_assertions.sql` | 11 |
| `supabase/tests/orcamento_reaberto_no_gifts_assertions.sql` | 12 |
| `supabase/tests/origem_de_embed_permitida_assertions.sql` | 1 |
| `supabase/tests/par_com_o_dp_assertions.sql` | 5 |
| `supabase/tests/pedido_formalizado_barramento_assertions.sql` | 11 |
| `supabase/tests/policy_permissiva_tabela_sensivel_assertions.sql` | 16 |
| `supabase/tests/porta_indicadores_360_assertions.sql` | 1 |
| `supabase/tests/premio_rank_top_mesma_regra_assertions.sql` | 4 |
| `supabase/tests/process_weekly_league_reset_guard_assertions.sql` | 1 |
| `supabase/tests/quem_grava_cada_item_assertions.sql` | 11 |
| `supabase/tests/quorum_aprovacao_assertions.sql` | 4 |
| `supabase/tests/quote-to-sale-stress.sql` | 7 |
| `supabase/tests/quote_to_sale_audit_failure_assertions.sql` | 5 |
| `supabase/tests/retorno_de_pos_venda_assertions.sql` | 4 |
| `supabase/tests/retry_dispatcher_assertions.sql` | 2 |
| `supabase/tests/revoga_anon_em_ddl_assertions.sql` | 0 |
| `supabase/tests/rls_cadeia_de_dinheiro_assertions.sql` | 6 |
| `supabase/tests/rls_desempenho_por_papel_assertions.sql` | 18 |
| `supabase/tests/rls_test_suite.sql` | 31 |
| `supabase/tests/role_helpers_matrix_assertions.sql` | 1 |
| `supabase/tests/saida_de_um_pedido_de_teste_assertions.sql` | 9 |
| `supabase/tests/sales_outbox_constraint_assertions.sql` | 2 |
| `supabase/tests/sales_trigger_profile_assertions.sql` | 2 |
| `supabase/tests/sinal_e_modo_fiscal_assertions.sql` | 8 |
| `supabase/tests/situacao_da_conta_assertions.sql` | 3 |
| `supabase/tests/supply_outbox_diagnostics.sql` | 3 |
| `supabase/tests/supply_outbox_estado.sql` | 5 |
| `supabase/tests/supply_outbox_leva_empresa_do_singu_assertions.sql` | 3 |
| `supabase/tests/sync_quote_rejection_loss_reason_assertions.sql` | 2 |
| `supabase/tests/sync_quote_status_oficial_assertions.sql` | 4 |
| `supabase/tests/sync_weekly_xp_assertions.sql` | 6 |
| `supabase/tests/telas_so_dado_real_assertions.sql` | 18 |
| `supabase/tests/v4_callback_contrato_gifts_assertions.sql` | 4 |
| `supabase/tests/varredura_so_pelo_servidor_assertions.sql` | 2 |
| `supabase/tests/venda_de_teste_fora_do_dinheiro_assertions.sql` | 13 |
| `supabase/tests/vendedor_e_pedido_de_teste_assertions.sql` | 13 |
| `supabase/tests/vendedor_ve_o_que_e_dele_assertions.sql` | 15 |
| `supabase/tests/xp_do_admin_chega_ao_vendedor_assertions.sql` | 5 |

## Tabelas sem cobertura (ordem alfabética)

- `ab_tests`
- `access_denied_logs`
- `account_activities`
- `account_plans`
- `achievements`
- `activity_audit_logs`
- `activity_goals`
- `ai_agent_runs`
- `ai_narrative_cache`
- `ai_sales_insights`
- `alteracao_pedido_decisao`
- `as`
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
- `cadence_enrollments`
- `cadence_outcome_rules`
- `cadence_versions`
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
- `churn_alert_settings`
- `circuit_breaker_events`
- `client_renewals`
- `coaching_scorecard_config`
- `coaching_skill_benchmarks`
- `cohort_analyses`
- `comercial_alcada_desconto`
- `comercial_alcada_desconto_historico`
- `comercial_excecao`
- `comercial_excecao_historico`
- `comercial_parametro_orcamento`
- `comercial_periodo_pico`
- `comercial_politica`
- `comercial_politica_avaliacao`
- `comercial_politica_versao`
- `committee_coverage_history`
- `committee_extraction_runs`
- `competitive_seasons`
- `competitor_mentions`
- `consent_records`
- `contact_send_time_profile`
- `contratos_produzidos`
- `conversation_analyses`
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
- `deal_risk_signals`
- `deal_velocity_alerts`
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
- `error_log_alerts`
- `executive_briefings`
- `expansion_opportunities`
- `expansion_playbooks`
- `experiment_assignments`
- `experiment_variants`
- `experiments`
- `feature_flags`
- `feed_comments`
- `follow_up_notifications`
- `follow_up_templates`
- `follow_up_territory_rules`
- `forecast_deal_contributions`
- `forecast_narrative_dead_letters`
- `geo_access_logs`
- `geo_blocked_regions`
- `geocode_cache`
- `if`
- `inbound_reply_events`
- `integration_autotest_jobs`
- `integration_autotest_settings`
- `integration_health_checks`
- `integration_logs`
- `inventory_levels`
- `ip_whitelist`
- `known_devices`
- `kudos`
- `lead_assignments`
- `lead_churn_risk`
- `lead_detailed_logs`
- `lead_intelligence_metrics`
- `lead_routing_log`
- `lead_score_explanations`
- `lead_score_trends`
- `lead_source_configs`
- `league_history`
- `login_alerts`
- `message_templates`
- `mfa_verification_attempts`
- `migration_log`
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
- `price_history`
- `price_protection_rules`
- `pricing_rules`
- `prize_wheel_prizes`
- `product_stock_log`
- `product_usage`
- `product_usage_events`
- `product_usage_summary`
- `push_subscriptions`
- `qbr_reports`
- `qbr_schedule`
- `query_telemetry`
- `quote_sync_logs`
- `race_badges`
- `race_overlay_telemetry`
- `race_reactions`
- `race_rivalries_persistent`
- `race_scoring_rules`
- `race_team_members`
- `race_teams`
- `race_unlocks`
- `race_user_daily_checkins`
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
- `sales_battles`
- `sales_streaks`
- `sales_territories`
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
- `semantic_index`
- `send_time_profiles`
- `sequence_enrollments`
- `sequence_step_assignments`
- `sequence_step_executions`
- `sequence_step_variants`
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
- `supplier_order_items`
- `supplier_orders`
- `supplier_products`
- `supplier_risk_assessments`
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
- `v4_callback_metrics`
- `web_vitals_samples`
- `webauthn_challenges`
- `webhook_allowed_domains`
- `webhook_deliveries`
- `webhook_dispatch_rate`
- `webhook_events`
- `webhook_inbound_dedupe`
- `webhook_logs`
- `website_visitor_logs`
- `weekly_challenges`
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

## Suíte × tabela (apenas tabelas cobertas)

| Tabela | Suites |
| --- | --- |
| `_internal_secrets` | canonical_post_migration_assertions<br>create_channel_credential_assertions<br>credenciais_grants_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>supply_outbox_estado |
| `account_contacts` | dedup_updated_at_e_indices_assertions |
| `accounts` | dados_de_teste_diagnostics<br>dedup_updated_at_e_indices_assertions |
| `active_power_ups` | rls_test_suite |
| `active_sessions` | integridade_tabelas_com_dados_assertions |
| `activities` | canonical_post_migration_assertions<br>concede_badges_assertions<br>integridade_tabelas_com_dados_assertions<br>policy_permissiva_tabela_sensivel_assertions |
| `agenda_events` | retorno_de_pos_venda_assertions<br>rls_test_suite |
| `ai_agent_actions` | rls_test_suite |
| `alteracao_pedido` | aprovador_previsto_assertions<br>cancelamento_de_pedido_assertions |
| `alteracao_pedido_aprovador` | aprovador_previsto_assertions<br>item_sem_valor_assertions<br>modo_fiscal_a_conferir_assertions<br>quem_grava_cada_item_assertions |
| `api_tokens` | credenciais_grants_diagnostics<br>gravacoes_que_sempre_falham_assertions<br>rls_test_suite |
| `app_config` | canonical_post_migration_assertions<br>concede_badges_assertions<br>dados_de_teste_diagnostics<br>lembrete_da_aprovacao_assertions |
| `approval_decisions` | quorum_aprovacao_assertions |
| `approval_requests` | quorum_aprovacao_assertions |
| `approval_workflows` | quorum_aprovacao_assertions |
| `asset_usage_logs` | vendedor_ve_o_que_e_dele_assertions |
| `audit_logs` | aprovador_previsto_assertions<br>gravacoes_que_sempre_falham_assertions<br>integridade_tabelas_com_dados_assertions<br>quote_to_sale_audit_failure_assertions<br>varredura_so_pelo_servidor_assertions |
| `automation_workflows` | rls_test_suite |
| `available_spins` | credenciais_grants_diagnostics |
| `buying_committee_members` | rls_test_suite |
| `cadence_enrollment_rules` | orcamento_reaberto_no_gifts_assertions |
| `cadence_funnel_rules` | vendedor_ve_o_que_e_dele_assertions |
| `cadence_steps` | auto_pause_cadence_on_response_assertions<br>cliente_respondeu_assertions<br>orcamento_pediu_mudanca_assertions<br>orcamento_reaberto_no_gifts_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `cadence_tasks` | auto_pause_cadence_on_response_assertions<br>cadence_tasks_status_check_assertions<br>cliente_respondeu_assertions<br>integridade_comercial_assertions<br>orcamento_pediu_mudanca_assertions<br>orcamento_reaberto_no_gifts_assertions |
| `cadences` | auto_pause_cadence_on_response_assertions<br>cliente_respondeu_assertions<br>orcamento_pediu_mudanca_assertions<br>orcamento_reaberto_no_gifts_assertions<br>telas_so_dado_real_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `calendario_feriado` | lembrete_da_aprovacao_assertions |
| `call_coaching_scorecards` | rls_desempenho_por_papel_assertions |
| `call_conversation_metrics` | rls_desempenho_por_papel_assertions |
| `call_insights` | rls_test_suite |
| `call_logs` | rls_test_suite |
| `call_recordings` | rls_test_suite |
| `campaign_health_alerts` | canonical_post_migration_assertions |
| `channel_credentials` | create_channel_credential_assertions<br>credenciais_grants_diagnostics |
| `channel_interactions` | auto_pause_cadence_on_response_assertions |
| `chat_conversations` | rls_test_suite |
| `chat_messages` | rls_test_suite |
| `client_churn_alerts_state` | vendedor_ve_o_que_e_dele_assertions |
| `client_interactions` | ligacao_hello_historico_assertions<br>orcamento_reaberto_no_gifts_assertions |
| `client_portfolio` | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions |
| `clients` | administrador_corrige_marca_de_teste_assertions<br>canonical_post_migration_assertions<br>canonical_role_simulation<br>dados_de_teste_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>icp_nativo_sem_bitrix_assertions<br>ligacao_hello_historico_assertions<br>orcamento_reaberto_no_gifts_assertions<br>pedido_formalizado_barramento_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>rls_test_suite<br>telas_so_dado_real_assertions<br>venda_de_teste_fora_do_dinheiro_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `coaching_actions` | rls_test_suite |
| `coaching_opportunities` | rls_desempenho_por_papel_assertions<br>rls_test_suite |
| `coaching_sessions` | conquista_territorio_e_conversao_coaching_assertions<br>rls_test_suite |
| `collectible_badges` | concede_badges_assertions |
| `combo_tracking` | combo_liga_escrita_direta_assertions |
| `commercial_approval_requests` | rls_desempenho_por_papel_assertions<br>rls_test_suite |
| `commission_bonus_awards` | award_bonus_if_eligible_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>premio_rank_top_mesma_regra_assertions<br>rls_cadeia_de_dinheiro_assertions<br>venda_de_teste_fora_do_dinheiro_assertions |
| `commission_bonuses` | award_bonus_if_eligible_assertions<br>premio_rank_top_mesma_regra_assertions<br>venda_de_teste_fora_do_dinheiro_assertions |
| `commission_rules` | comissao_regras_resolucao_assertions<br>rls_test_suite |
| `commissions` | administrador_corrige_marca_de_teste_assertions<br>aviso_de_comissao_paga_assertions<br>cancelamento_de_pedido_assertions<br>comissao_reabertura_venda_assertions<br>comissao_regras_resolucao_assertions<br>commission_status_transitions_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>integridade_comercial_assertions<br>item_sem_valor_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>rls_cadeia_de_dinheiro_assertions<br>rls_test_suite<br>venda_de_teste_fora_do_dinheiro_assertions |
| `competitive_chat_messages` | aviso_venda_fechada_trigger_assertions<br>integridade_comercial_assertions |
| `competitors_pricing` | gravacoes_que_sempre_falham_assertions |
| `competitors_registry` | gravacoes_que_sempre_falham_assertions |
| `contact_engagement_score` | rls_test_suite |
| `credit_outbox` | administrador_corrige_marca_de_teste_assertions<br>cancelamento_de_pedido_assertions<br>integridade_tabelas_com_dados_assertions<br>saida_de_um_pedido_de_teste_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `csp_violation_reports` | csp_violation_reports_assertions |
| `daily_challenge_progress` | concede_badges_assertions<br>integridade_tabelas_com_dados_assertions<br>rls_test_suite |
| `daily_challenge_rotations` | grant_anon_nucleo_de_negocio_assertions |
| `daily_challenges` | concede_badges_assertions<br>rls_test_suite |
| `daily_metrics` | rls_test_suite |
| `deal_health_history` | integridade_tabelas_com_dados_assertions<br>rls_desempenho_por_papel_assertions |
| `deal_health_scores` | integridade_tabelas_com_dados_assertions |
| `deal_outcomes` | desfecho_da_venda_assertions<br>integridade_comercial_assertions<br>orcamento_reaberto_no_gifts_assertions |
| `deal_probability_scores` | integridade_tabelas_com_dados_assertions<br>rls_desempenho_por_papel_assertions |
| `deal_stage_history` | integridade_tabelas_com_dados_assertions |
| `deal_stage_transitions` | integridade_tabelas_com_dados_assertions<br>orcamento_reaberto_no_gifts_assertions<br>rls_desempenho_por_papel_assertions |
| `deal_stakeholders` | integridade_tabelas_com_dados_assertions |
| `deal_velocity_predictions` | integridade_tabelas_com_dados_assertions |
| `edge_call_failures` | quote_to_sale_audit_failure_assertions |
| `edge_retry_events` | integridade_comercial_assertions<br>retry_dispatcher_assertions<br>supply_outbox_diagnostics |
| `embedded_report_tokens` | credenciais_grants_diagnostics<br>origem_de_embed_permitida_assertions |
| `entity_versions` | rls_desempenho_por_papel_assertions |
| `error_logs` | grant_anon_nucleo_de_negocio_assertions |
| `evento_destinos` | avisos_antigos_como_historico_assertions<br>champions_fato_sem_destino_fica_na_outbox_assertions<br>saida_de_um_pedido_de_teste_assertions |
| `evento_inbox` | acesso_segue_o_dp_assertions<br>cancelamento_de_pedido_assertions<br>cliente_respondeu_assertions<br>ligacao_hello_historico_assertions<br>modo_fiscal_a_conferir_assertions<br>par_com_o_dp_assertions<br>quem_grava_cada_item_assertions<br>sinal_e_modo_fiscal_assertions |
| `evento_inbox_erros` | etapas_do_pedido_assertions<br>ligacao_hello_historico_assertions |
| `evento_publicacao_falha` | avisos_antigos_como_historico_assertions<br>champions_fato_sem_destino_fica_na_outbox_assertions<br>pedido_formalizado_barramento_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `external_seller_map` | sync_quote_status_oficial_assertions |
| `feed_reactions` | concede_badges_assertions |
| `follow_up_audit_logs` | follow_up_rotina_diaria_assertions |
| `follow_up_settings` | follow_up_rotina_diaria_assertions |
| `for` | canonical_role_simulation |
| `forecast_accuracy` | rls_desempenho_por_papel_assertions |
| `forecast_confidence_scores` | rls_desempenho_por_papel_assertions |
| `forecast_snapshots` | rls_desempenho_por_papel_assertions |
| `icp_data` | icp_nativo_sem_bitrix_assertions |
| `icp_parameters` | icp_nativo_sem_bitrix_assertions |
| `indicadores_360_chaves` | porta_indicadores_360_assertions |
| `integration_connections` | credenciais_grants_diagnostics |
| `integration_secret_refs` | create_channel_credential_assertions<br>credenciais_grants_diagnostics |
| `intent_audit_logs` | vendedor_ve_o_que_e_dele_assertions |
| `internal_edge_job_allowlist` | bitrix_fora_do_ecossistema_assertions<br>internal_edge_job_allowlist_assertions |
| `lead_routing_rules` | telas_so_dado_real_assertions |
| `lead_score_history` | integridade_tabelas_com_dados_assertions |
| `lead_scores` | dedup_updated_at_e_indices_assertions<br>follow_up_rotina_diaria_assertions<br>integridade_tabelas_com_dados_assertions |
| `league_members` | combo_liga_escrita_direta_assertions<br>concede_badges_assertions<br>sync_weekly_xp_assertions |
| `leagues` | combo_liga_escrita_direta_assertions<br>concede_badges_assertions<br>sync_weekly_xp_assertions |
| `login_attempts` | canonical_post_migration_assertions<br>canonical_role_simulation<br>hardening_catalogo_assertions |
| `maintenance_log` | canonical_post_migration_assertions<br>canonical_role_simulation<br>hardening_catalogo_assertions |
| `monthly_sales_summary` | telas_so_dado_real_assertions |
| `mood_entries` | gravacoes_que_sempre_falham_assertions |
| `notifications` | acesso_segue_o_dp_assertions<br>aprovador_previsto_assertions<br>aviso_de_comissao_paga_assertions<br>aviso_venda_fechada_trigger_assertions<br>cancelamento_de_pedido_assertions<br>cliente_respondeu_assertions<br>etapas_do_pedido_assertions<br>follow_up_rotina_diaria_assertions<br>integridade_tabelas_com_dados_assertions<br>item_sem_valor_assertions<br>lembrete_da_aprovacao_assertions<br>modo_fiscal_a_conferir_assertions<br>orcamento_pediu_mudanca_assertions<br>par_com_o_dp_assertions<br>quem_grava_cada_item_assertions<br>retry_dispatcher_assertions<br>sinal_e_modo_fiscal_assertions<br>supply_outbox_diagnostics<br>telas_so_dado_real_assertions<br>vendedor_e_pedido_de_teste_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `nps_surveys` | rls_desempenho_por_papel_assertions |
| `orcamento_mudanca` | lembrete_da_aprovacao_assertions<br>orcamento_pediu_mudanca_assertions |
| `order_items` | administrador_corrige_marca_de_teste_assertions<br>cancelamento_de_pedido_assertions<br>etapas_do_pedido_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>integridade_comercial_assertions<br>item_sem_valor_assertions<br>modo_fiscal_a_conferir_assertions<br>pedido_formalizado_barramento_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quem_grava_cada_item_assertions<br>saida_de_um_pedido_de_teste_assertions<br>supply_outbox_estado<br>supply_outbox_leva_empresa_do_singu_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `order_status_events` | grant_anon_nucleo_de_negocio_assertions<br>integridade_tabelas_com_dados_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>sinal_e_modo_fiscal_assertions |
| `orders` | administrador_corrige_marca_de_teste_assertions<br>aprovador_previsto_assertions<br>aviso_de_comissao_paga_assertions<br>avisos_antigos_como_historico_assertions<br>cancelamento_de_pedido_assertions<br>dados_de_teste_diagnostics<br>etapas_do_pedido_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>integridade_comercial_assertions<br>integridade_tabelas_com_dados_assertions<br>item_sem_valor_assertions<br>modo_fiscal_a_conferir_assertions<br>pedido_formalizado_barramento_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quem_grava_cada_item_assertions<br>quote-to-sale-stress<br>rls_cadeia_de_dinheiro_assertions<br>saida_de_um_pedido_de_teste_assertions<br>sales_outbox_constraint_assertions<br>sinal_e_modo_fiscal_assertions<br>supply_outbox_estado<br>supply_outbox_leva_empresa_do_singu_assertions<br>telas_so_dado_real_assertions<br>venda_de_teste_fora_do_dinheiro_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `outbox` | administrador_corrige_marca_de_teste_assertions<br>aprovacao_orcamento_email_rn24_assertions<br>avisos_antigos_como_historico_assertions<br>cancelamento_de_pedido_assertions<br>champions_fato_sem_destino_fica_na_outbox_assertions<br>integridade_comercial_assertions<br>pedido_formalizado_barramento_assertions<br>saida_de_um_pedido_de_teste_assertions<br>supply_outbox_estado<br>vendedor_e_pedido_de_teste_assertions |
| `outbox_entregas` | avisos_antigos_como_historico_assertions<br>champions_fato_sem_destino_fica_na_outbox_assertions |
| `pedido_envio_parcial` | cancelamento_de_pedido_assertions |
| `pedido_fato` | cancelamento_de_pedido_assertions<br>etapas_do_pedido_assertions<br>quem_grava_cada_item_assertions<br>sinal_e_modo_fiscal_assertions |
| `performance_bets` | telas_so_dado_real_assertions |
| `price_alerts` | gravacoes_que_sempre_falham_assertions |
| `private` | acesso_segue_o_dp_assertions<br>administrador_corrige_marca_de_teste_assertions<br>anon-grant-estado<br>aprovador_previsto_assertions<br>arena_metas_e_ultrapassagem_assertions<br>auto_enroll_log_assertions<br>auto_pause_cadence_on_response_assertions<br>aviso_de_comissao_paga_assertions<br>avisos_antigos_como_historico_assertions<br>cancelamento_de_pedido_assertions<br>canonical_post_migration_assertions<br>champions_fato_sem_destino_fica_na_outbox_assertions<br>cliente_respondeu_assertions<br>comissao_reabertura_venda_assertions<br>comissao_regras_resolucao_assertions<br>concede_badges_assertions<br>conquista_territorio_e_conversao_coaching_assertions<br>desfecho_da_venda_assertions<br>follow_up_rotina_diaria_assertions<br>item_sem_valor_assertions<br>lembrete_da_aprovacao_assertions<br>modo_fiscal_a_conferir_assertions<br>par_com_o_dp_assertions<br>pedido_formalizado_barramento_assertions<br>quem_grava_cada_item_assertions<br>saida_de_um_pedido_de_teste_assertions<br>sales_trigger_profile_assertions<br>sinal_e_modo_fiscal_assertions<br>situacao_da_conta_assertions<br>sync_weekly_xp_assertions<br>telas_so_dado_real_assertions<br>v4_callback_contrato_gifts_assertions<br>venda_de_teste_fora_do_dinheiro_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `prize_wheel_spins` | canonical_post_migration_assertions<br>concede_badges_assertions |
| `products` | canonical_post_migration_assertions<br>gravacoes_que_sempre_falham_assertions<br>integridade_comercial_assertions |
| `progressive_goals` | arena_metas_e_ultrapassagem_assertions<br>venda_de_teste_fora_do_dinheiro_assertions |
| `prospect_cadences` | auto_enroll_log_assertions<br>auto_pause_cadence_on_response_assertions<br>cliente_respondeu_assertions<br>orcamento_pediu_mudanca_assertions<br>orcamento_reaberto_no_gifts_assertions<br>telas_so_dado_real_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `quota_attainment_actions` | rls_desempenho_por_papel_assertions |
| `quota_attainment_alerts` | rls_desempenho_por_papel_assertions |
| `quota_attainment_forecasts` | rls_desempenho_por_papel_assertions |
| `quota_attainment_predictions` | rls_desempenho_por_papel_assertions |
| `quote_client_approval_evidence` | apagar_orcamento_leva_prova_e_cadencia_assertions<br>aprovacao_orcamento_email_rn24_assertions<br>item_sem_valor_assertions<br>lembrete_da_aprovacao_assertions<br>pedido_formalizado_barramento_assertions<br>quote-to-sale-stress<br>v4_callback_contrato_gifts_assertions |
| `quote_conversion_audit` | grant_anon_nucleo_de_negocio_assertions<br>integridade_tabelas_com_dados_assertions |
| `quote_items` | grant_anon_nucleo_de_negocio_assertions<br>integridade_comercial_assertions<br>item_sem_valor_assertions<br>pedido_formalizado_barramento_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quote-to-sale-stress<br>quote_to_sale_audit_failure_assertions |
| `quote_sync_inbound_log` | grant_anon_nucleo_de_negocio_assertions |
| `quotes` | administrador_corrige_marca_de_teste_assertions<br>aprovacao_orcamento_email_rn24_assertions<br>aviso_de_comissao_paga_assertions<br>cancelamento_de_pedido_assertions<br>cliente_respondeu_assertions<br>dados_de_teste_diagnostics<br>grant_anon_nucleo_de_negocio_assertions<br>integridade_comercial_assertions<br>item_sem_valor_assertions<br>lembrete_da_aprovacao_assertions<br>orcamento_pediu_mudanca_assertions<br>orcamento_reaberto_no_gifts_assertions<br>pedido_formalizado_barramento_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>quem_grava_cada_item_assertions<br>quote-to-sale-stress<br>quote_to_sale_audit_failure_assertions<br>rls_cadeia_de_dinheiro_assertions<br>sync_quote_rejection_loss_reason_assertions<br>sync_quote_status_oficial_assertions<br>telas_so_dado_real_assertions<br>v4_callback_contrato_gifts_assertions<br>venda_de_teste_fora_do_dinheiro_assertions<br>vendedor_e_pedido_de_teste_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `quotes_inbound` | grant_anon_nucleo_de_negocio_assertions |
| `race_cars` | rls_test_suite<br>telas_so_dado_real_assertions |
| `race_daily_snapshots` | rls_test_suite<br>telas_so_dado_real_assertions |
| `race_events` | telas_so_dado_real_assertions |
| `race_powerups` | integridade_tabelas_com_dados_assertions |
| `race_seasons` | telas_so_dado_real_assertions |
| `race_user_preferences` | rls_test_suite |
| `rank_change_notifications` | arena_metas_e_ultrapassagem_assertions |
| `report_embed_tokens` | credenciais_grants_diagnostics<br>grant_anon_nucleo_de_negocio_assertions |
| `roles` | credenciais_grants_diagnostics |
| `sale_notifications_audit` | aviso_venda_fechada_trigger_assertions<br>integridade_tabelas_com_dados_assertions |
| `sales` | administrador_corrige_marca_de_teste_assertions<br>arena_metas_e_ultrapassagem_assertions<br>auto_pause_cadence_on_response_assertions<br>aviso_de_comissao_paga_assertions<br>aviso_venda_fechada_trigger_assertions<br>award_bonus_if_eligible_assertions<br>cancelamento_de_pedido_assertions<br>canonical_post_migration_assertions<br>cliente_respondeu_assertions<br>comissao_reabertura_venda_assertions<br>concede_badges_assertions<br>conquista_territorio_e_conversao_coaching_assertions<br>dados_de_teste_diagnostics<br>desfecho_da_venda_assertions<br>follow_up_rotina_diaria_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>integridade_comercial_assertions<br>item_sem_valor_assertions<br>orcamento_pediu_mudanca_assertions<br>orcamento_reaberto_no_gifts_assertions<br>pedido_formalizado_barramento_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>premio_rank_top_mesma_regra_assertions<br>retorno_de_pos_venda_assertions<br>rls_cadeia_de_dinheiro_assertions<br>sales_trigger_profile_assertions<br>sync_quote_rejection_loss_reason_assertions<br>sync_quote_status_oficial_assertions<br>telas_so_dado_real_assertions<br>venda_de_teste_fora_do_dinheiro_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `sales_enablement_assets` | vendedor_ve_o_que_e_dele_assertions |
| `sales_goals` | grant_anon_nucleo_de_negocio_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>telas_so_dado_real_assertions |
| `sales_outbox` | administrador_corrige_marca_de_teste_assertions<br>cancelamento_de_pedido_assertions<br>saida_de_um_pedido_de_teste_assertions<br>sales_outbox_constraint_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `salespeople` | acesso_segue_o_dp_assertions<br>administrador_corrige_marca_de_teste_assertions<br>aprovacao_orcamento_email_rn24_assertions<br>arena_metas_e_ultrapassagem_assertions<br>auto_pause_cadence_on_response_assertions<br>aviso_de_comissao_paga_assertions<br>avisos_antigos_como_historico_assertions<br>award_bonus_if_eligible_assertions<br>cancelamento_de_pedido_assertions<br>cliente_respondeu_assertions<br>combo_liga_escrita_direta_assertions<br>concede_badges_assertions<br>conquista_territorio_e_conversao_coaching_assertions<br>etapas_do_pedido_assertions<br>follow_up_rotina_diaria_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>gravacoes_que_sempre_falham_assertions<br>item_sem_valor_assertions<br>lembrete_da_aprovacao_assertions<br>orcamento_pediu_mudanca_assertions<br>orcamento_reaberto_no_gifts_assertions<br>par_com_o_dp_assertions<br>pedido_formalizado_barramento_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>premio_rank_top_mesma_regra_assertions<br>quem_grava_cada_item_assertions<br>quote-to-sale-stress<br>retorno_de_pos_venda_assertions<br>rls_cadeia_de_dinheiro_assertions<br>saida_de_um_pedido_de_teste_assertions<br>sinal_e_modo_fiscal_assertions<br>situacao_da_conta_assertions<br>sync_quote_status_oficial_assertions<br>sync_weekly_xp_assertions<br>telas_so_dado_real_assertions<br>venda_de_teste_fora_do_dinheiro_assertions<br>vendedor_e_pedido_de_teste_assertions<br>vendedor_ve_o_que_e_dele_assertions<br>xp_do_admin_chega_ao_vendedor_assertions |
| `salesperson_badges` | concede_badges_assertions |
| `salesperson_coaching_aggregates` | rls_desempenho_por_papel_assertions |
| `salesperson_xp` | canonical_post_migration_assertions<br>dados_de_teste_diagnostics<br>sync_weekly_xp_assertions<br>xp_do_admin_chega_ao_vendedor_assertions |
| `sdr_alert_history` | rls_test_suite |
| `sdr_performance_settings` | rls_test_suite |
| `security_events` | integridade_tabelas_com_dados_assertions |
| `sequence_steps` | dedup_updated_at_e_indices_assertions |
| `sequences` | dedup_updated_at_e_indices_assertions |
| `skill_assessments` | rls_desempenho_por_papel_assertions |
| `status_transitions` | commission_status_transitions_assertions |
| `stock_movements` | integridade_tabelas_com_dados_assertions |
| `suppliers` | canonical_post_migration_assertions<br>policy_permissiva_tabela_sensivel_assertions |
| `supply_outbox` | administrador_corrige_marca_de_teste_assertions<br>cancelamento_de_pedido_assertions<br>quem_grava_cada_item_assertions<br>saida_de_um_pedido_de_teste_assertions<br>supply_outbox_diagnostics<br>supply_outbox_estado<br>supply_outbox_leva_empresa_do_singu_assertions<br>vendedor_e_pedido_de_teste_assertions |
| `support_tickets` | dedup_updated_at_e_indices_assertions |
| `task_assignments` | xp_do_admin_chega_ao_vendedor_assertions |
| `task_catalog` | xp_do_admin_chega_ao_vendedor_assertions |
| `tasks` | cadence_tasks_status_check_assertions<br>follow_up_rotina_diaria_assertions<br>integridade_tabelas_com_dados_assertions<br>lembrete_da_aprovacao_assertions<br>orcamento_pediu_mudanca_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `teams` | canonical_post_migration_assertions<br>policy_permissiva_tabela_sensivel_assertions |
| `territories` | conquista_territorio_e_conversao_coaching_assertions |
| `territory_history` | conquista_territorio_e_conversao_coaching_assertions |
| `to` | canonical_post_migration_assertions<br>conquista_territorio_e_conversao_coaching_assertions<br>quote-to-sale-stress<br>rls_test_suite |
| `user_roles` | acesso_segue_o_dp_assertions<br>administrador_corrige_marca_de_teste_assertions<br>aprovacao_orcamento_email_rn24_assertions<br>aprovador_previsto_assertions<br>aviso_de_comissao_paga_assertions<br>cancelamento_de_pedido_assertions<br>etapas_do_pedido_assertions<br>grant_anon_nucleo_de_negocio_assertions<br>gravacoes_que_sempre_falham_assertions<br>item_sem_valor_assertions<br>modo_fiscal_a_conferir_assertions<br>orcamento_pediu_mudanca_assertions<br>par_com_o_dp_assertions<br>policy_permissiva_tabela_sensivel_assertions<br>process_weekly_league_reset_guard_assertions<br>quem_grava_cada_item_assertions<br>quorum_aprovacao_assertions<br>quote-to-sale-stress<br>quote_to_sale_audit_failure_assertions<br>retorno_de_pos_venda_assertions<br>role_helpers_matrix_assertions<br>sinal_e_modo_fiscal_assertions<br>situacao_da_conta_assertions<br>telas_so_dado_real_assertions<br>varredura_so_pelo_servidor_assertions<br>vendedor_e_pedido_de_teste_assertions<br>vendedor_ve_o_que_e_dele_assertions |
| `v4_callback_dead_letters` | v4_callback_contrato_gifts_assertions |
| `victory_feed` | concede_badges_assertions |
| `webauthn_credentials` | credenciais_grants_diagnostics |
| `webhook_inbound_log` | integridade_tabelas_com_dados_assertions |
| `webhook_outbox` | aprovacao_orcamento_email_rn24_assertions<br>venda_de_teste_fora_do_dinheiro_assertions |
| `webhooks` | aprovacao_orcamento_email_rn24_assertions<br>venda_de_teste_fora_do_dinheiro_assertions |
| `weekly_matchups` | concede_badges_assertions |
| `whatsapp_conversations` | vendedor_ve_o_que_e_dele_assertions |
| `win_loss_insights` | rls_test_suite |
| `win_loss_patterns` | rls_test_suite |
| `winloss_webhook_alerts` | rls_test_suite |
| `xp_adjustments` | xp_do_admin_chega_ao_vendedor_assertions |
| `xp_history` | canonical_post_migration_assertions<br>concede_badges_assertions<br>dados_de_teste_diagnostics<br>integridade_comercial_assertions<br>sync_weekly_xp_assertions<br>venda_de_teste_fora_do_dinheiro_assertions |
