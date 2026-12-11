-- Etapa 086: remove os gatilhos duplicados de `updated_at`.
--
-- POR QUE ESTA MIGRATION EXISTE
-- 111 das 386 tabelas do schema carregam DOIS gatilhos BEFORE UPDATE FOR EACH
-- ROW que fazem exatamente a mesma coisa (`NEW.updated_at = now(); RETURN
-- NEW;`): um chamado `set_updated_at` (função `handle_updated_at()`) e outro
-- com nome específico por tabela, no padrão `update_<tabela>_updated_at` ou
-- `trg_<tabela>_updated_at` (função `update_updated_at_column()`, o padrão
-- documentado em docs/SCHEMA_CONVENTIONS.md §"updated_at obrigatório"). Os dois
-- foram criados por migrations diferentes e nenhuma removeu o anterior; hoje
-- a função roda duas vezes a cada UPDATE nas tabelas mais escritas do sistema
-- (`sales`, `quotes`, `commissions`, `clients`, entre outras).
--
-- CONFIRMADO NO `supabase/schema.sql` ATUAL (script de verificação, não
-- produção — ver corpo da PR): 111 tabelas têm o par set_updated_at +
-- update_updated_at_column()/handle_updated_at(), timing/eventos/FOR EACH
-- ROW/WHEN idênticos nas 111. Única tabela fora do padrão de nomes é
-- `mql_qualifications`, cujo segundo gatilho (update_mql_qualifications_updated_at)
-- também chama handle_updated_at() em vez de update_updated_at_column() — não é
-- objeto desta etapa, só o duplicado é removido.
--
-- O QUE ESTA MIGRATION FAZ
-- Remove, em cada uma das 111 tabelas, o gatilho genérico `set_updated_at`
-- (função handle_updated_at()) e mantém o gatilho com nome específico por
-- tabela (função update_updated_at_column(), o padrão documentado). A coluna
-- `updated_at` continua sendo atualizada normalmente pelo gatilho que fica —
-- isto NÃO remove o mecanismo de updated_at, só o duplicado.
--
-- Lote 1: `sales`, a tabela de maior volume de escrita citada na etapa.
-- Lote 2: as demais 110 tabelas, em ordem alfabética (ver docs/qa/04-PLANO.md,
-- Etapa 086, para o critério de agrupamento; aplicadas numa só migration
-- porque a versão 20261218143000 foi reservada para esta etapa e cada DROP
-- TRIGGER é uma operação de metadado, não bloqueia escrita por tempo
-- relevante).
--
-- IDEMPOTENTE: DROP TRIGGER IF EXISTS não falha se já tiver sido removido.
--
-- NÃO TOCA: a função update_updated_at_column() e o gatilho que a chama em
-- cada tabela continuam intactos; nenhuma tabela fica sem gatilho de
-- updated_at.

-- ---------------------------------------------------------------------------
-- Lote 1 — maior volume de escrita
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS set_updated_at ON public.sales;

-- ---------------------------------------------------------------------------
-- Lote 2 — demais 110 tabelas com o par duplicado (ordem alfabética)
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS set_updated_at ON public.account_contacts;
DROP TRIGGER IF EXISTS set_updated_at ON public.account_plans;
DROP TRIGGER IF EXISTS set_updated_at ON public.accounts;
DROP TRIGGER IF EXISTS set_updated_at ON public.activity_goals;
DROP TRIGGER IF EXISTS set_updated_at ON public.agenda_events;
DROP TRIGGER IF EXISTS set_updated_at ON public.ai_agent_runs;
DROP TRIGGER IF EXISTS set_updated_at ON public.approval_requests;
DROP TRIGGER IF EXISTS set_updated_at ON public.approval_workflows;
DROP TRIGGER IF EXISTS set_updated_at ON public.automation_workflows;
DROP TRIGGER IF EXISTS set_updated_at ON public.blocked_ips;
DROP TRIGGER IF EXISTS set_updated_at ON public.buying_committee_members;
DROP TRIGGER IF EXISTS set_updated_at ON public.cadence_ab_tests;
DROP TRIGGER IF EXISTS set_updated_at ON public.cadence_enrollment_rules;
DROP TRIGGER IF EXISTS set_updated_at ON public.cadence_funnel_rules;
DROP TRIGGER IF EXISTS set_updated_at ON public.cadences;
DROP TRIGGER IF EXISTS set_updated_at ON public.call_critical_moments;
DROP TRIGGER IF EXISTS set_updated_at ON public.call_recordings;
DROP TRIGGER IF EXISTS set_updated_at ON public.challenge_progress;
DROP TRIGGER IF EXISTS set_updated_at ON public.channel_credentials;
DROP TRIGGER IF EXISTS set_updated_at ON public.chat_conversations;
DROP TRIGGER IF EXISTS set_updated_at ON public.client_portfolio;
DROP TRIGGER IF EXISTS set_updated_at ON public.client_renewals;
DROP TRIGGER IF EXISTS set_updated_at ON public.clients;
DROP TRIGGER IF EXISTS set_updated_at ON public.coaching_actions;
DROP TRIGGER IF EXISTS set_updated_at ON public.coaching_sessions;
DROP TRIGGER IF EXISTS set_updated_at ON public.cohort_analyses;
DROP TRIGGER IF EXISTS set_updated_at ON public.commercial_approval_requests;
DROP TRIGGER IF EXISTS set_updated_at ON public.commission_rules;
DROP TRIGGER IF EXISTS set_updated_at ON public.commissions;
DROP TRIGGER IF EXISTS set_updated_at ON public.competitors_registry;
DROP TRIGGER IF EXISTS set_updated_at ON public.cs_tickets;
DROP TRIGGER IF EXISTS set_updated_at ON public.custom_reports;
DROP TRIGGER IF EXISTS set_updated_at ON public.deal_committee_coverage;
DROP TRIGGER IF EXISTS set_updated_at ON public.deal_health_scores;
DROP TRIGGER IF EXISTS set_updated_at ON public.deal_stakeholders;
DROP TRIGGER IF EXISTS set_updated_at ON public.deal_velocity_predictions;
DROP TRIGGER IF EXISTS set_updated_at ON public.demand_forecasts;
DROP TRIGGER IF EXISTS set_updated_at ON public.dialer_queues;
DROP TRIGGER IF EXISTS set_updated_at ON public.digital_signatures;
DROP TRIGGER IF EXISTS set_updated_at ON public.email_bulk_drafts;
DROP TRIGGER IF EXISTS set_updated_at ON public.email_bulk_jobs;
DROP TRIGGER IF EXISTS set_updated_at ON public.enriched_company_intelligence;
DROP TRIGGER IF EXISTS set_updated_at ON public.expansion_opportunities;
DROP TRIGGER IF EXISTS set_updated_at ON public.expansion_playbooks;
DROP TRIGGER IF EXISTS set_updated_at ON public.feature_flags;
DROP TRIGGER IF EXISTS set_updated_at ON public.follow_up_templates;
DROP TRIGGER IF EXISTS set_updated_at ON public.follow_up_territory_rules;
DROP TRIGGER IF EXISTS set_updated_at ON public.icp_data;
DROP TRIGGER IF EXISTS set_updated_at ON public.integration_autotest_settings;
DROP TRIGGER IF EXISTS set_updated_at ON public.integration_connections;
DROP TRIGGER IF EXISTS set_updated_at ON public.inventory_levels;
DROP TRIGGER IF EXISTS set_updated_at ON public.ip_whitelist;
DROP TRIGGER IF EXISTS set_updated_at ON public.lead_routing_rules;
DROP TRIGGER IF EXISTS set_updated_at ON public.lead_score_explanations;
DROP TRIGGER IF EXISTS set_updated_at ON public.lead_scores;
DROP TRIGGER IF EXISTS set_updated_at ON public.message_templates;
DROP TRIGGER IF EXISTS set_updated_at ON public.mql_qualifications;
DROP TRIGGER IF EXISTS set_updated_at ON public.notification_preferences;
DROP TRIGGER IF EXISTS set_updated_at ON public.objections_library;
DROP TRIGGER IF EXISTS set_updated_at ON public.onboarding_journeys;
DROP TRIGGER IF EXISTS set_updated_at ON public.outbound_messages;
DROP TRIGGER IF EXISTS set_updated_at ON public.password_reset_requests;
DROP TRIGGER IF EXISTS set_updated_at ON public.person_intelligence;
DROP TRIGGER IF EXISTS set_updated_at ON public.playbooks;
DROP TRIGGER IF EXISTS set_updated_at ON public.portfolio_settings;
DROP TRIGGER IF EXISTS set_updated_at ON public.products;
DROP TRIGGER IF EXISTS set_updated_at ON public.prospect_cadences;
DROP TRIGGER IF EXISTS set_updated_at ON public.push_subscriptions;
DROP TRIGGER IF EXISTS set_updated_at ON public.qbr_schedule;
DROP TRIGGER IF EXISTS set_updated_at ON public.quotes;
DROP TRIGGER IF EXISTS set_updated_at ON public.race_cars;
DROP TRIGGER IF EXISTS set_updated_at ON public.race_rivalries_persistent;
DROP TRIGGER IF EXISTS set_updated_at ON public.race_seasons;
DROP TRIGGER IF EXISTS set_updated_at ON public.race_teams;
DROP TRIGGER IF EXISTS set_updated_at ON public.race_user_preferences;
DROP TRIGGER IF EXISTS set_updated_at ON public.rate_limit_settings;
DROP TRIGGER IF EXISTS set_updated_at ON public.renewals;
DROP TRIGGER IF EXISTS set_updated_at ON public.report_schedules;
DROP TRIGGER IF EXISTS set_updated_at ON public.revenue_forecasts;
DROP TRIGGER IF EXISTS set_updated_at ON public.sales_enablement_assets;
DROP TRIGGER IF EXISTS set_updated_at ON public.salespeople;
DROP TRIGGER IF EXISTS set_updated_at ON public.salesperson_preferences;
DROP TRIGGER IF EXISTS set_updated_at ON public.salesperson_xp;
DROP TRIGGER IF EXISTS set_updated_at ON public.saved_filters;
DROP TRIGGER IF EXISTS set_updated_at ON public.security_alert_settings;
DROP TRIGGER IF EXISTS set_updated_at ON public.sequence_enrollments;
DROP TRIGGER IF EXISTS set_updated_at ON public.sequences;
DROP TRIGGER IF EXISTS set_updated_at ON public.skill_assessments;
DROP TRIGGER IF EXISTS set_updated_at ON public.skill_development_tracks;
DROP TRIGGER IF EXISTS set_updated_at ON public.sla_policies;
DROP TRIGGER IF EXISTS set_updated_at ON public.sla_violations;
DROP TRIGGER IF EXISTS set_updated_at ON public.squads;
DROP TRIGGER IF EXISTS set_updated_at ON public.stage_bottleneck_insights;
DROP TRIGGER IF EXISTS set_updated_at ON public.stage_conversion_metrics;
DROP TRIGGER IF EXISTS set_updated_at ON public.stage_velocity_baselines;
DROP TRIGGER IF EXISTS set_updated_at ON public.supplier_orders;
DROP TRIGGER IF EXISTS set_updated_at ON public.supplier_products;
DROP TRIGGER IF EXISTS set_updated_at ON public.suppliers;
DROP TRIGGER IF EXISTS set_updated_at ON public.support_tickets;
DROP TRIGGER IF EXISTS set_updated_at ON public.task_assignments;
DROP TRIGGER IF EXISTS set_updated_at ON public.task_catalog;
DROP TRIGGER IF EXISTS set_updated_at ON public.tasks;
DROP TRIGGER IF EXISTS set_updated_at ON public.teams;
DROP TRIGGER IF EXISTS set_updated_at ON public.user_app_settings;
DROP TRIGGER IF EXISTS set_updated_at ON public.user_mfa_settings;
DROP TRIGGER IF EXISTS set_updated_at ON public.user_roles;
DROP TRIGGER IF EXISTS set_updated_at ON public.webhooks;
DROP TRIGGER IF EXISTS set_updated_at ON public.weekly_challenges;
DROP TRIGGER IF EXISTS set_updated_at ON public.winloss_webhook_dead_letters;
DROP TRIGGER IF EXISTS set_updated_at ON public.workflows;
