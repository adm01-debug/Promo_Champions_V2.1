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
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'automation_rules') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_automation_rules ON public.automation_rules';
  END IF;
END $dedup$;
-- mantem update_canned_responses_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'canned_responses') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_canned_responses_updated_at ON public.canned_responses';
  END IF;
END $dedup$;
-- mantem update_client_values_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'client_values') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_client_values ON public.client_values';
  END IF;
END $dedup$;
-- mantem update_communication_preferences_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'communication_preferences') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_communication_preferences ON public.communication_preferences';
  END IF;
END $dedup$;
-- mantem update_companies_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'companies') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_companies ON public.companies';
  END IF;
END $dedup$;
-- mantem update_compatibility_settings_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'compatibility_settings') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_compatibility_settings ON public.compatibility_settings';
  END IF;
END $dedup$;
-- mantem trg_contact_addresses_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contact_addresses') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_set_updated_at ON public.contact_addresses';
  END IF;
END $dedup$;
-- mantem trg_contact_addresses_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contact_addresses') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.contact_addresses';
  END IF;
END $dedup$;
-- mantem update_contact_cadence_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contact_cadence') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_contact_cadence ON public.contact_cadence';
  END IF;
END $dedup$;
-- mantem trg_set_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contact_emails') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.contact_emails';
  END IF;
END $dedup$;
-- mantem update_contact_preferences_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contact_preferences') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_contact_preferences ON public.contact_preferences';
  END IF;
END $dedup$;
-- mantem update_contact_relatives_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contact_relatives') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_contact_relatives ON public.contact_relatives';
  END IF;
END $dedup$;
-- mantem update_contacts_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contacts') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_contacts ON public.contacts';
  END IF;
END $dedup$;
-- mantem update_csat_surveys_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'csat_surveys') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_csat_surveys_updated_at ON public.csat_surveys';
  END IF;
END $dedup$;
-- mantem update_decision_criteria_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'decision_criteria') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_decision_criteria ON public.decision_criteria';
  END IF;
END $dedup$;
-- mantem update_disc_conversion_metrics_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'disc_conversion_metrics') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_disc_conversion_metrics ON public.disc_conversion_metrics';
  END IF;
END $dedup$;
-- mantem update_document_signatures_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'document_signatures') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_document_signatures_updated_at ON public.document_signatures';
  END IF;
END $dedup$;
-- mantem update_document_templates_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'document_templates') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_document_templates_updated_at ON public.document_templates';
  END IF;
END $dedup$;
-- mantem update_health_alert_settings_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'health_alert_settings') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_health_alert_settings ON public.health_alert_settings';
  END IF;
END $dedup$;
-- mantem update_knowledge_base_articles_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'knowledge_base_articles') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_knowledge_base_articles_updated_at ON public.knowledge_base_articles';
  END IF;
END $dedup$;
-- mantem update_landing_pages_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'landing_pages') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_landing_pages_updated_at ON public.landing_pages';
  END IF;
END $dedup$;
-- mantem update_lead_scores_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'lead_scores') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS tg_lead_scores_updated ON public.lead_scores';
  END IF;
END $dedup$;
-- mantem update_life_events_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'life_events') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_life_events ON public.life_events';
  END IF;
END $dedup$;
-- mantem update_life_events_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'life_events') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.life_events';
  END IF;
END $dedup$;
-- mantem update_lux_intelligence_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'lux_intelligence') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_lux_intelligence ON public.lux_intelligence';
  END IF;
END $dedup$;
-- mantem update_nurturing_workflows_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'nurturing_workflows') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_nurturing_workflows_updated_at ON public.nurturing_workflows';
  END IF;
END $dedup$;
-- mantem trg_set_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'offer_suggestions') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.offer_suggestions';
  END IF;
END $dedup$;
-- mantem update_rfm_analysis_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'rfm_analysis') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_rfm_analysis ON public.rfm_analysis';
  END IF;
END $dedup$;
-- mantem update_sequence_steps_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'sequence_steps') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_sequence_steps_updated_at ON public.sequence_steps';
  END IF;
END $dedup$;
-- mantem update_sequences_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'sequences') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_sequences_updated_at ON public.sequences';
  END IF;
END $dedup$;
-- mantem update_sms_campaigns_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'sms_campaigns') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_sms_campaigns_updated_at ON public.sms_campaigns';
  END IF;
END $dedup$;
-- mantem update_sms_templates_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'sms_templates') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_sms_templates_updated_at ON public.sms_templates';
  END IF;
END $dedup$;
-- mantem update_support_tickets_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'support_tickets') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_support_tickets_updated_at ON public.support_tickets';
  END IF;
END $dedup$;
-- mantem trg_whatsapp_messages_updated_at
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'whatsapp_messages') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_whatsapp_messages ON public.whatsapp_messages';
  END IF;
END $dedup$;

-- 206 — segundos pares descobertos ao assinar a funcao pelo corpo
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'churn_predictions') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.churn_predictions';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'churn_risk_factors') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.churn_risk_factors';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'closing_score_config') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.closing_score_config';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'company_cnaes') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.company_cnaes';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'company_social_media') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.company_social_media';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'contact_social_media') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.contact_social_media';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'deal_velocity_analysis') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.deal_velocity_analysis';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'disc_approach_recommendations') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.disc_approach_recommendations';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'disc_templates') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.disc_templates';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'profiles') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'suggested_rapport_intel') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS tr_suggested_rapport_updated_at ON public.suggested_rapport_intel';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho
DO $dedup$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = 'workspace_accounts') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at ON public.workspace_accounts';
  END IF;
END $dedup$; -- mantem o nome da tabela no gatilho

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
