# Grants


Roles da API: `anon` (sem login), `authenticated` (logado), `service_role` (bypass RLS). Grants de sistema (postgres, supabase_*) omitidos.

## Tabelas e views

| objeto | role | privilégios |
|---|---|---|
| public._internal_secrets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ab_tests | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ab_tests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.access_denied_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.access_denied_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.account_activities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.account_activities | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.account_contacts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.account_contacts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.account_plans | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.account_plans | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.accounts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.accounts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.achievements | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.achievements | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.active_power_ups | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.active_power_ups | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.active_sessions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.active_sessions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.activities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.activities | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.activities_active | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.activities_active | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.activity_audit_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.activity_audit_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.activity_goals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.activity_goals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.agenda_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.agenda_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ai_agent_actions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ai_agent_actions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ai_agent_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ai_agent_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ai_narrative_cache | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ai_narrative_cache | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ai_sales_insights | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ai_sales_insights | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.alteracao_pedido | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.alteracao_pedido_aprovador | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.alteracao_pedido_decisao | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.api_tokens | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.api_tokens | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.app_config | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.app_config | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.approval_decisions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.approval_decisions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.approval_requests | authenticated | DELETE, SELECT, UPDATE |
| public.approval_requests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.approval_workflows | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.approval_workflows | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.asset_usage_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.asset_usage_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.audit_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.audit_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.audit_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.audit_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.auto_task_queue_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.auto_task_queue_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.automation_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.automation_workflows | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.automation_workflows | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.available_spins | authenticated | SELECT |
| public.available_spins | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.battle_participants | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.battle_participants | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.bi_abc_janelas | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.bi_abc_janelas | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.bi_abc_vendas | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.bi_abc_vendas | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.blocked_ips | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.blocked_ips | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.buying_committee | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.buying_committee | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.buying_committee_members | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.buying_committee_members | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.buying_signals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.buying_signals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_ab_assignments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_ab_assignments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_ab_tests | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_ab_tests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_advanced_stats | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_advanced_stats | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_alert_templates | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_alert_templates | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_enrollment_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_enrollment_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_funnel_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_funnel_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_outcome_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_outcome_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_steps | authenticated | INSERT, SELECT, UPDATE |
| public.cadence_steps | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_tasks | authenticated | INSERT, SELECT, UPDATE |
| public.cadence_tasks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadence_versions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cadence_versions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cadences | authenticated | INSERT, SELECT, UPDATE |
| public.cadences | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.calendario_feriado | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.calendario_feriado | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_coaching_scorecards | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_coaching_scorecards | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_conversation_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_conversation_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_critical_moments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_critical_moments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_insights | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_insights | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_intelligence_triggers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_intelligence_triggers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_metric_benchmarks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_metric_benchmarks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_objection_analysis | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_objection_analysis | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_objections | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_objections | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_question_analysis | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_question_analysis | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_questions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_questions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_recording_ingest_jobs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_recording_ingest_jobs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_recordings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_recordings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_sentiment_summary | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_sentiment_summary | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_sentiment_timeline | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_sentiment_timeline | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.call_transcripts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.call_transcripts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.campaign_health_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.campaign_health_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.category_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.category_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.challenge_progress | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.challenge_progress | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.channel_credentials | authenticated | DELETE, INSERT, UPDATE |
| public.channel_credentials | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.channel_interactions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.channel_interactions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.chat_conversations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.chat_conversations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.chat_messages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.chat_messages | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.churn_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.churn_alert_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.circuit_breaker_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.circuit_breaker_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.client_churn_alerts_state | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.client_churn_alerts_state | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.client_interactions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.client_interactions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.client_portfolio | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.client_portfolio | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.client_purchase_seasonality | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.client_purchase_seasonality | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.client_renewals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.client_renewals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.clients | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.clients | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.clients_active | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.clients_active | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.coaching_actions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.coaching_actions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.coaching_impact_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.coaching_impact_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.coaching_opportunities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.coaching_opportunities | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.coaching_scorecard_config | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.coaching_scorecard_config | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.coaching_sessions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.coaching_sessions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.coaching_skill_benchmarks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.coaching_skill_benchmarks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cohort_analyses | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cohort_analyses | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.collectible_badges | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.collectible_badges | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.combo_tracking | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.combo_tracking | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_alcada_desconto | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.comercial_alcada_desconto | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_alcada_desconto_historico | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.comercial_alcada_desconto_historico | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_excecao | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.comercial_excecao | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_excecao_historico | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.comercial_excecao_historico | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_parametro_orcamento | authenticated | SELECT |
| public.comercial_parametro_orcamento | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_periodo_pico | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.comercial_periodo_pico | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_politica | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.comercial_politica | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_politica_avaliacao | authenticated | DELETE, SELECT, UPDATE |
| public.comercial_politica_avaliacao | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.comercial_politica_versao | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.comercial_politica_versao | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.commercial_approval_requests | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.commercial_approval_requests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.commission_bonus_awards | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.commission_bonus_awards | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.commission_bonuses | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.commission_bonuses | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.commission_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.commission_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.commissions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.commissions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.committee_coverage_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.committee_coverage_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.committee_extraction_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.committee_extraction_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.competitive_chat_messages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.competitive_chat_messages | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.competitive_ranking | authenticated | SELECT |
| public.competitive_ranking | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.competitive_seasons | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.competitive_seasons | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.competitor_mentions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.competitor_mentions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.competitors_pricing | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.competitors_pricing | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.competitors_registry | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.competitors_registry | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.consent_records | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.consent_records | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.contact_best_send_window | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.contact_best_send_window | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.contact_engagement_score | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.contact_engagement_score | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.contact_send_time_profile | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.contact_send_time_profile | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.contratos_produzidos | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.conversation_analyses | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.conversation_analyses | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.conversation_insights_summary | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.conversation_insights_summary | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.credit_outbox | authenticated | SELECT |
| public.credit_outbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.critical_moment_notifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.critical_moment_notifications | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cron_failure_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cron_failure_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cron_job_last_run | authenticated | SELECT |
| public.cron_job_last_run | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cron_job_last_run_cursor | authenticated | SELECT |
| public.cron_job_last_run_cursor | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.cs_tickets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.cs_tickets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.csat_ces_surveys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.csat_ces_surveys | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.csp_violation_reports | authenticated | SELECT |
| public.csp_violation_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.custom_reports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.custom_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.daily_challenge_progress | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.daily_challenge_progress | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.daily_challenge_rotations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.daily_challenges | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.daily_challenges | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.daily_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.daily_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.daily_streak_achievements | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.daily_streak_achievements | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.dashboard_layouts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dashboard_layouts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.data_access_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.data_access_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.data_retention_policies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.data_retention_policies | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.data_subject_requests | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.data_subject_requests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.db_rollback_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.db_rollback_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.dead_letter_replay_audit | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dead_letter_replay_audit | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_chat_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_chat_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_committee_coverage | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_committee_coverage | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_health_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_health_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_health_scores | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_health_scores | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_outcomes | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_outcomes | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_probability_scores | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_probability_scores | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_risk_signals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_risk_signals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_stage_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_stage_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_stage_transitions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_stage_transitions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_stakeholders | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_stakeholders | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_velocity_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_velocity_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.deal_velocity_predictions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.deal_velocity_predictions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.demand_forecasts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.demand_forecasts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.designs_inbound | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.designs_inbound | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.devolucao_caso | authenticated | SELECT |
| public.devolucao_caso | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.devolucao_frente | authenticated | SELECT |
| public.devolucao_frente | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.devolucao_historico | authenticated | SELECT |
| public.devolucao_historico | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.devolucao_item | authenticated | SELECT |
| public.devolucao_item | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.dialer_queue_items | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dialer_queue_items | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.dialer_queues | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.dialer_queues | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.digital_signatures | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.digital_signatures | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.document_signers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.document_signers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.duplicate_block_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.duplicate_block_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.edge_call_failures | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.edge_call_failures | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.edge_job_locks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.edge_job_locks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.edge_retry_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.edge_retry_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.email_bulk_drafts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_bulk_drafts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.email_bulk_jobs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_bulk_jobs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.email_engagement_score_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_engagement_score_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.email_engagement_scores | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_engagement_scores | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.email_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.email_opt_outs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_opt_outs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.email_tracking_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.email_tracking_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.embedded_report_tokens | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.embedded_report_tokens | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.engagement_score_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.engagement_score_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.engagement_score_leaderboard | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.engagement_score_leaderboard | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.enriched_company_intelligence | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.enriched_company_intelligence | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.entity_versions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.entity_versions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.error_log_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.error_log_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.error_logs | anon | INSERT |
| public.error_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.error_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_destinos | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_fila_motivos | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_fila_saude | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_inbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_inbox_erros | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_inbox_sem_tratador | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_publicacao_falha | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_rota_entrada | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_rota_saude | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.executive_briefings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.executive_briefings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.expansion_opportunities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.expansion_opportunities | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.expansion_playbooks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.expansion_playbooks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.experiment_assignments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.experiment_assignments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.experiment_variants | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.experiment_variants | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.experiments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.experiments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.external_seller_map | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.external_seller_map | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.feature_flags | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.feature_flags | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.feed_comments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.feed_comments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.feed_reactions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.feed_reactions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.follow_up_audit_logs | authenticated | DELETE, INSERT, SELECT |
| public.follow_up_audit_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.follow_up_audit_view | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.follow_up_audit_view | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.follow_up_notifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.follow_up_notifications | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.follow_up_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.follow_up_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.follow_up_templates | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.follow_up_templates | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.follow_up_territory_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.follow_up_territory_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.forecast_accuracy | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.forecast_accuracy | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.forecast_confidence_scores | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.forecast_confidence_scores | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.forecast_deal_contributions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.forecast_deal_contributions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.forecast_narrative_dead_letters | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.forecast_narrative_dead_letters | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.forecast_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.forecast_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.geo_access_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.geo_access_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.geo_blocked_regions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.geo_blocked_regions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.geocode_cache | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.icp_data | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.icp_data | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.icp_parameters | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.icp_parameters | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.inbound_reply_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.inbound_reply_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.indicadores_360_chaves | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.integration_autotest_jobs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.integration_autotest_jobs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.integration_autotest_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.integration_autotest_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.integration_connections | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.integration_connections | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.integration_health_checks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.integration_health_checks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.integration_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.integration_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.integration_secret_refs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.integration_secret_refs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.intent_audit_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.intent_audit_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.internal_edge_job_allowlist | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.internal_edge_job_allowlist | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.inventory_levels | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.inventory_levels | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ip_whitelist | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ip_whitelist | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.known_devices | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.known_devices | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.kudos | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.kudos | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.latest_briefing_view | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.latest_briefing_view | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_assignments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_assignments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_churn_risk | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_churn_risk | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_detailed_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_detailed_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_intelligence_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_intelligence_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_routing_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_routing_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_routing_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_routing_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_score_explanations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_score_explanations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_score_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_score_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_score_trends | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_score_trends | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_scores | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_scores | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.lead_source_configs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.lead_source_configs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.league_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.league_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.league_members | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.league_members | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.leagues | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.leagues | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.login_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.login_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.login_attempts | authenticated | SELECT |
| public.login_attempts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.maintenance_log | authenticated | SELECT |
| public.maintenance_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.message_templates | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.message_templates | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mfa_verification_attempts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.mfa_verification_attempts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.migration_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.migration_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.monthly_sales_summary | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.monthly_sales_summary | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mood_entries | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.mood_entries | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.mql_qualifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.mql_qualifications | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.notification_preferences | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.notification_preferences | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.notifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.notifications | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.nps_surveys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.nps_surveys | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.objection_library | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.objection_library | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.objections_library | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.objections_library | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.onboarding_journeys | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.onboarding_journeys | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.onboarding_steps | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.onboarding_steps | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.orcamento_mudanca | authenticated | SELECT |
| public.orcamento_mudanca | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.order_items | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.order_items | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.order_status_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.order_status_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.orders | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.orders | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.outbound_messages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.outbound_messages | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.outbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.outbox_entregas | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.page_analytics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.page_analytics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.password_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.password_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.password_reset_requests | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.password_reset_requests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pedido_envio_parcial | authenticated | SELECT |
| public.pedido_envio_parcial | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pedido_fato | authenticated | SELECT |
| public.pedido_fato | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.performance_bets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.performance_bets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.performance_impact_factors | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.performance_impact_factors | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.permissions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.permissions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.person_intelligence | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.person_intelligence | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.personal_assistant_briefings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.personal_assistant_briefings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.personal_assistant_nudges | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.personal_assistant_nudges | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pipeline_coverage_recommendations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pipeline_coverage_recommendations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pipeline_coverage_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pipeline_coverage_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pipeline_inspection_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pipeline_inspection_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pipeline_inspections | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pipeline_inspections | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pipeline_stages | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pipeline_stages | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pipelines | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pipelines | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.plan_rollback_ddl | authenticated | SELECT |
| public.plan_rollback_ddl | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.playbook_items | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.playbook_items | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.playbook_progress | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.playbook_progress | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.playbooks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.playbooks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.portfolio_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.portfolio_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.price_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.price_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.price_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.price_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.price_protection_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.price_protection_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.pricing_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.pricing_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.prize_wheel_prizes | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.prize_wheel_prizes | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.prize_wheel_spins | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.prize_wheel_spins | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.product_stock_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.product_stock_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.product_usage | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.product_usage | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.product_usage_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.product_usage_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.product_usage_summary | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.product_usage_summary | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.products | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.products | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.progressive_goals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.progressive_goals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.prospect_cadences | authenticated | INSERT, SELECT, UPDATE |
| public.prospect_cadences | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.push_subscriptions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.push_subscriptions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.qbr_reports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.qbr_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.qbr_schedule | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.qbr_schedule | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.query_telemetry | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.query_telemetry | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quota_attainment_actions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quota_attainment_actions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quota_attainment_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quota_attainment_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quota_attainment_forecasts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quota_attainment_forecasts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quota_attainment_predictions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quota_attainment_predictions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quote_client_approval_evidence | authenticated | INSERT, SELECT |
| public.quote_client_approval_evidence | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quote_conversion_audit | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quote_conversion_audit | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quote_items | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quote_items | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quote_sync_inbound_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quote_sync_inbound_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quote_sync_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quote_sync_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quotes | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.quotes | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.quotes_inbound | authenticated | DELETE, SELECT |
| public.quotes_inbound | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_badges | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_badges | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_cars | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_cars | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_daily_snapshots | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_daily_snapshots | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_leaderboard_view | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_leaderboard_view | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_overlay_telemetry | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_overlay_telemetry | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_powerups | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_powerups | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_reactions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_reactions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_rivalries_persistent | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_rivalries_persistent | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_rivalries_view | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_rivalries_view | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_scoring_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_scoring_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_seasons | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_seasons | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_spectator_view | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_spectator_view | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_team_members | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_team_members | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_teams | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_teams | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_unlocks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_unlocks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_user_daily_checkins | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_user_daily_checkins | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.race_user_preferences | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.race_user_preferences | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.rank_change_notifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.rank_change_notifications | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.ranking_notifications | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.ranking_notifications | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.rate_limit_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.rate_limit_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.rate_limit_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.rate_limit_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.reauthentication_requests | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.reauthentication_requests | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.renewals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.renewals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.report_embed_rate | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.report_embed_tokens | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.report_embed_tokens | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.report_executions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.report_executions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.report_schedules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.report_schedules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.revenue_forecast_view | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.revenue_forecast_view | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.revenue_forecasts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.revenue_forecasts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.role_permissions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.role_permissions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sale_notifications_audit | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sale_notifications_audit | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_battles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_battles | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_enablement_assets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_enablement_assets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_goals | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_goals | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_outbox | authenticated | SELECT |
| public.sales_outbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_streaks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_streaks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_territories | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_territories | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sales_with_markup | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sales_with_markup | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salespeople | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salespeople | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salespeople_public | anon | SELECT |
| public.salespeople_public | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salespeople_public | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_badges | authenticated | DELETE, SELECT |
| public.salesperson_badges | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_coaching_aggregates | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salesperson_coaching_aggregates | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_commission_configs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salesperson_commission_configs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_custom_field_values | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salesperson_custom_field_values | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_leagues | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salesperson_leagues | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_performance_telemetry | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salesperson_performance_telemetry | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_preferences | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salesperson_preferences | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.salesperson_xp | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.salesperson_xp | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.saved_filters | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.saved_filters | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scheduled_report_runs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scheduled_report_runs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scheduled_reports | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scheduled_reports | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.scheduled_sends | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.scheduled_sends | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.score_change_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.score_change_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sdr_alert_configs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sdr_alert_configs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sdr_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sdr_alert_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sdr_performance_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sdr_performance_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.security_alert_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.security_alert_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.security_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.security_alert_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.security_events | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.security_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.semantic_index | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.semantic_index | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.send_time_profiles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.send_time_profiles | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sequence_enrollments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sequence_enrollments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sequence_step_assignments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sequence_step_assignments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sequence_step_executions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sequence_step_executions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sequence_step_variants | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sequence_step_variants | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sequence_steps | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sequence_steps | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sequence_variant_performance | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sequence_variant_performance | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sequences | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sequences | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.session_activity | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.session_activity | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.skill_assessments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.skill_assessments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.skill_development_tracks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.skill_development_tracks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sla_policies | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_policies | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sla_violations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sla_violations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.slow_query_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.slow_query_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.sms_verification_codes | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.sms_verification_codes | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.squad_members | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.squad_members | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.squads | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.squads | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.stage_bottleneck_insights | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stage_bottleneck_insights | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.stage_conversion_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stage_conversion_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.stage_inactivity_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stage_inactivity_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.stage_probabilities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stage_probabilities | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.stage_velocity_baselines | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stage_velocity_baselines | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.status_transitions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.status_transitions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.stock_movements | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.stock_movements | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.supplier_order_items | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.supplier_order_items | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.supplier_orders | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.supplier_orders | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.supplier_products | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.supplier_products | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.supplier_risk_assessments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.supplier_risk_assessments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.suppliers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.suppliers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.supply_outbox | authenticated | SELECT |
| public.supply_outbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.support_tickets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.support_tickets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.task_assignments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.task_assignments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.task_catalog | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.task_catalog | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.tasks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.tasks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.tasks_active | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.tasks_active | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.team_closers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.team_closers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.team_custom_fields | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.team_custom_fields | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.teams | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.teams | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.territories | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.territories | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.territory_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.territory_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.tournament_matches | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.tournament_matches | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.tournament_participants | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.tournament_participants | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.tournaments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.tournaments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.twilio_call_sessions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.twilio_call_sessions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_2fa | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_2fa | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_2fa_backup_codes | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_2fa_backup_codes | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_2fa_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_app_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_app_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_mfa_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_mfa_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_roles | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_roles | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.user_winloss_preferences | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.user_winloss_preferences | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v4_callback_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v4_callback_alert_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v4_callback_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v4_callback_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v4_callback_dead_letters | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v4_callback_dead_letters | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v4_callback_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v4_callback_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_active_activities | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_active_activities | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_active_clients | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_active_clients | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_active_products | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_active_products | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_active_suppliers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_active_suppliers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_active_teams | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_active_teams | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_deleted_clients | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_pipeline_coverage_summary | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_pipeline_coverage_summary | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_platform_slo | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_platform_slo | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_platform_wal_health | authenticated | SELECT |
| public.v_platform_wal_health | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_quote_conversion_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_quote_conversion_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_quote_conversion_metrics_daily | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_quote_conversion_metrics_daily | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_quote_to_sale_invariants | authenticated | SELECT |
| public.v_quote_to_sale_invariants | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_rate_limit_blocked_sellers | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.v_rate_limit_blocked_sellers | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_security_definer_exposure | authenticated | SELECT |
| public.v_security_definer_exposure | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_web_vitals_p75 | authenticated | SELECT |
| public.v_web_vitals_p75 | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.victory_feed | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.victory_feed | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.vw_pedidos_reais | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.vw_pedidos_reais | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.web_vitals_p75_last7d | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_vitals_p75_last7d | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.web_vitals_samples | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.web_vitals_samples | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webauthn_challenges | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webauthn_challenges | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webauthn_credentials | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webauthn_credentials | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_allowed_domains | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_allowed_domains | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_deliveries | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_deliveries | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_dispatch_rate | authenticated | SELECT |
| public.webhook_dispatch_rate | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_events | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_inbound_dedupe | authenticated | SELECT |
| public.webhook_inbound_dedupe | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_inbound_log | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_inbound_log | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhook_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhook_outbox | authenticated | SELECT |
| public.webhook_outbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.webhooks | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.webhooks | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.website_visitor_logs | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.website_visitor_logs | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.weekly_challenges | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.weekly_challenges | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.weekly_matchups | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.weekly_matchups | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.whatsapp_conversations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.whatsapp_conversations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.whatsapp_template_versions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.whatsapp_template_versions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.win_calibration_buckets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.win_calibration_buckets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.win_loss_analyses | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.win_loss_analyses | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.win_loss_insight_comments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.win_loss_insight_comments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.win_loss_insights | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.win_loss_insights | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.win_loss_patterns | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.win_loss_patterns | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.win_probability_calibrations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.win_probability_calibrations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.win_probability_deal_calibrations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.win_probability_deal_calibrations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_alert_settings | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_alert_settings | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_alerts | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_webhook_alerts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_dead_letters | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_webhook_dead_letters | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_deliveries | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_webhook_deliveries | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_dispatch_metrics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_webhook_dispatch_metrics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_outbox | authenticated | SELECT |
| public.winloss_webhook_outbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_replay_audit | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_webhook_replay_audit | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_replay_invocations | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_webhook_replay_invocations | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.winloss_webhook_subscriptions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.winloss_webhook_subscriptions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.workflow_executions | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.workflow_executions | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.workflow_rules | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.workflow_rules | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.workflows | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.workflows | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.xp_adjustments | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.xp_adjustments | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.xp_history | authenticated | DELETE, INSERT, SELECT, UPDATE |
| public.xp_history | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.bucket_lifecycle_states | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets_analytics | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets_analytics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets_analytics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets_vectors | anon | SELECT |
| storage.buckets_vectors | authenticated | SELECT |
| storage.buckets_vectors | service_role | SELECT |
| storage.lifecycle_abandoned_artifacts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.objects | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.objects | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.objects | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.s3_multipart_uploads | anon | SELECT |
| storage.s3_multipart_uploads | authenticated | SELECT |
| storage.s3_multipart_uploads | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.s3_multipart_uploads_parts | anon | SELECT |
| storage.s3_multipart_uploads_parts | authenticated | SELECT |
| storage.s3_multipart_uploads_parts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.vector_indexes | anon | SELECT |
| storage.vector_indexes | authenticated | SELECT |
| storage.vector_indexes | service_role | SELECT |


## Colunas (grants parciais)

| coluna | role | privilégios |
|---|---|---|
| public.channel_credentials.channel | authenticated | SELECT |
| public.channel_credentials.created_at | authenticated | SELECT |
| public.channel_credentials.enabled | authenticated | SELECT |
| public.channel_credentials.from_number | authenticated | SELECT |
| public.channel_credentials.id | authenticated | SELECT |
| public.channel_credentials.label | authenticated | SELECT |
| public.channel_credentials.owner_id | authenticated | SELECT |
| public.channel_credentials.provider | authenticated | SELECT |
| public.channel_credentials.updated_at | authenticated | SELECT |
| public.channel_credentials.verified_at | authenticated | SELECT |
| public.follow_up_audit_logs.retry_count | authenticated | UPDATE |
| public.follow_up_audit_logs.status | authenticated | UPDATE |


## Sequences (roles da API)

| sequence | role | privilégios |
|---|---|---|
| public.comercial_parametro_orcamento_id_seq | service_role | USAGE, SELECT, UPDATE |
| public.evento_publicacao_falha_id_seq | service_role | USAGE, SELECT, UPDATE |
| public.migration_log_id_seq | anon | USAGE, SELECT, UPDATE |
| public.migration_log_id_seq | authenticated | USAGE, SELECT, UPDATE |
| public.migration_log_id_seq | service_role | USAGE, SELECT, UPDATE |
| public.orders_conversion_seq | authenticated | USAGE, SELECT, UPDATE |
| public.orders_conversion_seq | service_role | USAGE, SELECT, UPDATE |
| public.pedido_fato_id_seq | service_role | USAGE, SELECT, UPDATE |
| public.plan_rollback_ddl_id_seq | anon | USAGE, SELECT, UPDATE |
| public.plan_rollback_ddl_id_seq | authenticated | USAGE, SELECT, UPDATE |
| public.plan_rollback_ddl_id_seq | service_role | USAGE, SELECT, UPDATE |


## Default privileges (aplicam-se a objetos NOVOS)

| schema | owner | tipo | ACL |
|---|---|---|---|
| auth | supabase_auth_admin | functions | postgres=X/supabase_auth_admin, dashboard_user=X/supabase_auth_admin |
| auth | supabase_auth_admin | sequences | postgres=rwU/supabase_auth_admin, dashboard_user=rwU/supabase_auth_admin |
| auth | supabase_auth_admin | tables | postgres=arwdDxtm/supabase_auth_admin, dashboard_user=arwdDxtm/supabase_auth_admin |
| cron | supabase_admin | functions | postgres=X*/supabase_admin |
| cron | supabase_admin | sequences | postgres=r*w*U*/supabase_admin |
| cron | supabase_admin | tables | postgres=a*r*w*d*D*x*t*m*/supabase_admin |
| extensions | supabase_admin | functions | postgres=X*/supabase_admin |
| extensions | supabase_admin | sequences | postgres=r*w*U*/supabase_admin |
| extensions | supabase_admin | tables | postgres=a*r*w*d*D*x*t*m*/supabase_admin |
| graphql | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| graphql | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| graphql | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| graphql_public | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| graphql_public | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| graphql_public | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| public | postgres | functions | postgres=X/postgres, authenticated=X/postgres, service_role=X/postgres |
| public | postgres | sequences | postgres=rwU/postgres, anon=rwU/postgres, authenticated=rwU/postgres, service_role=rwU/postgres |
| public | postgres | tables | postgres=arwdDxtm/postgres, anon=arwdxtm/postgres, authenticated=arwdxtm/postgres, service_role=arwdDxtm/postgres |
| public | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| public | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| public | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| realtime | supabase_admin | functions | postgres=X/supabase_admin, dashboard_user=X/supabase_admin |
| realtime | supabase_admin | sequences | postgres=rwU/supabase_admin, dashboard_user=rwU/supabase_admin |
| realtime | supabase_admin | tables | postgres=a*r*wdDxtm/supabase_admin, dashboard_user=arwdDxtm/supabase_admin |
| storage | postgres | functions | postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres |
| storage | postgres | sequences | postgres=rwU/postgres, anon=rwU/postgres, authenticated=rwU/postgres, service_role=rwU/postgres |
| storage | postgres | tables | postgres=arwdDxtm/postgres, anon=arwdDxtm/postgres, authenticated=arwdDxtm/postgres, service_role=arwdDxtm/postgres |
