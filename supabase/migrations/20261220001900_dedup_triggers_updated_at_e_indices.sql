-- Etapas 199-205 (achados A-53 e A-52).
--
-- Gatilho de `updated_at` duplicado faz a MESMA funcao rodar duas vezes em cada
-- UPDATE. A spec falava em 111 tabelas; o catalogo real mostra 219 tabelas com
-- gatilho de `updated_at` e 32 delas com gatilho repetido (34 gatilhos
-- excedentes: `contact_addresses` e `life_events` tinham tres). As funcoes
-- envolvidas (`set_updated_at`, `update_updated_at_column`, `update_updated_at`,
-- `handle_updated_at`, `update_profiles_updated_at`,
-- `update_workspace_accounts_updated_at`) diferem so na redacao — `now()` x
-- `CURRENT_TIMESTAMP`, `=` x `:=` — e fazem todas `NEW.updated_at = agora`, entao
-- cada par e duplicata de verdade e nao variante com `WHEN` diferente.
--
-- Duas rodadas de medicao: a primeira limpou os pares com gatilho de nome
-- generico, mas 12 tabelas continuaram com dois gatilhos quando a comparacao
-- passou a considerar a assinatura do corpo da funcao (e nao o OID). Este lote
-- fecha essas 12; o total excedente real e 46, nao 34.
--
-- Indice duplicado custa escrita em todo INSERT/UPDATE. A spec falava em 14
-- grupos; o catalogo real mostra 27 grupos com `indexdef` identico, todos pares
-- `idx_<tabela>_<coluna>` x `idx_fk_<tabela>_<coluna>` (ou o par `idx_chs_company`
-- x `idx_customer_health_scores_company_id`). Nenhum deles sustenta constraint
-- (conferido em `pg_constraint.conindid`), entao `DROP INDEX` simples e seguro.
--
-- Criterio de escolha do que fica, aplicado em ordem: (1) nome igual a
-- `<tabela>_updated_at` / `update_<tabela>_updated_at` / `trg_<tabela>_updated_at`;
-- (2) nome que contem o nome da tabela; (3) prefixo `update_`; (4) prefixo `trg_`;
-- (5) nome generico (`set_updated_at`, `trg_set_updated_at`) sai. Nos indices fica
-- o nome mais descritivo por tabela.
--
-- A coluna `updated_at` continua sendo atualizada: cada tabela mantem UM gatilho
-- funcional. Verificado no banco local aplicando esta migration e comparando o
-- catalogo antes/depois, mais um UPDATE real em `public.companies`.

-- 199/200 — gatilhos de `updated_at` duplicados

-- mantem update_automation_rules_updated_at
DROP TRIGGER IF EXISTS set_updated_at_automation_rules
 ON public.automation_rules;
-- mantem update_canned_responses_updated_at
DROP TRIGGER IF EXISTS trg_canned_responses_updated_at
 ON public.canned_responses;
-- mantem update_client_values_updated_at
DROP TRIGGER IF EXISTS set_updated_at_client_values
 ON public.client_values;
-- mantem update_communication_preferences_updated_at
DROP TRIGGER IF EXISTS set_updated_at_communication_preferences
 ON public.communication_preferences;
-- mantem update_companies_updated_at
DROP TRIGGER IF EXISTS set_updated_at_companies
 ON public.companies;
-- mantem update_compatibility_settings_updated_at
DROP TRIGGER IF EXISTS set_updated_at_compatibility_settings
 ON public.compatibility_settings;
-- mantem trg_contact_addresses_updated_at
DROP TRIGGER IF EXISTS trg_set_updated_at
 ON public.contact_addresses;
-- mantem trg_contact_addresses_updated_at
DROP TRIGGER IF EXISTS set_updated_at
 ON public.contact_addresses;
-- mantem update_contact_cadence_updated_at
DROP TRIGGER IF EXISTS set_updated_at_contact_cadence
 ON public.contact_cadence;
-- mantem trg_set_updated_at
DROP TRIGGER IF EXISTS set_updated_at
 ON public.contact_emails;
-- mantem update_contact_preferences_updated_at
DROP TRIGGER IF EXISTS set_updated_at_contact_preferences
 ON public.contact_preferences;
-- mantem update_contact_relatives_updated_at
DROP TRIGGER IF EXISTS set_updated_at_contact_relatives
 ON public.contact_relatives;
-- mantem update_contacts_updated_at
DROP TRIGGER IF EXISTS set_updated_at_contacts
 ON public.contacts;
-- mantem update_csat_surveys_updated_at
DROP TRIGGER IF EXISTS trg_csat_surveys_updated_at
 ON public.csat_surveys;
-- mantem update_decision_criteria_updated_at
DROP TRIGGER IF EXISTS set_updated_at_decision_criteria
 ON public.decision_criteria;
-- mantem update_disc_conversion_metrics_updated_at
DROP TRIGGER IF EXISTS set_updated_at_disc_conversion_metrics
 ON public.disc_conversion_metrics;
-- mantem update_document_signatures_updated_at
DROP TRIGGER IF EXISTS trg_document_signatures_updated_at
 ON public.document_signatures;
-- mantem update_document_templates_updated_at
DROP TRIGGER IF EXISTS trg_document_templates_updated_at
 ON public.document_templates;
-- mantem update_health_alert_settings_updated_at
DROP TRIGGER IF EXISTS set_updated_at_health_alert_settings
 ON public.health_alert_settings;
-- mantem update_knowledge_base_articles_updated_at
DROP TRIGGER IF EXISTS trg_knowledge_base_articles_updated_at
 ON public.knowledge_base_articles;
-- mantem update_landing_pages_updated_at
DROP TRIGGER IF EXISTS set_landing_pages_updated_at
 ON public.landing_pages;
-- mantem update_lead_scores_updated_at
DROP TRIGGER IF EXISTS tg_lead_scores_updated
 ON public.lead_scores;
-- mantem update_life_events_updated_at
DROP TRIGGER IF EXISTS set_updated_at_life_events
 ON public.life_events;
-- mantem update_life_events_updated_at
DROP TRIGGER IF EXISTS set_updated_at
 ON public.life_events;
-- mantem update_lux_intelligence_updated_at
DROP TRIGGER IF EXISTS set_updated_at_lux_intelligence
 ON public.lux_intelligence;
-- mantem update_nurturing_workflows_updated_at
DROP TRIGGER IF EXISTS trg_nurturing_workflows_updated_at
 ON public.nurturing_workflows;
-- mantem trg_set_updated_at
DROP TRIGGER IF EXISTS set_updated_at
 ON public.offer_suggestions;
-- mantem update_rfm_analysis_updated_at
DROP TRIGGER IF EXISTS set_updated_at_rfm_analysis
 ON public.rfm_analysis;
-- mantem update_sequence_steps_updated_at
DROP TRIGGER IF EXISTS trg_sequence_steps_updated_at
 ON public.sequence_steps;
-- mantem update_sequences_updated_at
DROP TRIGGER IF EXISTS trg_sequences_updated_at
 ON public.sequences;
-- mantem update_sms_campaigns_updated_at
DROP TRIGGER IF EXISTS trg_sms_campaigns_updated_at
 ON public.sms_campaigns;
-- mantem update_sms_templates_updated_at
DROP TRIGGER IF EXISTS trg_sms_templates_updated_at
 ON public.sms_templates;
-- mantem update_support_tickets_updated_at
DROP TRIGGER IF EXISTS trg_support_tickets_updated_at
 ON public.support_tickets;
-- mantem trg_whatsapp_messages_updated_at
DROP TRIGGER IF EXISTS set_updated_at_whatsapp_messages ON public.whatsapp_messages;

-- 206 — segundos pares descobertos ao assinar a funcao pelo corpo
DROP TRIGGER IF EXISTS set_updated_at ON public.churn_predictions; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.churn_risk_factors; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.closing_score_config; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.company_cnaes; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.company_social_media; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.contact_social_media; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.deal_velocity_analysis; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.disc_approach_recommendations; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.disc_templates; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS tr_suggested_rapport_updated_at ON public.suggested_rapport_intel; -- mantem o nome da tabela no gatilho
DROP TRIGGER IF EXISTS set_updated_at ON public.workspace_accounts; -- mantem o nome da tabela no gatilho

-- 203/204/205 — indices exatamente duplicados
DROP INDEX IF EXISTS public.idx_fk_carrier_evaluations_carrier_id;
DROP INDEX IF EXISTS public.idx_fk_carrier_homologations_carrier_id;
DROP INDEX IF EXISTS public.idx_fk_carrier_score_history_carrier_id;
DROP INDEX IF EXISTS public.idx_fk_city_whitelist_user_id;
DROP INDEX IF EXISTS public.idx_fk_csat_surveys_user_id;
DROP INDEX IF EXISTS public.idx_fk_custom_field_values_user_id;
DROP INDEX IF EXISTS public.idx_chs_company;
DROP INDEX IF EXISTS public.idx_fk_device_login_notifications_user_id;
DROP INDEX IF EXISTS public.idx_fk_email_campaigns_user_id;
DROP INDEX IF EXISTS public.idx_fk_insights_user_id;
DROP INDEX IF EXISTS public.idx_fk_ip_whitelist_user_id;
DROP INDEX IF EXISTS public.idx_fk_metaprogram_analysis_user_id;
DROP INDEX IF EXISTS public.idx_fk_notifications_user_id;
DROP INDEX IF EXISTS public.idx_fk_nurturing_enrollments_user_id;
DROP INDEX IF EXISTS public.idx_fk_nurturing_workflows_user_id;
DROP INDEX IF EXISTS public.idx_fk_pipeline_stages_pipeline_id;
DROP INDEX IF EXISTS public.idx_fk_sequence_enrollments_user_id;
DROP INDEX IF EXISTS public.idx_fk_sequences_user_id;
DROP INDEX IF EXISTS public.idx_fk_social_insights_contact_id;
DROP INDEX IF EXISTS public.idx_fk_social_insights_user_id;
DROP INDEX IF EXISTS public.idx_fk_supplier_evaluations_supplier_id;
DROP INDEX IF EXISTS public.idx_fk_supplier_score_history_supplier_id;
DROP INDEX IF EXISTS public.idx_fk_support_tickets_user_id;
DROP INDEX IF EXISTS public.idx_fk_tasks_user_id;
DROP INDEX IF EXISTS public.idx_fk_ticket_comments_user_id;
DROP INDEX IF EXISTS public.idx_fk_visit_checkins_user_id;
DROP INDEX IF EXISTS public.idx_fk_webauthn_credentials_user_id;
