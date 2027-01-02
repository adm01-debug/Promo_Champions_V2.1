# 10 · ACESSO E SEGURANÇA — quem pode o quê

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `58cab96327` · branch `main` · 2027-01-02 14:04 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Perfis / roles identificados

`admin`, `assistant`, `authenticated`, `blocker`, `champion`, `closer`, `coordenador_comercial`, `coordenador_financeiro`, `create`, `decision_maker`, `default`, `denied`, `dev`, `economic`, `economic_buyer`, `granted`, `hybrid`, `manager`, `permission`, `role`, `salesperson`, `sdr`, `string`, `technical`, `user`

- Tabelas de perfil/permissão: `user_roles`, `permissions`, `role_permissions`, `league_members`, `buying_committee_members`, `squad_members`, `race_team_members`
- Colunas de perfil: `salespeople.role` (salesperson_role default 'hybrid'::salesperson_role not null), `user_roles.role` (app_role default 'salesperson'::app_role not null), `chat_messages.role` (text not null), `role_permissions.role` (app_role not null), `buying_committee.role` (text not null), `acesso_papeis.papel` (text not null), `tarefa_papeis_vagos.papel` (text not null)
- Claims do JWT usados em políticas/funções: `email`, `iat`, `role`, `sub`
- Funções usadas dentro de políticas RLS (a regra real está no corpo delas — veja `06`): `acesso_meu_colaborador_id`, `acesso_meu_time_id`, `cadencia_e_de_teste`, `conta_ativa`, `get_current_salesperson_id`, `get_current_user_email`, `has_role`, `is_admin_or_manager`, `is_authenticated`, `pode_aprovar_comercial`, `pode_gerir_cadencias`, `pode_gerir_politica_comercial`, `tarefas_meu_colaborador_id`, `tarefas_pode`, `tarefas_pode_na_tarefa`, `tarefas_pode_ver_quadro`, `user_owns_engagement_contact`, `user_owns_sequence_step`, `ve_demonstracao`, `vendedor_e_de_teste`

## Matriz tabela × operação → quem pode (derivada das políticas RLS)

| Tabela | RLS | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|---|
| `_internal_secrets` | enabled | authenticated, anon: false | authenticated, anon: false | authenticated, anon: false | authenticated, anon: false |
| `ab_tests` | enabled | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `access_denied_logs` | enabled | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) | authenticated: user_id = auth.uid()<br>authenticated: auth.uid() = user_id<br>public: (auth.uid() = user_id) | — | — |
| `account_activities` | enabled | authenticated: is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_activities.account_id AND a. | authenticated: is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_activities.account_id AND a. | — | — |
| `account_contacts` | enabled | authenticated: is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_contacts.account_id AND a.ow<br>authenticated: is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_contacts.account_id AND a.ow | authenticated: is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_contacts.account_id AND a.ow | authenticated: is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_contacts.account_id AND a.ow | authenticated: is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_contacts.account_id AND a.ow |
| `account_plans` | enabled | authenticated: public.is_admin_or_manager(auth.uid()) OR created_by = auth.uid() OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = ac | authenticated: created_by = auth.uid() AND (is_admin_or_manager(auth.uid()) OR created_by = auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) OR created_by = auth.uid() OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = ac | — |
| `accounts` | enabled | authenticated: (SELECT public.is_admin_or_manager((SELECT auth.uid()))) OR owner_id = (SELECT public.get_current_salesperson_id()) | authenticated: (SELECT public.is_admin_or_manager((SELECT auth.uid()))) OR owner_id = (SELECT public.get_current_salesperson_id()) | authenticated: (SELECT public.is_admin_or_manager((SELECT auth.uid()))) OR owner_id = (SELECT public.get_current_salesperson_id()) | authenticated: (SELECT public.is_admin_or_manager((SELECT auth.uid()))) |
| `acesso_auditoria` | enabled | authenticated: false | — | — | — |
| `acesso_delegacao` | enabled | authenticated: para_colaborador = public.acesso_meu_colaborador_id() or de_colaborador = public.acesso_meu_colaborador_id() | — | — | — |
| `acesso_papeis` | enabled | authenticated: colaborador_id = public.acesso_meu_colaborador_id() | — | — | — |
| `acesso_usuario` | enabled | authenticated: user_id = auth.uid() or auth_user_id = auth.uid()<br>authenticated: time_id is not null and time_id = public.acesso_meu_time_id() | — | authenticated: user_id = auth.uid() or auth_user_id = auth.uid() | — |
| `achievements` | enabled | authenticated: true<br>authenticated: true | authenticated: salesperson_id = public.get_current_salesperson_id()<br>authenticated: true | — | — |
| `active_power_ups` | enabled | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) OR public.has_role(auth.uid(), 'admin | authenticated: salesperson_id = public.get_current_salesperson_id() | — | — |
| `active_sessions` | enabled | authenticated: user_id = auth.uid()<br>public: has_role(auth.uid(), 'admin'::app_role)<br>public: (auth.uid() = user_id) | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() |
| `activities` | enabled | public: deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true)<br>public: auth.uid() = user_id<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: user_id = auth.uid() OR EXISTS ( SELECT 1 FROM deals WHERE deals.id = activities.deal_id AND (deals.assigned_to = auth.uid() OR deal<br>authenticated: true<br>public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: user_id = auth.uid()<br>authenticated: true<br>public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: user_id = auth.uid()<br>public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: auth.uid() = user_id<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' ) |
| `activity_audit_logs` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.activities a WHERE a.id = activity_audit_logs.activity_id AND a.salesperson_id = public.get_cur | — | — | — |
| `activity_goals` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())<br>authenticated: true | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `agenda_events` | enabled | public: is_admin_or_manager(auth.uid())<br>public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) |
| `ai_agent_actions` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.ai_agent_runs r WHERE r.id = ai_agent_actions.run_id AND ( r.salesperson_id = public.get_curren | — | — | — |
| `ai_agent_runs` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), ' | authenticated: ( salesperson_id = public.get_current_salesperson_id() OR public.has_role(auth.uid(), 'admin') ) AND status = 'pending' AND a | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.has_role(auth.uid(), 'admin') | — |
| `ai_narrative_cache` | enabled | authenticated: true<br>service_role: true | service_role: true | service_role: true | service_role: true |
| `ai_sales_insights` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = ai_sales_insights.sale_id AND (s.salesperson_id = public.get_current_sales<br>public: (EXISTS ( SELECT 1 FROM sales WHERE ((sales.id = ai_sales_insights.sale_id) AND (sales.salesperson_id = auth.uid())))) | — | — | — |
| `alteracao_pedido` | enabled | — | — | — | — |
| `alteracao_pedido_aprovador` | enabled | — | — | — | — |
| `alteracao_pedido_decisao` | enabled | — | — | — | — |
| `api_tokens` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `app_config` | enabled | — | — | — | — |
| `approval_decisions` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.approval_requests ar WHERE ar.id = request_id AND (ar.requester_id = auth.uid() OR public.is_ad | authenticated: public.is_admin_or_manager(auth.uid()) AND approver_id = auth.uid() | — | — |
| `approval_requests` | enabled | authenticated: requester_id = auth.uid() OR public.is_admin_or_manager(auth.uid())<br>authenticated: public.pode_aprovar_comercial() | — | authenticated: public.is_admin_or_manager(auth.uid()) | — |
| `approval_workflows` | enabled | authenticated: is_active = true<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `asset_usage_logs` | enabled | authenticated: user_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: user_id = auth.uid() | — | — |
| `audit_log` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role)<br>public: (auth.uid() = user_id) | — | — | — |
| `audit_logs` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: auth.uid() = actor_id | — | — |
| `auto_task_queue_settings` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `automation_runs` | enabled | authenticated: true<br>authenticated: public.is_admin_or_manager(auth.uid()) | — | — | — |
| `automation_workflows` | enabled | authenticated: is_admin_or_manager(auth.uid())<br>public: (auth.uid() IS NOT NULL) | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) |
| `available_spins` | enabled | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) OR public.has_role(auth.uid(), 'admin | — | — | — |
| `battle_participants` | enabled | public: (auth.uid() IS NOT NULL) | authenticated: salesperson_id = public.get_current_salesperson_id()<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | — |
| `blocked_ips` | enabled | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) |
| `buying_committee` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = buying_committee.sale_id AND s.salesperson_id = public.get_current_salespe<br>public: (EXISTS ( SELECT 1 FROM sales WHERE ((sales.id = buying_committee.sale_id) AND ((sales.salesperson_id = auth.uid()) OR (auth.uid() I<br>public: (EXISTS ( SELECT 1 FROM sales WHERE ((sales.id = buying_committee.sale_id) AND ((sales.salesperson_id = auth.uid()) OR (auth.uid() I | authenticated: EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = buying_committee.sale_id AND s.salesperson_id = public.get_current_salespe<br>public: (EXISTS ( SELECT 1 FROM sales WHERE ((sales.id = buying_committee.sale_id) AND ((sales.salesperson_id = auth.uid()) OR (auth.uid() I | authenticated: EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = buying_committee.sale_id AND s.salesperson_id = public.get_current_salespe<br>public: (EXISTS ( SELECT 1 FROM sales WHERE ((sales.id = buying_committee.sale_id) AND ((sales.salesperson_id = auth.uid()) OR (auth.uid() I | authenticated: EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = buying_committee.sale_id AND s.salesperson_id = public.get_current_salespe<br>public: (EXISTS ( SELECT 1 FROM sales WHERE ((sales.id = buying_committee.sale_id) AND ((sales.salesperson_id = auth.uid()) OR (auth.uid() I |
| `buying_committee_members` | enabled | public: (is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = buying_committee_members.sale_id) AND (s.salesper | public: (is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = buying_committee_members.sale_id) AND (s.salesper | public: (is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = buying_committee_members.sale_id) AND (s.salesper | public: (is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = buying_committee_members.sale_id) AND (s.salesper |
| `buying_signals` | enabled | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = ANY (ARRAY['admin'::app_role, 'ma | — | — | — |
| `cadence_ab_assignments` | enabled | authenticated: true<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: EXISTS ( SELECT 1 FROM public.prospect_cadences pc JOIN public.cadence_ab_tests t ON t.id = cadence_ab_assignments.ab_test_id | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `cadence_ab_tests` | enabled | authenticated: true<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `cadence_advanced_stats` | enabled | public: (auth.role() = 'authenticated'::text) | — | — | — |
| `cadence_alert_templates` | enabled | public: true<br>authenticated: true<br>authenticated: is_admin_or_manager(auth.uid()) | public: true<br>authenticated: is_admin_or_manager(auth.uid()) | public: true<br>authenticated: is_admin_or_manager(auth.uid()) | public: true<br>authenticated: is_admin_or_manager(auth.uid()) |
| `cadence_enrollment_rules` | enabled | authenticated: true<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `cadence_funnel_rules` | enabled | authenticated: is_admin_or_manager(auth.uid())<br>authenticated: true | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) |
| `cadence_outcome_rules` | enabled | public: true<br>authenticated: true<br>authenticated: is_admin_or_manager(auth.uid()) | public: true<br>authenticated: is_admin_or_manager(auth.uid()) | public: true<br>authenticated: is_admin_or_manager(auth.uid()) | public: true<br>authenticated: is_admin_or_manager(auth.uid()) |
| `cadence_steps` | enabled | authenticated: true | authenticated: public.pode_gerir_cadencias(auth.uid()) | authenticated: public.pode_gerir_cadencias(auth.uid()) | — |
| `cadence_tasks` | enabled | authenticated: prospect_cadence_id IN ( SELECT id FROM public.prospect_cadences WHERE salesperson_id = public.get_current_salesperson_id() ) | authenticated: prospect_cadence_id IN ( SELECT id FROM public.prospect_cadences WHERE salesperson_id = public.get_current_salesperson_id() ) | authenticated: prospect_cadence_id IN ( SELECT id FROM public.prospect_cadences WHERE salesperson_id = public.get_current_salesperson_id() ) | — |
| `cadence_versions` | enabled | authenticated: public.pode_gerir_cadencias(auth.uid()) | — | — | — |
| `cadences` | enabled | authenticated: true | authenticated: public.pode_gerir_cadencias(auth.uid()) | authenticated: public.pode_gerir_cadencias(auth.uid()) | — |
| `calendario_feriado` | enabled | authenticated: true<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `call_coaching_scorecards` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `call_conversation_metrics` | enabled | authenticated: public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')<br>authenticated: public.is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.call_recordings cr WHERE cr.id = call_conversation_me | authenticated: public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') | authenticated: public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') | authenticated: public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') |
| `call_critical_moments` | enabled | authenticated: get_current_salesperson_id() = salesperson_id OR is_admin_or_manager(auth.uid())<br>public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'admin'::app_role)) | public: (auth.uid() = owner_id) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'admin'::app_role)) | public: (has_role(auth.uid(), 'admin'::app_role) OR (owner_id = auth.uid())) |
| `call_insights` | enabled | public: (EXISTS ( SELECT 1 FROM call_recordings r WHERE ((r.id = call_insights.recording_id) AND ((r.salesperson_id = get_current_salesperso | public: (EXISTS ( SELECT 1 FROM call_recordings r WHERE ((r.id = call_insights.recording_id) AND ((r.salesperson_id = get_current_salesperso | — | — |
| `call_intelligence_triggers` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role)<br>public: (auth.role() = 'authenticated'::text) | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) |
| `call_logs` | enabled | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: (owner_id = auth.uid()) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) |
| `call_metric_benchmarks` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') |
| `call_objection_analysis` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `call_objections` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `call_question_analysis` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `call_questions` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `call_recording_ingest_jobs` | enabled | authenticated: salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid())<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid()) | — | — |
| `call_recordings` | enabled | public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: (salesperson_id = get_current_salesperson_id()) | public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: is_admin_or_manager(auth.uid()) |
| `call_sentiment_timeline` | enabled | public: (auth.role() = 'service_role'::text)<br>public: (EXISTS ( SELECT 1 FROM call_recordings cr WHERE ((cr.id = call_sentiment_timeline.recording_id) AND ((cr.salesperson_id = get_curre | public: (auth.role() = 'service_role'::text) | public: (auth.role() = 'service_role'::text) | public: (auth.role() = 'service_role'::text) |
| `call_tracking` | enabled | public: auth.uid() = user_id | — | — | — |
| `call_transcripts` | enabled | public: (EXISTS ( SELECT 1 FROM call_recordings r WHERE ((r.id = call_transcripts.recording_id) AND ((r.salesperson_id = get_current_salespe | public: (EXISTS ( SELECT 1 FROM call_recordings r WHERE ((r.id = call_transcripts.recording_id) AND ((r.salesperson_id = get_current_salespe | — | — |
| `campaign_health_alerts` | enabled | authenticated: owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) | — | — | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `category_metrics` | enabled | authenticated: true | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `challenge_progress` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | — | — | — |
| `channel_credentials` | enabled | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) |
| `channel_interactions` | enabled | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) |
| `chat_conversations` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() |
| `chat_messages` | enabled | authenticated: conversation_id IN ( SELECT id FROM public.chat_conversations WHERE salesperson_id = public.get_current_salesperson_id() ) | authenticated: conversation_id IN ( SELECT id FROM public.chat_conversations WHERE salesperson_id = public.get_current_salesperson_id() ) | — | authenticated: conversation_id IN ( SELECT chat_conversations.id FROM chat_conversations WHERE chat_conversations.salesperson_id = get_curre |
| `chave_mestra_alvo` | enabled | — | — | — | — |
| `chave_mestra_registro` | enabled | — | — | — | — |
| `churn_alert_settings` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `circuit_breaker_events` | enabled | public: is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | — | public: has_role(auth.uid(), 'admin'::app_role) |
| `client_churn_alerts_state` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | — | — | — |
| `client_interactions` | enabled | authenticated: auth.uid() = user_id OR is_admin_or_manager(auth.uid())<br>public: (is_admin_or_manager(auth.uid()) OR (auth.uid() = user_id) OR (client_id IN ( SELECT client_portfolio.client_id FROM client_portfoli | public: auth.role() = 'authenticated'<br>authenticated: auth.uid() = user_id | — | — |
| `client_portfolio` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | — | — | public: is_admin_or_manager(auth.uid()) |
| `client_renewals` | enabled | public: (is_admin_or_manager(auth.uid()) OR (client_id IN ( SELECT client_portfolio.client_id FROM client_portfolio WHERE (client_portfolio. | — | — | — |
| `clients` | enabled | public: deleted_at IS NOT NULL AND EXISTS ( SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true )<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('manager', 'admin') )<br>public: assigned_to = auth.uid() OR created_by = auth.uid()<br>authenticated: id IN ( SELECT client_id FROM public.client_portfolio WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.<br>authenticated: NOT eh_teste OR (SELECT public.ve_demonstracao())<br>public: (auth.uid() = user_id) | public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: created_by = auth.uid()<br>public: is_admin_or_manager(auth.uid())<br>public: (auth.uid() = user_id) | public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: assigned_to = auth.uid()<br>public: is_admin_or_manager(auth.uid())<br>public: (auth.uid() = user_id) | public: is_admin_or_manager(auth.uid())<br>public: auth.uid() = user_id<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' ) |
| `coaching_actions` | enabled | public: ((salesperson_id = get_current_salesperson_id()) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_r | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((salesperson_id = get_current_salesperson_id()) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_r | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) |
| `coaching_opportunities` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `coaching_scorecard_config` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role)<br>public: (auth.role() = 'authenticated'::text) | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) |
| `coaching_sessions` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: coach_id = auth.uid()<br>authenticated: salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: coach_id = auth.uid() | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: coach_id = auth.uid() | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: coach_id = auth.uid() |
| `coaching_skill_benchmarks` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `cohort_analyses` | enabled | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) |
| `collectible_badges` | enabled | public: (auth.uid() IS NOT NULL) | — | — | — |
| `combo_tracking` | enabled | authenticated: true | — | authenticated: is_admin_or_manager(auth.uid()) | — |
| `comercial_alcada_desconto` | enabled | authenticated: true | — | — | — |
| `comercial_alcada_desconto_historico` | enabled | authenticated: public.pode_aprovar_comercial() | — | — | — |
| `comercial_excecao` | enabled | authenticated: solicitado_por = auth.uid() OR public.pode_gerir_politica_comercial(auth.uid()) | authenticated: solicitado_por = auth.uid() AND COALESCE(decisao, 'pendente') = 'pendente' | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | — |
| `comercial_excecao_historico` | enabled | authenticated: public.pode_gerir_politica_comercial(auth.uid()) OR EXISTS ( SELECT 1 FROM public.comercial_excecao e WHERE e.id = excecao_id | — | — | — |
| `comercial_parametro_orcamento` | enabled | authenticated: public.pode_aprovar_comercial() | — | — | — |
| `comercial_periodo_pico` | enabled | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | — |
| `comercial_politica` | enabled | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | — |
| `comercial_politica_avaliacao` | enabled | authenticated: solicitado_por = auth.uid() OR public.pode_gerir_politica_comercial(auth.uid()) | — | — | — |
| `comercial_politica_versao` | enabled | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | authenticated: public.pode_gerir_politica_comercial(auth.uid()) | — |
| `commercial_approval_requests` | enabled | authenticated: auth.uid() = requester_id OR is_admin_or_manager(auth.uid()) | authenticated: auth.uid() = requester_id<br>authenticated: auth.uid() = requester_id | authenticated: is_admin_or_manager(auth.uid()) | — |
| `commission_bonus_awards` | enabled | authenticated: salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid()) OR public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') |
| `commission_bonuses` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: is_active = true AND ( salesperson_id IS NULL OR salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = a | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `commission_rules` | enabled | public: is_admin_or_manager(auth.uid())<br>public: ((is_active = true) AND ((salesperson_id = get_current_salesperson_id()) OR (salesperson_id IS NULL))) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `commissions` | enabled | authenticated: NOT eh_teste OR (SELECT public.ve_demonstracao())<br>public: is_admin_or_manager(auth.uid())<br>public: (salesperson_id = get_current_salesperson_id()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `committee_coverage_history` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `committee_extraction_runs` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `competitive_chat_messages` | enabled | public: ((squad_id IS NULL) OR (squad_id IN ( SELECT salespeople.squad_id FROM salespeople WHERE (salespeople.auth_user_id = auth.uid())))) | public: (((squad_id IS NULL) OR (squad_id IN ( SELECT salespeople.squad_id FROM salespeople WHERE (salespeople.auth_user_id = auth.uid())))) | public: ((squad_id IS NULL) OR (squad_id IN ( SELECT salespeople.squad_id FROM salespeople WHERE (salespeople.auth_user_id = auth.uid())))) | — |
| `competitive_seasons` | enabled | authenticated: public.is_admin_or_manager(auth.uid())<br>public: (auth.uid() IS NOT NULL) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `competitor_mentions` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.call_recordings cr JOIN public.salespeople sp ON sp.id = cr.salesperson_id WHERE cr.id = compet | authenticated: EXISTS ( SELECT 1 FROM public.call_recordings cr JOIN public.salespeople sp ON sp.id = cr.salesperson_id WHERE cr.id = compet | — | authenticated: EXISTS ( SELECT 1 FROM public.call_recordings cr JOIN public.salespeople sp ON sp.id = cr.salesperson_id WHERE cr.id = compet |
| `competitors_pricing` | enabled | public: (auth.role() = 'authenticated'::text) | authenticated: public.is_admin_or_manager(auth.uid()) | — | — |
| `competitors_registry` | enabled | public: (auth.uid() IS NOT NULL) | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') |
| `consent_records` | enabled | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: subject_id = auth.uid() OR lower(subject_email) = lower(auth.jwt() ->> 'email') | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: subject_id = auth.uid() OR lower(subject_email) = lower(auth.jwt() ->> 'email') | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: subject_id = auth.uid() OR lower(subject_email) = lower(auth.jwt() ->> 'email') | authenticated: public.is_admin_or_manager(auth.uid()) |
| `contact_engagement_score` | enabled | public: is_admin_or_manager(auth.uid())<br>public: user_owns_engagement_contact(contact_id, contact_type) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `contact_send_time_profile` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'manager'::app_role) OR public.has_role(auth.ui<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `contratos_produzidos` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `conversation_analyses` | enabled | authenticated: true<br>public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role) OR (analyzed_by = auth.uid()) OR (EXISTS ( SEL | authenticated: true<br>public: ((auth.uid() IS NOT NULL) AND (analyzed_by = auth.uid())) | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role) OR (analyzed_by = auth.uid())) | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role) OR (analyzed_by = auth.uid())) |
| `credit_outbox` | enabled | authenticated: public.is_admin_or_manager(auth.uid()) | — | — | — |
| `critical_moment_notifications` | enabled | authenticated: auth.uid() = recipient_user_id<br>public: ((recipient_user_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) | public: (auth.uid() = recipient_user_id) | public: (recipient_user_id = auth.uid()) | — |
| `cron_failure_alerts` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | — | — | — |
| `cron_job_last_run` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `cron_job_last_run_cursor` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | — | — | — |
| `cs_tickets` | enabled | public: (is_admin_or_manager(auth.uid()) OR (assigned_to = get_current_salesperson_id()) OR (client_id IN ( SELECT client_portfolio.client_i | — | — | — |
| `csat_ces_surveys` | enabled | public: is_admin_or_manager(auth.uid())<br>public: (is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1 FROM accounts a WHERE ((a.id = csat_ces_surveys.account_id) AND (a.owner_id = | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `csp_violation_reports` | enabled | authenticated: has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `custom_reports` | enabled | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid())<br>authenticated: is_shared = true | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) |
| `daily_challenge_progress` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | — | — | — |
| `daily_challenge_rotations` | enabled | anon, authenticated: false | anon, authenticated: false | anon, authenticated: false | anon, authenticated: false |
| `daily_challenges` | enabled | public: auth.uid() = user_id<br>authenticated: true | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `daily_metrics` | enabled | authenticated: public.is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `daily_streak_achievements` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | — | — | — |
| `dashboard_layouts` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() |
| `data_access_log` | enabled | public: (auth.uid() = user_id) | — | — | — |
| `data_retention_policies` | enabled | authenticated: public.is_admin_or_manager(auth.uid()) | — | — | — |
| `data_subject_requests` | enabled | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: subject_id = auth.uid() OR lower(subject_email) = lower(auth.jwt() ->> 'email') | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: subject_id = auth.uid() AND lower(subject_email) = lower(auth.jwt() ->> 'email') | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `db_rollback_snapshots` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | — | — | — |
| `dead_letter_replay_audit` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | — | — | — |
| `deal_chat_history` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | — | public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) |
| `deal_committee_coverage` | enabled | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))<br>public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) |
| `deal_health_history` | enabled | public: owner_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)<br>authenticated: true<br>authenticated: owner_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | public: (auth.uid() = owner_id) | — | — |
| `deal_health_scores` | enabled | authenticated: owner_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())<br>public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))<br>public: (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = deal_health_scores.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR | public: auth.uid() IS NOT NULL<br>authenticated: public.is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = deal_health_scores.sale_id AND s<br>public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) |
| `deal_outcomes` | enabled | public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) | public: ((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())) |
| `deal_probability_scores` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `deal_risk_signals` | enabled | public: (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = deal_risk_signals.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR  | public: auth.uid() IS NOT NULL | public: (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = deal_risk_signals.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR  | — |
| `deal_stage_history` | enabled | authenticated: sale_id IN (SELECT id FROM public.sales WHERE salesperson_id = public.get_current_salesperson_id()) OR public.is_admin_or_man | authenticated: sale_id IN ( SELECT id FROM public.sales WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_m | authenticated: sale_id IN ( SELECT id FROM public.sales WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_m | — |
| `deal_stage_transitions` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `deal_stakeholders` | enabled | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((auth.uid() = owner_id) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) |
| `deal_velocity_alerts` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `deal_velocity_predictions` | enabled | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') OR EXISTS ( SELECT 1 FROM public.sales s JOIN <br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `deals` | enabled | public: deleted_at IS NULL AND ( true )<br>public: deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true)<br>public: has_permission(auth.uid(), 'deals', 'read') OR assigned_to = auth.uid()<br>public: auth.uid() = user_id<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('manager', 'admin') )<br>public: assigned_to = auth.uid() OR created_by = auth.uid() | public: has_permission(auth.uid(), 'deals', 'create')<br>public: auth.uid() = user_id<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: created_by = auth.uid() | public: has_permission(auth.uid(), 'deals', 'update') OR assigned_to = auth.uid()<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )<br>public: assigned_to = auth.uid() OR created_by = auth.uid() | public: auth.uid() = user_id<br>public: EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' ) |
| `demand_forecasts` | enabled | public: is_authenticated() | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `designs_inbound` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'manager'::app_role) OR seller_email = auth.jwt | — | — | — |
| `devolucao_caso` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | — | — | — |
| `devolucao_frente` | enabled | authenticated: EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.id = caso_id AND (c.salesperson_id = public.get_current_salesperson_id( | — | — | — |
| `devolucao_historico` | enabled | authenticated: EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.id = caso_id AND (c.salesperson_id = public.get_current_salesperson_id( | — | — | — |
| `devolucao_item` | enabled | authenticated: EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.id = caso_id AND (c.salesperson_id = public.get_current_salesperson_id( | — | — | — |
| `dialer_queue_items` | enabled | public: (EXISTS ( SELECT 1 FROM dialer_queues q WHERE ((q.id = dialer_queue_items.queue_id) AND ((q.owner_id = auth.uid()) OR has_role(auth.<br>public: (EXISTS ( SELECT 1 FROM dialer_queues q WHERE ((q.id = dialer_queue_items.queue_id) AND ((q.owner_id = auth.uid()) OR has_role(auth. | public: (EXISTS ( SELECT 1 FROM dialer_queues q WHERE ((q.id = dialer_queue_items.queue_id) AND ((q.owner_id = auth.uid()) OR has_role(auth. | public: (EXISTS ( SELECT 1 FROM dialer_queues q WHERE ((q.id = dialer_queue_items.queue_id) AND ((q.owner_id = auth.uid()) OR has_role(auth. | public: (EXISTS ( SELECT 1 FROM dialer_queues q WHERE ((q.id = dialer_queue_items.queue_id) AND ((q.owner_id = auth.uid()) OR has_role(auth. |
| `dialer_queues` | enabled | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role))<br>public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) |
| `digital_signatures` | enabled | authenticated: created_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: created_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: created_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `document_signers` | enabled | authenticated: document_id IN ( SELECT id FROM public.digital_signatures WHERE created_by = public.get_current_salesperson_id() ) OR public. | authenticated: document_id IN ( SELECT id FROM public.digital_signatures WHERE created_by = public.get_current_salesperson_id() ) OR public. | authenticated: document_id IN ( SELECT id FROM public.digital_signatures WHERE created_by = public.get_current_salesperson_id() ) OR public. | public: is_admin_or_manager(auth.uid()) |
| `duplicate_block_logs` | enabled | authenticated: true | — | — | — |
| `edge_call_failures` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `edge_job_locks` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `edge_retry_events` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | service_role: true | — | — |
| `email_bulk_drafts` | enabled | public: (EXISTS ( SELECT 1 FROM email_bulk_jobs j WHERE ((j.id = email_bulk_drafts.job_id) AND ((j.owner_id = auth.uid()) OR has_role(auth.u | public: (EXISTS ( SELECT 1 FROM email_bulk_jobs j WHERE ((j.id = email_bulk_drafts.job_id) AND ((j.owner_id = auth.uid()) OR has_role(auth.u | public: (EXISTS ( SELECT 1 FROM email_bulk_jobs j WHERE ((j.id = email_bulk_drafts.job_id) AND ((j.owner_id = auth.uid()) OR has_role(auth.u | public: (EXISTS ( SELECT 1 FROM email_bulk_jobs j WHERE ((j.id = email_bulk_drafts.job_id) AND ((j.owner_id = auth.uid()) OR has_role(auth.u |
| `email_bulk_jobs` | enabled | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) | public: (owner_id = auth.uid()) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) | public: ((owner_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)) |
| `email_engagement_score_history` | enabled | public: ((EXISTS ( SELECT 1 FROM (sales s JOIN salespeople sp ON ((sp.id = s.salesperson_id))) WHERE ((s.id = email_engagement_score_history | — | — | — |
| `email_engagement_scores` | enabled | public: has_role(auth.uid(), 'admin'::app_role)<br>public: ((EXISTS ( SELECT 1 FROM (sales s JOIN salespeople sp ON ((sp.id = s.salesperson_id))) WHERE ((s.id = email_engagement_scores.sale_i | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) |
| `email_logs` | enabled | public: is_admin_or_manager(auth.uid()) | — | — | — |
| `email_opt_outs` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | — | authenticated: public.has_role(auth.uid(), 'admin') |
| `email_tracking_events` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() |
| `embedded_report_tokens` | enabled | authenticated: created_by = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: created_by = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: created_by = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: created_by = auth.uid() OR public.is_admin_or_manager(auth.uid()) |
| `engagement_score_history` | enabled | public: is_admin_or_manager(auth.uid())<br>public: user_owns_engagement_contact(contact_id, contact_type) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `enriched_company_intelligence` | enabled | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = ANY (ARRAY['admin'::app_role, 'ma | — | — | — |
| `entity_versions` | enabled | authenticated: public.is_admin_or_manager(auth.uid()) | public: ((auth.uid() = changed_by) OR (changed_by IS NULL)) | — | — |
| `error_log_alerts` | enabled | authenticated: has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `error_logs` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>authenticated: is_admin_or_manager(auth.uid()) | authenticated: auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid())<br>authenticated: (user_id IS NULL) OR (user_id = auth.uid()) | — | — |
| `evento_destinos` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `evento_inbox` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `evento_inbox_erros` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `evento_publicacao_falha` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `executive_briefings` | enabled | authenticated: true | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'manager'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | authenticated: public.has_role(auth.uid(), 'admin'::app_role) |
| `expansion_opportunities` | enabled | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id()))<br>public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id()) OR (EXISTS ( SELECT 1 FROM accounts a WHER | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id())) | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id())) | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id())) |
| `expansion_playbooks` | enabled | authenticated: true<br>public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `experiment_assignments` | enabled | public: is_admin_or_manager(auth.uid())<br>public: ((auth.uid() = user_id) OR is_admin_or_manager(auth.uid())) | authenticated: auth.uid() = user_id AND EXISTS ( SELECT 1 FROM public.experiments e JOIN public.experiment_variants v ON v.experiment_id = e<br>public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `experiment_variants` | enabled | public: is_admin_or_manager(auth.uid())<br>public: (auth.uid() IS NOT NULL) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `experiments` | enabled | public: is_admin_or_manager(auth.uid())<br>public: (auth.uid() IS NOT NULL) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `external_seller_map` | enabled | authenticated: is_admin_or_manager(auth.uid())<br>authenticated: true | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) |
| `feature_flags` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') | authenticated: public.has_role(auth.uid(), 'admin') |
| `feed_comments` | enabled | public: (auth.uid() IS NOT NULL) | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = (SELECT public.get_current_salesperson_id()) | authenticated: salesperson_id = (SELECT public.get_current_salesperson_id()) |
| `feed_reactions` | enabled | public: (auth.uid() IS NOT NULL) | authenticated: salesperson_id = public.get_current_salesperson_id() | — | authenticated: salesperson_id = public.get_current_salesperson_id() |
| `follow_up_audit_logs` | enabled | public: (auth.uid() IS NOT NULL) | public: (auth.uid() IS NOT NULL) | authenticated: is_admin_or_manager(auth.uid()) | — |
| `follow_up_notifications` | enabled | public: (user_id = auth.uid()) | public: (user_id = auth.uid()) | public: (user_id = auth.uid()) | public: (user_id = auth.uid()) |
| `follow_up_settings` | enabled | authenticated: true | — | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = ANY (ARRAY['admin'::app_role, 'ma | — |
| `follow_up_templates` | enabled | authenticated: is_active = true<br>public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) |
| `follow_up_territory_rules` | enabled | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role))))<br>public: ((salesperson_id = auth.uid()) OR (salesperson_id IS NULL)) | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::app_role)))) |
| `forecast_accuracy` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>public: auth.role() = 'authenticated'<br>authenticated: public.is_admin_or_manager(auth.uid()) OR snapshot_id IN ( SELECT fs.id FROM public.forecast_snapshots fs WHERE fs.owner_id I | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `forecast_confidence_scores` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>authenticated: owner_id IS NULL OR owner_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `forecast_deal_contributions` | enabled | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))<br>public: (EXISTS ( SELECT 1 FROM revenue_forecasts rf WHERE ((rf.id = forecast_deal_contributions.forecast_id) AND (has_role(auth.uid(), 'adm | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) | public: (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) |
| `forecast_narrative_dead_letters` | enabled | authenticated: public.has_role(auth.uid(), 'admin') | — | — | — |
| `forecast_snapshots` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')<br>public: auth.role() = 'authenticated'<br>authenticated: owner_id IS NULL OR owner_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `geo_access_logs` | enabled | public: has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `geo_blocked_regions` | enabled | authenticated: public.is_admin_or_manager(auth.uid())<br>public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) |
| `geocode_cache` | enabled | anon, authenticated: false | anon, authenticated: false | anon, authenticated: false | anon, authenticated: false |
| `icp_data` | enabled | authenticated: client_id IN (SELECT client_id FROM public.client_portfolio WHERE salesperson_id = public.get_current_salesperson_id()) OR pu | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | — |
| `icp_parameters` | enabled | authenticated: is_admin_or_manager(auth.uid())<br>authenticated: true | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) |
| `ids` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `inbound_reply_events` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) | — | — | — |
| `indicadores_360_chaves` | enabled | — | — | — | — |
| `integration_autotest_jobs` | enabled | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') |
| `integration_autotest_settings` | enabled | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') |
| `integration_connections` | enabled | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') |
| `integration_health_checks` | enabled | authenticated: public.has_role(auth.uid(),'admin') | authenticated: public.has_role(auth.uid(),'admin') | — | — |
| `integration_logs` | enabled | public: is_admin_or_manager(auth.uid()) | — | — | — |
| `integration_secret_refs` | enabled | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `intent_audit_logs` | enabled | authenticated: true<br>public: (auth.role() = 'authenticated'::text) | authenticated: created_by = auth.uid()<br>public: (created_by = auth.uid()) | — | — |
| `internal_edge_job_allowlist` | enabled | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `inventory_levels` | enabled | authenticated: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `ip_whitelist` | enabled | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) |
| `known_devices` | enabled | public: (auth.uid() = user_id) | public: (auth.uid() = user_id) | public: (auth.uid() = user_id) | public: (auth.uid() = user_id) |
| `kudos` | enabled | authenticated: true | authenticated: from_salesperson_id = public.get_current_salesperson_id() | authenticated: public.is_admin_or_manager(auth.uid()) | — |
| `lead_assignments` | enabled | authenticated: public.is_admin_or_manager(auth.uid()) OR salesperson_id = public.get_current_salesperson_id()<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `lead_churn_risk` | enabled | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: EXISTS ( SELECT 1 FROM public.sales s JOIN public.salespeople sp ON sp.id = s.salesperson_id WHERE s.id = lead_churn_risk.sal | — | — | — |
| `lead_detailed_logs` | enabled | authenticated: auth.uid() = created_by OR is_admin_or_manager(auth.uid())<br>authenticated: EXISTS ( SELECT 1 FROM public.clients c WHERE c.id = lead_detailed_logs.client_id AND (c.user_id = auth.uid() OR public.has_r | authenticated: auth.uid() = created_by AND ( is_admin_or_manager(auth.uid()) OR EXISTS ( SELECT 1 FROM public.clients c WHERE c.id = lead_de | — | — |
| `lead_intelligence_metrics` | enabled | authenticated: true | — | — | — |
| `lead_routing_log` | enabled | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | — | — |
| `lead_routing_rules` | enabled | authenticated: true<br>authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `lead_score_explanations` | enabled | public: has_role(auth.uid(), 'admin'::app_role)<br>public: ((EXISTS ( SELECT 1 FROM (sales s JOIN salespeople sp ON ((sp.id = s.salesperson_id))) WHERE ((s.id = lead_score_explanations.sale_i<br>public: (auth.role() = 'service_role'::text) | public: has_role(auth.uid(), 'admin'::app_role)<br>public: (auth.role() = 'service_role'::text) | public: has_role(auth.uid(), 'admin'::app_role)<br>public: (auth.role() = 'service_role'::text) | public: has_role(auth.uid(), 'admin'::app_role)<br>public: (auth.role() = 'service_role'::text) |
| `lead_score_history` | enabled | public: ((EXISTS ( SELECT 1 FROM (sales s JOIN salespeople sp ON ((sp.id = s.salesperson_id))) WHERE ((s.id = lead_score_history.sale_id) AN | public: (auth.role() = 'service_role'::text) | — | — |
| `lead_score_trends` | enabled | public: (auth.role() = 'authenticated'::text) | — | — | — |
| `lead_scores` | enabled | public: (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = lead_scores.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR is_adm | public: (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = lead_scores.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR is_adm | public: (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = lead_scores.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR is_adm | public: (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = lead_scores.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR is_adm |
| `lead_source_configs` | enabled | public: (auth.role() = 'authenticated'::text) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `league_history` | enabled | public: (salesperson_id IN ( SELECT salespeople.id FROM salespeople WHERE (salespeople.auth_user_id = auth.uid()))) | — | — | — |
| `league_members` | enabled | authenticated: true | authenticated: salesperson_id = (SELECT public.get_current_salesperson_id()) AND league_id IN ( SELECT l.id FROM public.leagues l WHERE l.ti | authenticated: is_admin_or_manager(auth.uid()) | — |
| `leagues` | enabled | authenticated: true | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) AND NOT EXISTS ( SELECT 1 FROM public.league_members m WHERE m.league_id = leagues.id  |
| `login_alerts` | enabled | public: (auth.uid() = user_id) | — | public: (auth.uid() = user_id) | — |
| `login_attempts` | enabled | public: EXISTS ( SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin' )<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | service_role: true | — | — |
| `maintenance_log` | enabled | authenticated: public.has_role(auth.uid(), 'admin')<br>anon, authenticated: true | anon, authenticated: true | anon, authenticated: true | anon, authenticated: true |
| `message_templates` | enabled | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) | public: (salesperson_id = get_current_salesperson_id()) |
| `mfa_verification_attempts` | enabled | public: (auth.uid() = user_id) | — | — | — |
| `migration_log` | enabled | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `monthly_sales_summary` | enabled | authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'manager'::app_role) | — | — | — |
| `mood_entries` | enabled | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) | — |
| `mql_qualifications` | enabled | authenticated: auth.uid() = qualified_by OR is_admin_or_manager(auth.uid())<br>authenticated: qualified_by = public.get_current_salesperson_id() OR EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = mql_qualifications.s | authenticated: auth.uid() = qualified_by OR is_admin_or_manager(auth.uid())<br>authenticated: qualified_by = public.get_current_salesperson_id() OR EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = mql_qualifications.s | authenticated: auth.uid() = qualified_by OR is_admin_or_manager(auth.uid())<br>authenticated: qualified_by = public.get_current_salesperson_id() OR EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = mql_qualifications.s | authenticated: auth.uid() = qualified_by OR is_admin_or_manager(auth.uid())<br>authenticated: qualified_by = public.get_current_salesperson_id() OR EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = mql_qualifications.s |
| `notification_preferences` | enabled | authenticated: user_id = auth.uid()<br>public: (auth.uid() = user_id) | authenticated: user_id = auth.uid()<br>public: (auth.uid() = user_id) | authenticated: user_id = auth.uid()<br>public: (auth.uid() = user_id) | authenticated: user_id = auth.uid()<br>public: (auth.uid() = user_id) |
| `notifications` | enabled | authenticated: user_id = auth.uid()<br>authenticated: type = 'churn_alert' AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'))<br>public: (auth.uid() = user_id) | authenticated: user_id = auth.uid() OR public.is_admin_or_manager(auth.uid())<br>public: (auth.uid() = user_id) | authenticated: user_id = auth.uid() | authenticated: user_id = auth.uid() |
| `nps_surveys` | enabled | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()) | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())<br>authenticated: get_current_salesperson_id() = salesperson_id | authenticated: salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())<br>authenticated: get_current_salesperson_id() = salesperson_id OR is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: get_current_salesperson_id() = salesperson_id OR is_admin_or_manager(auth.uid()) |
| `objection_library` | enabled | authenticated: true<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') |
| `objections_library` | enabled | authenticated: true | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `onboarding_journeys` | enabled | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id()))<br>public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id()) OR (EXISTS ( SELECT 1 FROM accounts a WHER | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id())) | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id())) | public: (is_admin_or_manager(auth.uid()) OR (owner_salesperson_id = get_current_salesperson_id())) |
| `onboarding_steps` | enabled | public: (EXISTS ( SELECT 1 FROM onboarding_journeys j WHERE ((j.id = onboarding_steps.journey_id) AND (is_admin_or_manager(auth.uid()) OR (j<br>public: (EXISTS ( SELECT 1 FROM onboarding_journeys j WHERE ((j.id = onboarding_steps.journey_id) AND (is_admin_or_manager(auth.uid()) OR (j | public: (EXISTS ( SELECT 1 FROM onboarding_journeys j WHERE ((j.id = onboarding_steps.journey_id) AND (is_admin_or_manager(auth.uid()) OR (j | public: (EXISTS ( SELECT 1 FROM onboarding_journeys j WHERE ((j.id = onboarding_steps.journey_id) AND (is_admin_or_manager(auth.uid()) OR (j | public: (EXISTS ( SELECT 1 FROM onboarding_journeys j WHERE ((j.id = onboarding_steps.journey_id) AND (is_admin_or_manager(auth.uid()) OR (j |
| `orcamento_mudanca` | enabled | authenticated: EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = orcamento_mudanca.quote_id) | — | — | — |
| `order_items` | enabled | authenticated: is_admin_or_manager(auth.uid())<br>public: (EXISTS ( SELECT 1 FROM orders o WHERE ((o.id = order_items.order_id) AND ((o.user_id = auth.uid()) OR has_role(auth.uid(), 'admin': | authenticated: is_admin_or_manager(auth.uid())<br>public: (EXISTS ( SELECT 1 FROM orders o WHERE ((o.id = order_items.order_id) AND (o.user_id = auth.uid())))) | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) |
| `order_status_events` | enabled | authenticated: is_admin_or_manager(auth.uid())<br>public: (EXISTS ( SELECT 1 FROM orders o WHERE ((o.id = order_status_events.order_id) AND ((o.user_id = auth.uid()) OR has_role(auth.uid(),  | — | — | — |
| `orders` | enabled | authenticated: is_admin_or_manager(auth.uid())<br>authenticated: auth.uid() = user_id<br>authenticated: salesperson_id IS NOT NULL AND salesperson_id = get_current_salesperson_id()<br>authenticated: NOT eh_teste OR (SELECT public.ve_demonstracao()) | authenticated: is_admin_or_manager(auth.uid())<br>public: (auth.uid() = user_id) | authenticated: is_admin_or_manager(auth.uid()) | authenticated: is_admin_or_manager(auth.uid()) |
| `outbound_messages` | enabled | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | authenticated: owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()) | — |
| `outbox` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `outbox_entregas` | enabled | service_role: true | service_role: true | service_role: true | service_role: true |
| `page_analytics` | enabled | authenticated: salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid())<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | authenticated: salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid()) | authenticated: salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid()) | — |
| `password_history` | enabled | public: (auth.uid() = user_id) | — | — | — |
| `password_reset_requests` | enabled | authenticated: auth.uid() IS NOT NULL AND user_email = get_current_user_email()<br>authenticated: has_role(auth.uid(), 'admin'::app_role) | authenticated: user_id = auth.uid() AND user_email = public.get_current_user_email() AND status = 'pending'<br>authenticated: has_role(auth.uid(), 'admin'::app_role) | authenticated: has_role(auth.uid(), 'admin'::app_role) | authenticated: has_role(auth.uid(), 'admin'::app_role) |
| `pedido_envio_parcial` | enabled | authenticated: solicitado_por = (SELECT auth.uid()) OR public.pode_aprovar_comercial() OR EXISTS ( SELECT 1 FROM public.orders o WHERE o.id  | — | — | — |
| `pedido_fato` | enabled | authenticated: public.pode_aprovar_comercial() OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = pedido_fato.order_id) | — | — | — |
| `pedidos` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `performance_bets` | enabled | authenticated: salesperson_id = (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() LIMIT 1) OR public.is_admin_or_manager(au | authenticated: salesperson_id = public.get_current_salesperson_id() | authenticated: salesperson_id = public.get_current_salesperson_id() | — |
| `performance_impact_factors` | enabled | public: (auth.role() = 'authenticated'::text) | — | — | — |
| `permissions` | enabled | authenticated: public.is_admin_or_manager(auth.uid())<br>public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) |
| `person_intelligence` | enabled | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = ANY (ARRAY['admin'::app_role, 'ma | — | — | — |
| `personal_assistant_briefings` | enabled | authenticated: salesperson_id IN (SELECT s.id FROM public.salespeople s WHERE s.auth_user_id = auth.uid())<br>authenticated: public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'manager'::app_role) | authenticated: salesperson_id IN (SELECT s.id FROM public.salespeople s WHERE s.auth_user_id = auth.uid()) | authenticated: salesperson_id IN (SELECT s.id FROM public.salespeople s WHERE s.auth_user_id = auth.uid()) | — |
| `personal_assistant_nudges` | enabled | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() )<br>authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) | authenticated: salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) | — |
| `pii_probe_events` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `pii_probe_leads` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `pipeline_coverage_recommendations` | enabled | authenticated: true | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: true | authenticated: public.has_role(auth.uid(), 'admin') |
| `pipeline_coverage_snapshots` | enabled | authenticated: true | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') | authenticated: public.has_role(auth.uid(), 'admin') |
| `pipeline_inspection_snapshots` | enabled | public: (is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1 FROM sales s WHERE ((s.id = pipeline_inspection_snapshots.sale_id) AND (s.sal | public: is_admin_or_manager(auth.uid()) | — | — |
| `pipeline_inspections` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.sales s WHERE s.id = pipeline_inspections.sale_id AND s.salesperson_id = public.get_current_sal<br>public: (EXISTS ( SELECT 1 FROM sales WHERE ((sales.id = pipeline_inspections.sale_id) AND ((sales.salesperson_id = auth.uid()) OR (auth.uid | public: (EXISTS ( SELECT 1 FROM user_roles WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = ANY (ARRAY['admin'::app_role, 'ma | — | — |
| `pipeline_stages` | enabled | authenticated: true<br>authenticated: true<br>authenticated: is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid())<br>authenticated: is_admin_or_manager(auth.uid()) |
| `pipelines` | enabled | authenticated: true<br>authenticated: true | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `plan_rollback_ddl` | enabled | service_role: true<br>authenticated: public.has_role(auth.uid(), 'admin'::public.app_role) | service_role: true | service_role: true | service_role: true |
| `playbook_items` | enabled | authenticated: true | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `playbook_progress` | enabled | authenticated: completed_by = public.get_current_salesperson_id() OR sale_id IN ( SELECT id FROM public.sales WHERE salesperson_id = public.<br>public: (auth.role() = 'authenticated'::text)<br>public: (auth.uid() = completed_by) | authenticated: completed_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())<br>public: (auth.uid() = completed_by) | authenticated: completed_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())<br>public: (auth.uid() = completed_by) | authenticated: completed_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())<br>public: (auth.uid() = completed_by) |
| `playbooks` | enabled | authenticated: true | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) | public: is_admin_or_manager(auth.uid()) |
| `portfolio_settings` | enabled | authenticated: has_role(auth.uid(), 'admin')<br>authenticated: is_public = true<br>public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) | public: has_role(auth.uid(), 'admin'::app_role) |
| `price_alerts` | enabled | authenticated: is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | — |
| `price_history` | enabled | authenticated: is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | — | — |
| `price_protection_rules` | enabled | public: (auth.role() = 'authenticated'::text) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `pricing_rules` | enabled | public: (auth.role() = 'authenticated'::text) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) | authenticated: public.is_admin_or_manager(auth.uid()) |
| `private.acesso_dp` | enabled | — | — | — | — |
| `private.alteracao_pedido_aprovador_previsto` | enabled | — | — | — | — |
| `private.colaborador_dp` | enabled | — | — | — | — |
| `private.colaborador_dp_trilha` | enabled | — | — | — | — |
| `private.comissao_percentual_dp` | enabled | — | — | — | — |
| `private.destino_ligado` | enabled | — | — | — | — |
| `private.giros_creditados` | enabled | — | — | — | — |
| `private.marca_de_teste_aplicada` | enabled | — | — | — | — |
| `private.marca_de_teste_correcao` | enabled | — | — | — | — |
| `private.marca_de_teste_historico` | enabled | — | — | — | — |
| … +203 linhas — lista completa em `context.json` | | | | | |

> `—` com RLS ligado = ninguém além de service_role. `sem RLS` = qualquer chave anon lê/escreve tudo.

## Onde o RLS é IGNORADO (service_role) — 583 arquivo(s)

- `scripts/ai-context/cenarios.mjs`
- `scripts/ai-context/gerar.unit.mjs`
- `scripts/check-edge-public-surface.mjs`
- `scripts/check-service-role-usage.mjs`
- `scripts/db/generate-schema-sql.py`
- `scripts/deno-test-suite.mjs`
- `scripts/deno-test-suite.test.mjs`
- `scripts/gen-api-catalog.mjs`
- `scripts/inventario/gerar-banco.mjs`
- `scripts/lib/requireSupabaseAdminEnv.ts`
- `scripts/qa/inventario-policies.mjs`
- `scripts/regras_negocio/generate.py`
- `scripts/run-win-loss-analysis.ts`
- `scripts/security/check-no-committed-service-role.ts`
- `scripts/seed-august-sales.ts`
- `scripts/seed-deal-outcomes.ts`
- `scripts/seed-fake-data.ts`
- `scripts/seed-probe.ts`
- `scripts/seed-race-cars.ts`
- `scripts/seed-real-people.ts`
- `scripts/supabase_snapshot/snapshot.py`
- `src/components/admin/PlatformDiagnosticsPanel.test.tsx`
- `src/components/admin/PlatformDiagnosticsPanel.tsx`
- `src/hooks/activities/activitiesSoftDelete.guard.test.ts`
- `src/hooks/admin/useJsonbPiiScan.test.tsx`
- `src/hooks/admin/useJsonbPiiScan.ts`
- `src/hooks/admin/usePlatformDiagnostics.test.tsx`
- `src/hooks/admin/usePlatformDiagnostics.ts`
- `src/hooks/engagement/useEngagementScore.ts`
- `src/hooks/reporting/useLinksInternosDeRelatorio.ts`
- `src/lib/ops/saudeOperacional.ts`
- `src/pages/EmbeddedReportByTokenPage.tsx`
- `src/test/avisoDispositivoNovo.guard.test.ts`
- `src/test/security/fn-cleanup-webhook-dedupe-privileges.test.ts`
- `supabase/functions/_shared/alert-escalation.ts`
- `supabase/functions/_shared/alert-escalation_test.ts`
- `supabase/functions/_shared/auth-client-canary.ts`
- `supabase/functions/_shared/auth-client-canary_test.ts`
- `supabase/functions/_shared/auth-client.ts`
- `supabase/functions/_shared/canonical-hardening_contract_test.ts`
- `supabase/functions/_shared/channel-interactions.ts`
- `supabase/functions/_shared/circuit-breaker.ts`
- `supabase/functions/_shared/contratos-de-entrada_cobertura_contract_test.ts`
- `supabase/functions/_shared/cron-job-auth.ts`
- `supabase/functions/_shared/cron-request-auth.ts`
- `supabase/functions/_shared/edge-runtime-regressions_contract_test.ts`
- `supabase/functions/_shared/gate_de_autenticacao_contract_test.ts`
- `supabase/functions/_shared/internal-service-auth.ts`
- `supabase/functions/_shared/privileged-churn-auth_contract_test.ts`
- `supabase/functions/_shared/promo-tarefas/bancoSupabase.ts`
- `supabase/functions/_shared/promo-tarefas/eventos.ts`
- `supabase/functions/_shared/push-preferences.ts`
- `supabase/functions/_shared/push-preferences_test.ts`
- `supabase/functions/_shared/rate-limit.ts`
- `supabase/functions/_shared/retry.ts`
- `supabase/functions/_shared/secret-refs.ts`
- `supabase/functions/_shared/transactional-email-sender.ts`
- `supabase/functions/_shared/unsubscribe.ts`
- `supabase/functions/_shared/webhook-auth.ts`
- `supabase/functions/_shared/webhook-auth_test.ts`
- `supabase/functions/_shared/webhook-inbound-log.ts`
- `supabase/functions/access-denied-alerts/index.ts`
- `supabase/functions/account-engagement-aggregator/index.ts`
- `supabase/functions/activity-goal-alerts/index.ts`
- `supabase/functions/admin-invite-user/index.ts`
- `supabase/functions/aggregate-coaching-scorecard/index.ts`
- `supabase/functions/ai-agent-orchestrator/index.ts`
- `supabase/functions/ai-copilot/index.ts`
- `supabase/functions/analyze-call/index.ts`
- `supabase/functions/analyze-conversation/index.ts`
- `supabase/functions/analyze-pipeline-coverage/index.ts`
- `supabase/functions/analyze-skill-gaps/index.ts`
- `supabase/functions/analyze-stage-conversion/index.ts`
- `supabase/functions/analyze-win-loss/index.ts`
- `supabase/functions/auto-reassign-inactive/contract_test.ts`
- `supabase/functions/auto-reassign-inactive/index.ts`
- `supabase/functions/behavioral-analysis/index.ts`
- `supabase/functions/broadcast-sale-notification/index.ts`
- `supabase/functions/calculate-committee-coverage/index.ts`
- `supabase/functions/calculate-deal-health/index.ts`
- `supabase/functions/campaign-health-alert/authz_test.ts`
- `supabase/functions/campaign-health-alert/index.ts`
- `supabase/functions/challenge-expiration-alerts/index.ts`
- `supabase/functions/check-lead-sla/index.ts`
- `supabase/functions/check-quote-expiration/index.ts`
- `supabase/functions/check-v4-callback-alerts/index.ts`
- `supabase/functions/coaching-intelligence/index.ts`
- `supabase/functions/compute-forecast-accuracy/index.ts`
- `supabase/functions/conversational-intelligence/index.ts`
- `supabase/functions/create-stagnant-tasks/index.ts`
- `supabase/functions/credit-dispatch/index.ts`
- `supabase/functions/cron-failure-alerter/dead-letter-rbac.test.ts`
- `supabase/functions/cron-failure-alerter/index.test.ts`
- `supabase/functions/cron-failure-alerter/index.ts`
- `supabase/functions/csp-report/index.ts`
- `supabase/functions/deal-risk-digest/index.ts`
- `supabase/functions/demand-forecast/index.ts`
- `supabase/functions/detect-client-churn-alerts/index.ts`
- `supabase/functions/detect-coaching-opportunities/index.ts`
- `supabase/functions/detect-stuck-deals/cron-e-botoes-auth_test.ts`
- `supabase/functions/detect-stuck-deals/cron_e_botoes_auth_test.ts`
- `supabase/functions/detect-stuck-deals/index.ts`
- `supabase/functions/dispatch-webhook/authz_test.ts`
- `supabase/functions/dispatch-webhook/index.ts`
- `supabase/functions/edge-retry-threshold-alert/index.ts`
- `supabase/functions/email-bulk-retry/authz_test.ts`
- `supabase/functions/email-bulk-retry/index.ts`
- `supabase/functions/email-bulk-send/index.ts`
- `supabase/functions/email-composer-bulk/index.ts`
- `supabase/functions/email-unsubscribe/index.ts`
- `supabase/functions/engagement-score-recompute/rotinas_diarias_test.ts`
- `supabase/functions/error-log-alerter/index.ts`
- `supabase/functions/external-db-bridge/index.ts`
- `supabase/functions/extract-committee-from-call/index.ts`
- `supabase/functions/extract-deal-stakeholders/index.ts`
- `supabase/functions/forecast-narrative/index.ts`
- `supabase/functions/generate-coaching-actions/index.ts`
- `supabase/functions/generate-executive-briefing/index.ts`
- `supabase/functions/generate-loss-coaching/index.ts`
- `supabase/functions/generate-urgent-client-tasks/index.ts`
- `supabase/functions/helpdesk-sync/index.ts`
- `supabase/functions/helpdesk-sync/rotina_test.ts`
- `supabase/functions/inbound-email-webhook/index.ts`
- `supabase/functions/ip-gate/index.ts`
- `supabase/functions/lead-scoring/index.ts`
- `supabase/functions/log-web-vitals/index.ts`
- `supabase/functions/mine-win-loss-patterns/index.ts`
- `supabase/functions/multichannel-status-webhook/index.ts`
- `supabase/functions/new-device-alert/index.ts`
- `supabase/functions/next-best-action/index.ts`
- `supabase/functions/notify-critical-pattern/index.ts`
- `supabase/functions/notify-v4-quote-status/index.ts`
- `supabase/functions/personal-assistant-stream/personal-assistant-stream_test.ts`
- `supabase/functions/pipeline-pulse-aggregator/index.ts`
- `supabase/functions/predict-deal-velocity/index.ts`
- `supabase/functions/predict-deal-velocity/negocio_encerrado_test.ts`
- `supabase/functions/predict-quota-attainment/index.ts`
- `supabase/functions/predictive-scoring-explain/index.ts`
- `supabase/functions/pricing-intelligence/index.ts`
- `supabase/functions/process-cadence-tasks/index.ts`
- `supabase/functions/process-call-recording-ingest/index.ts`
- `supabase/functions/process-race-event/index.ts`
- `supabase/functions/process-scheduled-sends/index.ts`
- `supabase/functions/push-subscribe/erros_test.ts`
- `supabase/functions/qbr-generator/index.ts`
- `supabase/functions/qbr-scheduler/index.ts`
- `supabase/functions/ranking-api/index.ts`
- `supabase/functions/receive-credit-decision/condicoes_do_financeiro_test.ts`
- `supabase/functions/receive-credit-decision/index.ts`
- `supabase/functions/receive-design-sync/index.ts`
- … +433 (lista completa em `context.json`)

## Funções SQL `SECURITY DEFINER` (rodam com privilégio do dono, ignoram RLS)

- `_revoga_anon_em_ddl`
- `acesso_aplicar`
- `acesso_auditar`
- `acesso_chefe_id`
- `acesso_meu_colaborador_id`
- `acesso_meu_time_id`
- `acesso_meus_papeis`
- `acesso_minha_conta_id`
- `acesso_pode`
- `acesso_retirada_em_vigor`
- `acesso_tem_papel`
- `acesso_tratar_evento`
- `add_league_weekly_xp`
- `add_salesperson_xp`
- `admin_capture_rollback_snapshot`
- `admin_edge_cron_status`
- `admin_get_cron_job_stats`
- `admin_get_rollback_rate_series`
- `admin_marca_de_teste_clientes`
- `admin_marca_de_teste_definir`
- `admin_marca_de_teste_historico`
- `admin_reset_query_stats`
- `admin_settle_performance_bets`
- `admin_top_queries`
- `alteracao_pedido_aprovador_definir`
- `alteracao_pedido_aprovadores`
- `alteracao_pedido_areas_de`
- `alteracao_pedido_avisar`
- `alteracao_pedido_cancelar`
- `alteracao_pedido_cobrar_atraso`
- `alteracao_pedido_confirmar_cliente`
- `alteracao_pedido_decidir`
- `alteracao_pedido_listar`
- `alteracao_pedido_solicitar`
- `anonymize_data_subject`
- `anonymize_jsonb_pii`
- `aplicar_modo_fiscal`
- `append_agent_step`
- `approval_request_criar`
- `approve_agent_run`
- `arquivar_cadencia`
- `assign_cadence_variant`
- `assign_task_to_squad`
- `audit_activity_changes`
- `audit_log_row_change`
- `audit_trigger`
- `audit_trigger_func`
- `audit_user_roles_change`
- `auto_add_client_to_portfolio`
- `auto_assign_lead`
- `auto_create_commission`
- `auto_create_sale_followup`
- `auto_enroll_in_cadence`
- `auto_enroll_quote_cadence`
- `auto_link_sale_to_account`
- `auto_pause_cadence_on_response`
- `auto_promote_sequence_winners`
- `auto_set_forecast_category`
- `auto_victory_post`
- `aviso_e_de_antes`
- `aviso_fica_guardado`
- `avisos_antigos_como_historico`
- `award_achievement_if_not_exists`
- `award_bonus_if_eligible`
- `award_sale_xp`
- `award_salesperson_xp`
- `award_xp_on_quote_approved_via_cadence`
- `award_xp_on_quote_cadence_task_complete`
- `backfill_orders_conversion_seq`
- `badges_desde`
- `broadcast_sale_completed`
- `bulk_approve_assignments`
- `bulk_recompute_engagement`
- `cadencia_e_de_teste`
- `cadencia_motivo_de_parada`
- `cadencia_parar_por_motivo`
- `cadencia_reagendar_tentativa`
- `cadencias_ativas_para_gifts`
- `calculate_account_score`
- `calculate_daily_challenge_streak`
- `calculate_deal_health`
- `calculate_deal_risk_score`
- `calendario_feriado_importar`
- `capture_salesperson_telemetry`
- `champions_falha_republicada_entrega`
- `champions_fato_publicar`
- `champions_outbox_enfileirar_sem_entrega`
- `channel_credentials_limpa_segredos`
- `check_2fa_failed_attempts`
- `check_battle_achievements`
- `check_is_first_activation`
- `check_is_first_sale`
- `check_quote_expirations`
- `check_rate_limit`
- `check_report_embed_rate`
- `check_sla_violations`
- `check_webhook_rate_limit`
- `claim_daily_challenge_reward`
- `claim_email_bulk_drafts_for_retry`
- `claim_pending_cadence_tasks`
- `claim_streak_achievements`
- `claim_supply_outbox`
- `claim_webhook_outbox`
- `claim_weekly_challenge_reward`
- `claim_winloss_outbox`
- `cleanup_expired_narrative_cache`
- `cliente_respondeu_tratar`
- `coaching_progress_by_salesperson`
- `colaborador_dp_receber`
- `comercial_alcada_definir`
- `comercial_alcada_desconto_checa_sobreposicao`
- `comercial_alcada_desconto_registra`
- `comercial_alcada_encerrar`
- `comercial_alcada_historico`
- `comercial_alcada_listar`
- `comercial_alcada_vigente`
- `comercial_desconto_avaliar`
- `comercial_desconto_avaliar_vendedor`
- `comercial_desconto_decidir`
- `comercial_desconto_fila`
- `comercial_desconto_solicitar`
- `comercial_desconto_workflow_id`
- `comercial_horas_uteis_somar`
- `comercial_orcamento_valor`
- `comercial_parametro_orcamento_definir`
- `comercial_parametro_orcamento_vigente`
- `comercial_politica_nova_versao`
- `comercial_politica_publicar`
- `complete_agent_run`
- `complete_call_recording_ingest_job`
- `compute_challenge_progress_value`
- `compute_cohort_retention`
- `compute_customer_health_v2`
- `compute_forecast_rollup`
- `compute_optimal_send_time`
- `compute_pipeline_inspection`
- `compute_salesperson_retention_cohort`
- `compute_scheduled_report_next_run`
- `conceder_badges`
- `conceder_badges_ranking_mensal`
- `conta_ativa`
- `conta_conferir`
- `conta_desativada`
- `convert_quote_to_order`
- `count_failed_login_attempts`
- `count_reset_requests_24h`
- `create_activities_from_action_items`
- `create_agent_run`
- `create_channel_credential`
- `create_winloss_webhook_subscription`
- `data_subject_requests_guard_payload`
- `decide_approval_request`
- `decide_commercial_approval`
- `declare_step_winner`
- `dequeue_call_recording_ingest_jobs`
- `detect_renewal_risks`
- `detect_slow_queries`
- `detect_stalled_cron_jobs`
- `devolver_cadencia_ao_uso`
- `disable_sms`
- `disable_totp`
- `dp_tratar_evento`
- `duplicar_cadencia`
- `e_da_direcao`
- `encerrar_cadencias_no_prazo`
- `enforce_telemetry_retention`
- `enqueue_v4_callback`
- `enqueue_webhook_event`
- `enrich_lead_data`
- `enroll_quote_in_cadence`
- `evento_inbox_ao_receber`
- `evento_inbox_processar`
- `eventos_cron_valido`
- `eventos_destino_ativar`
- `eventos_destino_salvar`
- `eventos_finalizar`
- `eventos_publicar`
- `eventos_receber`
- `eventos_reenfileirar`
- `eventos_reenviar_janela`
- `eventos_reprocessar_entrada`
- `eventos_reprocessar_sem_tratador`
- `eventos_republicar_sem_destino`
- `eventos_reservar_lote`
- `eventos_rota_testar`
- `eventos_segredo_destino`
- `eventos_tratador_do_sistema`
- `expire_pending_approval_requests`
- `finalize_race_season`
- `find_matching_cadence_rule`
- `finish_supply_outbox`
- `finish_webhook_outbox`
- `finish_winloss_outbox`
- `flag_commission_for_review`
- `fn_admin_cleanup_stale_logs`
- `fn_admin_conversion_trail`
- `fn_admin_cron_alert_breakdown`
- `fn_admin_cron_alert_metrics`
- `fn_admin_csp_violations`
- `fn_admin_get_new_cron_failures`
- `fn_admin_get_new_error_logs`
- `fn_admin_list_dead_letter_ingest_jobs`
- `fn_admin_mark_cron_failure_alerted`
- `fn_admin_mark_error_logs_alerted`
- `fn_admin_platform_slo`
- `fn_admin_replay_dead_letter_ingest_job`
- `fn_admin_reset_circuit`
- `fn_admin_security_definer_exposure`
- `fn_admin_wal_health`
- `fn_admin_web_vitals_p75`
- `fn_alerta_comissao_sem_compra`
- `fn_apply_data_retention`
- `fn_auto_map_inbound_seller`
- `fn_backfill_orders_conversion_seq`
- `fn_calculate_icp_score`
- `fn_check_slo_burn_rate`
- `fn_cleanup_stale_logs`
- `fn_cleanup_webhook_dedupe`
- `fn_comissao_motivo_de_nao_firmar`
- `fn_commission_rate_for`
- `fn_commission_rates_for_salespeople`
- `fn_commission_rule_for`
- `fn_confirma_comissoes_maduras`
- `fn_convert_quote_to_sale`
- `fn_csp_report_ingest`
- `fn_csp_reports_purge`
- `fn_gc_call_recording_ingest_jobs`
- `fn_get_orders_conversion_seq_last`
- `fn_icp_recalcular_por_parametros`
- `fn_icp_sincronizar_faltantes`
- `fn_icp_sync_client`
- `fn_itens_do_orcamento_para_item`
- `fn_list_cron_jobs`
- `fn_marcar_dados_de_teste_existentes`
- `fn_notifica_admins`
- `fn_provisiona_comissao_do_pedido`
- `fn_purge_rollback_snapshots`
- `fn_quotes_inbound_ordering_guard`
- `fn_record_conversion_attempt`
- `fn_sku_gifts_do_item_orcamento`
- `fn_sku_gifts_do_item_pedido`
- `fn_slo_burn_rate`
- `fn_test_backdate_cron_alert`
- `fn_test_cleanup_cron_alerts`
- `fn_test_mark_cron_failure`
- `fn_test_simulate_stalled_check`
- `fn_wal_health_interno`
- `frete_politica_avaliar`
- `frete_politica_simular`
- `generate_api_token`
- `generate_cadence_tasks`
- `generate_device_fingerprint`
- `generate_mfa_backup_codes`
- `gerar_codigo_sms_mfa`
- `get_ab_test_results`
- `get_account_engagement_summary`
- `get_active_salespeople`
- `get_auto_paused_count`
- `get_bulk_job_summary`
- `get_cadence_metrics`
- `get_campaign_delivery_stats`
- `get_campaign_optout_rates`
- `get_campaign_recovery_rates`
- `get_client_purchase_heatmap`
- `get_client_seasonality`
- `get_client_top_products`
- `get_current_salesperson_id`
- `get_current_user_email`
- `get_deleted_records`
- `get_dialer_queue_stats`
- `get_embedded_report_by_token`
- `get_engagement_leaderboard`
- `get_global_send_time_stats`
- `get_industry_benchmark_stats`
- `get_industry_seasonality`
- `get_industry_top_products`
- `get_login_lockout_status`
- `get_mfa_status`
- `get_purchase_intelligence_summary`
- `get_recovery_by_failure_type`
- `get_salesperson_activity_report`
- `get_score_trend`
- `get_semantic_coverage`
- `get_top_accounts`
- `get_user_permissions`
- `get_user_role`
- `grant_task_xp`
- `ha_outro_administrador`
- `handle_audit_logging`
- `handle_new_user_role`
- `handle_performance_update`
- `handle_sale_commissions`
- `handle_template_versioning`
- `handle_territory_conquest`
- `hard_delete_record`
- `has_pending_reset_request`
- `has_role`
- `increment_asset_view_count`
- `increment_combo`
- `increment_embed_view`
- `increment_goal_progress`
- `increment_race_car_overtakes`
- `increment_race_car_wins`
- `increment_sales_streak`
- `increment_v4_callback_metric`
- `incrementar_versao_cadencia_por_passo`
- `indicadores_360_champions`
- `initialize_totp`
- `is_admin_or_manager`
- `is_authenticated`
- `is_coordenador_comercial`
- `is_country_blocked`
- `is_email_opted_out`
- `is_ip_blocked`
- `is_ip_whitelisted`
- `is_known_device`
- `is_mfa_enabled`
- `is_salesperson_active`
- `is_webhook_host_allowed`
- `item_ja_comprado`
- `lancar_ajuste_de_xp`
- `log_audit_event`
- `log_data_access`
- `log_lead_stage_transition`
- `log_order_creation`
- `log_order_status_change`
- `log_rate_limit`
- `log_security_event`
- `maintain_sales_streaks`
- `manage_stock_on_sale`
- `manual_xp_adjustment`
- `marca_de_teste_em_correcao`
- `mark_all_notifications_read`
- `mark_entity_for_reindex`
- `match_reply_to_enrollment`
- `match_semantic`
- `match_weekly_players`
- `match_whatsapp_reply_to_enrollment`
- `mfa_sms_status`
- `mirror_activity_to_account`
- `modo_fiscal_pedir_conferencia`
- `next_dialer_item`
- `nome_da_conta`
- `notify_asset_influence_boost`
- `notify_critical_moment_created`
- `notify_critical_winloss_pattern`
- `notify_rank_overtake`
- `notify_sale_completion`
- `notify_salesperson_on_bonus_paid`
- `orcamento_e_de_teste`
- `orcamento_lembrar_aprovacao`
- `orcamento_preparar_envio`
- `orcamento_registrar_mudanca`
- `orcamento_situacao_do_gifts`
- `override_quote_approval_free_email`
- `pedido_cancelamento_avisar`
- `pedido_cancelamento_caminho`
- `pedido_cancelamento_chamar`
- `pedido_cancelamento_decidir`
- `pedido_cancelamento_desistir`
- `pedido_cancelamento_efetivar`
- `pedido_cancelamento_listar`
- `pedido_cancelamento_previa`
- `pedido_cancelamento_solicitar`
- `pedido_cancelamento_ve`
- `pedido_de_teste_avisar_gestao`
- `pedido_de_teste_retido`
- `pedido_direcao_definir`
- `pedido_direcao_listar`
- `pedido_e_de_teste`
- `pedido_envio_parcial_cancelar`
- `pedido_envio_parcial_conferir`
- `pedido_envio_parcial_decidir`
- `pedido_envio_parcial_fila`
- `pedido_envio_parcial_solicitar`
- `pedido_etapa_calcular`
- `pedido_formalizado_montar`
- `pedido_formalizado_publicar`
- `pedido_formalizado_tentar_pendentes`
- `pedido_item_definir_gravacao`
- `pedido_material_comprado`
- `pedido_minimo_avisar`
- `pedido_minimo_liberado`
- `pedido_pode_produzir`
- `pedido_prazo_registrar`
- `pedido_quem_grava`
- `pedido_retorno_avisar_gestao`
- `pedido_setores_gravar`
- `pedido_setores_ler`
- `pedido_setores_pode`
- `pedido_tratar_retorno`
- `pedidos_sem_envio`
- `pick_step_variant`
- `pode_aprovar_comercial`
- `pode_definir_quem_grava`
- `pode_gerir_cadencias`
- `pode_gerir_politica_comercial`
- `post_internal_edge_job`
- `prazo_politica_avaliar`
- `prazo_politica_simular`
- `prazo_pontualidade_painel`
- `process_audit_log`
- `process_lead_intent_event`
- `process_race_event_on_sale`
- `process_weekly_league_reset`
- `progressive_goal_apply`
- `progressive_goal_from_sale`
- `promo_tarefas_agenda_saude`
- `protect_pa_nudge_content`
- `purge_old_telemetry`
- `purge_telemetry_retention`
- `quem_grava_conferir`
- `quotes_trava_desconto_acima_da_alcada`
- `ranking_com_demonstracao`
- `reassign_inactive_client_portfolio`
- `recompute_engagement_score`
- `record_email_opt_out`
- `record_engagement_signal`
- `record_failed_login_attempt`
- `record_lead_score_history`
- `record_login_attempt`
- `record_outbound_message`
- `record_price_history`
- `record_sale_stage_transition`
- `record_successful_login_attempt`
- `refresh_cadence_advanced_stats`
- `refresh_competitive_ranking`
- `refresh_cron_job_last_run`
- `refresh_monthly_sales_summary`
- `refresh_ranking_after_sales_change`
- `refresh_session`
- `regenerate_backup_codes`
- `register_race_daily_checkin`
- `register_voice_recording_consent`
- `registra_desfecho_da_venda`
- `registrar_historico_excecao`
- `registrar_versao_cadencia`
- `release_edge_job_lock`
- `reset_pg_stat_statements_weekly`
- `resolve_weekly_matchups`
- `restore_deleted_record`
- `restore_record`
- `retry_pending_internal_edge_jobs`
- `revoke_voice_recording_consent`
- `route_unassigned_client_portfolio`
- `schedule_next_qbrs`
- `search_call_library`
- `search_products_semantic`
- `search_products_vector`
- `send_notification`
- `set_mfa_preferred_method`
- `set_sdr_id_on_insert`
- `settle_performance_bets`
- `setup_sms_mfa`
- `sinal_tratar_evento`
- `sincronizar_territorio`
- `snapshot_committee_coverage`
- `snapshot_engagement_score`
- `snapshot_race_daily`
- `soft_delete_record`
- `spin_prize_wheel`
- `sync_battle_score`
- `sync_challenge_progress`
- `sync_client_total_value`
- `sync_combo_on_activity`
- `sync_performance_bets`
- `sync_quote_from_webhook`
- `sync_quote_to_sale_status`
- `sync_territory_ownership`
- `sync_total_xp`
- `sync_weekly_xp`
- `sync_weekly_xp_from_history`
- `tarefas_abrir_papel_vago`
- `tarefas_api_atualizar`
- `tarefas_api_listar`
- `tarefas_aplicar_acesso`
- `tarefas_aplicar_carteira`
- `tarefas_aplicar_colaborador`
- `tarefas_aplicar_ferias`
- `tarefas_avaliar_condicao`
- `tarefas_avaliar_folha`
- `tarefas_condicao_data`
- `tarefas_conferir_checklist`
- `tarefas_conferir_coluna`
- `tarefas_conferir_fechamento`
- `tarefas_config`
- `tarefas_cronometro`
- `tarefas_disponivel`
- `tarefas_eh_dia_util`
- `tarefas_fechar_papeis_preenchidos`
- `tarefas_horas_uteis_entre`
- `tarefas_meu_colaborador_id`
- `tarefas_modelo_aviso_aprovar`
- `tarefas_modelo_aviso_ligar`
- `tarefas_modelo_aviso_salvar`
- `tarefas_ocupantes`
- `tarefas_pode`
- `tarefas_pode_aprovar_aviso`
- `tarefas_pode_configurar`
- `tarefas_pode_configurar_algum`
- `tarefas_pode_mudar_prazo`
- `tarefas_pode_na_tarefa`
- `tarefas_pode_no_anexo`
- `tarefas_pode_ver_quadro`
- `tarefas_prazo_da_regra`
- `tarefas_prazo_horas_uteis`
- `tarefas_processar_evento`
- `tarefas_publicar_ponte`
- `tarefas_registrar_evento`
- `tarefas_regra_remover`
- `tarefas_regra_salvar`
- `tarefas_regras_ligar`
- `tarefas_regras_semear`
- `tarefas_resolver_responsavel`
- `tarefas_robo_acao`
- `tarefas_robo_antes_de_gravar`
- `tarefas_robo_enfileirar`
- `tarefas_robo_executar`
- `tarefas_robo_guardar_versao`
- `tarefas_robo_ligar`
- `tarefas_robo_salvar`
- `tarefas_robos_disparar`
- `tarefas_robos_disparar_comentario`
- `tarefas_robos_reprocessar`
- `tarefas_robos_rodar`
- `tarefas_rodizio_escolher`
- `tarefas_trata_tipo`
- `tarefas_varrer_atrasos`
- `tg_alteracao_pedido_prazo`
- `tg_aprovador_previsto_chegou`
- `tg_auto_assign_lead_on_sale`
- `tg_commissions_de_teste`
- `tg_credit_enqueue_from_order`
- `tg_estorno_comissao_no_cancelamento`
- `tg_evento_destinos_ligado`
- `tg_excecao_pedido_minimo_avisa`
- `tg_excecao_pedido_minimo_confere`
- `tg_fila_vendedor_e_teste`
- `tg_inbox_erro_de_pedido`
- `tg_mudanca_resolvida_no_envio`
- `tg_mudanca_segura_o_vencimento`
- `tg_order_items_guarda_formalizado`
- `tg_order_items_linha_do_gifts`
- `tg_order_items_personalizacao_gifts`
- `tg_order_items_quem_grava`
- `tg_order_items_setores`
- `tg_order_items_sku_gifts`
- `tg_order_marca_primeira_venda`
- `tg_orders_copia_dados_setores`
- `tg_orders_copia_data_evento`
- `tg_orders_copia_vinculo_singu`
- `tg_orders_guarda_formalizado`
- `tg_orders_herda_marca_de_teste`
- `tg_orders_pedido_minimo`
- `tg_outbox_entregas_guarda`
- `tg_provisao_comissao_na_formalizacao`
- `tg_publica_pedido_formalizado`
- `tg_publica_status_do_pedido`
- `tg_quote_items_sku_gifts`
- `tg_quotes_herda_marca_de_teste`
- `tg_quotes_moeda_da_integracao`
- `tg_quotes_motivo_de_perda_da_lista`
- `tg_quotes_pedido_minimo`
- `tg_quotes_propaga_data_evento`
- `tg_quotes_validade_da_proposta`
- `tg_sales_herda_marca_de_teste`
- `tg_sales_marca_a_comissao`
- `tg_sales_motivo_de_perda_da_lista`
- `tg_sales_outbox_from_order`
- `tg_supply_enqueue_from_order_item`
- `tg_supply_outbox_personalizacao`
- `tg_supply_outbox_produto_sku`
- `tg_supply_outbox_vinculo_singu`
- `tg_webhook_outbox_from_approval`
- `tg_webhook_outbox_from_client`
- `tg_webhook_outbox_from_quote_approval`
- `tg_webhook_outbox_from_sale`
- `tg_webhook_outbox_from_task`
- `tg_winloss_enqueue_from_sale`
- `toggle_workflow_active`
- `track_deal_health_change`
- `transition_commission_status`
- `transition_sale_status`
- `trg_activities_auto_pause_sequences`
- `trg_badges_atividade`
- `trg_badges_duelo`
- `trg_badges_liga`
- `trg_badges_missao`
- `trg_badges_reacao`
- `trg_badges_roleta`
- `trg_badges_venda`
- `trg_deal_stage_history`
- `trg_invalidate_forecast_narrative_cache`
- `trg_recompute_engagement`
- `trg_recording_generate_coaching`
- `trg_refresh_ranking_on_sale`
- `trigger_auto_coaching_on_recording`
- `trigger_campaign_health_alert`
- `trigger_detect_client_churn_alerts`
- `trigger_generate_urgent_client_tasks`
- `trigger_internal_edge_job`
- `trigger_recalculate_deal_health`
- `trigger_refresh_monthly_summary`
- `trigger_update_performance_bets`
- `trigger_update_territories`
- `try_edge_job_lock`
- `unlock_race_item`
- `update_call_recording_diarization`
- `update_call_recording_summary`
- `update_call_recording_transcript`
- `update_client_portfolio_status`
- `update_lead_score`
- `update_own_profile`
- `update_own_sale`
- `update_performance_bet_progress`
- `update_territory_conquests`
- `update_user_mfa_settings`
- `upsert_client_from_quote`
- `upsert_semantic_entry`
- `user_owns_engagement_contact`
- `user_owns_sequence_step`
- `validate_api_token`
- `validate_race_event`
- `validate_session`
- `varredura_de_pii_recusa_provar`
- `ve_demonstracao`
- `venda_e_de_teste`
- `vendedor_e_de_teste`
- `verify_and_enable_sms`
- `verify_and_enable_totp`
- `verify_mfa_code`
- `verify_reauth_request`
- `win_rate_breakdown`

## Edge functions públicas (sem JWT — qualquer um chama)

- `campaign-health-alert`
- `csp-report`
- `detect-client-churn-alerts`
- `error-log-alerter`
- `generate-coaching-actions`
- `generate-urgent-client-tasks`
- `notify-v4-quote-status`
- `dispatch-webhook-retry`
- `check-v4-callback-alerts`
- `cron-failure-alerter`
- `process-call-recording-ingest`
- `edge-retry-threshold-alert`
- `deal-risk-digest`
- `email-bulk-retry`
- `supply-dispatch`
- `credit-dispatch`
- `receive-credit-decision`
- `log-web-vitals`
- `receive-quote-sync`
- `receive-design-sync`
- `receive-quote-webhook`
- `receive-catalog-sync`
- `report-embed-public`
- `email-unsubscribe`
- `inbound-email-webhook`
- `whatsapp-inbound-webhook`
- `receive-pode-fechar`
- `multichannel-status-webhook`
- `twilio-call-status`
- `twilio-call-twiml`
- `ip-gate`
- `health`
- `ranking-api`
- `webhook-outbox-drain`
- `access-denied-alerts`
- `broadcast-sale-notification`
- `email-engagement-scorer`
- `engagement-score-recompute`
- `expansion-detector`
- `helpdesk-sync`
- `send-alert-notifications`
- `wal-health-alert`
- `winloss-webhook-dispatcher`
- `winloss-webhook-drain`
- `winloss-webhook-health-monitor`
- `dispatch-webhook`
- `account-engagement-aggregator`
- `aggregate-coaching-scorecard`
- `ai-email-composer`
- `analyze-call`
- `analyze-conversation`
- `analyze-conversation-metrics`
- `analyze-objection-handling`
- `analyze-question-quality`
- `analyze-sentiment-timeline`
- `analyze-skill-gaps`
- `analyze-stage-conversion`
- `analyze-win-loss`
- `auto-enroll-cadence`
- `automation-suggestions`
- `behavioral-analysis`
- `calculate-deal-health`
- `coaching-intelligence`
- `coaching-session-prep`
- `collect-race-powerup`
- `create-stagnant-tasks`
- `csat-ces-trigger`
- `deal-probability`
- `demand-forecast`
- `detect-at-risk-deals`
- `detect-coaching-opportunities`
- `detect-competitor-mentions`
- `detect-critical-moments`
- `detect-stuck-deals`
- `detect-winloss-at-risk`
- `dialer-queue-builder`
- `diarize-call-recording`
- `email-bulk-send`
- `email-composer-bulk`
- `enrich-lead`
- `execute-workflow`
- `export-winloss-pdf`
- `external-db-bridge`
- `extract-coaching-actions`
- `extract-committee-from-call`
- `forecast-narrative`
- `generate-executive-briefing`
- `mfa-sms-code`
- `mine-win-loss-patterns`
- `next-best-action`
- `notify-quote-conversion`
- `notify-ranking-position`
- `onboarding-launcher`
- `pipeline-pulse-aggregator`
- `predict-deal-velocity`
- `predictive-intelligence`
- `predictive-scoring-explain`
- `process-cadence-tasks`
- `process-race-event`
- `race-commentary`
- `revenue-forecast-ai`
- `semantic-search-universal`
- `sequence-runner`
- `start-race-season`
- `visual-search`
- `eventos-inbox`
- `eventos-despachante`

## Rotas protegidas no front

| Rota | Guard | Roles | Arquivo |
|---|---|---|---|
| /acompanhamento-pedidos | ProtectedRoute |  | `src/routes/AppRoutes.tsx` |
| /acompanhamento-pedidos/:id | ProtectedRoute |  | `src/routes/AppRoutes.tsx` |
| /alteracoes-de-pedido | ProtectedRoute |  | `src/routes/AppRoutes.tsx` |
| /app | ProtectedRoute |  | `scripts/ai-context/gerar.unit.mjs` |
| /devolucoes | ProtectedRoute |  | `src/routes/AppRoutes.tsx` |
| /meus-pedidos/:id | ProtectedRoute |  | `src/routes/AppRoutes.tsx` |
| /race-arena/tv | ProtectedRoute |  | `src/routes/AppRoutes.tsx` |
| /relatorios/vendas | ProtectedRoute |  | `src/routes/AppRoutes.tsx` |

Guards usados: Protected, ProtectedRoute

Middleware matcher (Next.js): nenhum

## Grants / Revokes (agrupados por role e privilégio)

| Ação | Para/De | Privilégios | Objetos |
|---|---|---|---|
| grant | anon | execute | `fn_test_cleanup_dedupe_privileges`, `get_current_salesperson_id`, `get_user_role`, `is_admin_or_manager`, `is_admin_or_manager`, `indicadores_360_champions`, `conta_conferir`, `get_current_salesperson_id`, `get_login_lockout_status`, `get_user_role`, `has_role`, `indicadores_360_champions`, `is_admin_or_manager`, `is_admin_or_manager`, `record_failed_login_attempt` |
| grant | anon | insert | `error_logs`, `error_logs` |
| grant | anon | select | `salespeople_public`, `salespeople_public` |
| grant | anon | select, update, usage | `migration_log_id_seq`, `plan_rollback_ddl_id_seq` |
| grant | anon, authenticated | all | `resultado` |
| grant | anon, authenticated | execute | `get_embedded_report_by_token`, `get_current_salesperson_id`, `is_admin_or_manager`, `is_admin_or_manager`, `get_current_salesperson_id`, `indicadores_360_champions`, `pg_temp` |
| grant | anon, authenticated | select | `race_spectator_view`, `mv_competitive_ranking`, `race_spectator_view` |
| grant | anon, authenticated, service_role | all | `r`, `r` |
| grant | anon, authenticated, service_role | execute | `get_login_lockout_status`, `record_failed_login_attempt`, `get_login_lockout_status`, `get_login_lockout_status`, `get_login_lockout_status`, `conta_conferir`, `pg_temp.tenta`, `pg_temp.tenta` |
| grant | authenticated | all | `ids`, `resposta` |
| grant | authenticated | execute | `compute_cohort_retention`, `get_semantic_coverage`, `mark_entity_for_reindex`, `auto_promote_sequence_winners`, `get_bulk_job_summary`, `get_client_purchase_heatmap`, `get_purchase_intelligence_summary`, `finalize_race_season`, `snapshot_race_daily`, `register_race_daily_checkin`, `log_audit_event`, `get_current_salesperson_id`, `has_role`, `is_admin_or_manager`, `public` … +516 |
| grant | authenticated | insert | `email_opt_outs` |
| grant | authenticated | insert, update, delete, maintain | `channel_credentials` |
| grant | authenticated | select | `salespeople_public`, `salespeople_public`, `salespeople_public`, `salespeople_public`, `salespeople_public`, `salespeople_public`, `client_purchase_seasonality`, `coaching_impact_metrics`, `revenue_forecast_view`, `conversation_insights_summary`, `race_rivalries_view`, `mv_competitive_ranking`, `competitive_ranking`, `web_vitals_samples`, `web_vitals_p75_last7d` … +94 |
| grant | authenticated | select, delete | `email_opt_outs` |
| grant | authenticated | select, delete, maintain | `quotes_inbound`, `salesperson_badges` |
| grant | authenticated | select, insert | `call_recording_ingest_jobs`, `quote_client_approval_evidence`, `comercial_politica_avaliacao`, `tarefa_checklist`, `tarefa_comentarios`, `tarefa_anexos`, `quote_client_approval_evidence`, `storage.objects` |
| grant | authenticated | select, insert, delete, maintain | `follow_up_audit_logs` |
| grant | authenticated | select, insert, update | `password_reset_requests`, `password_reset_requests`, `v4_callback_alerts`, `personal_assistant_nudges`, `comercial_excecao` |
| grant | authenticated | select, insert, update, delete | `external_seller_map`, `v4_callback_dead_letters`, `v4_callback_alert_settings`, `personal_assistant_briefings`, `commission_bonuses`, `commission_bonus_awards`, `client_churn_alerts_state`, `prize_wheel_prizes`, `internal_edge_job_allowlist`, `error_log_alerts`, `csp_violation_reports`, `calendario_feriado`, `internal_edge_job_allowlist`, `public` |
| grant | authenticated | select, insert, update, delete, maintain | `ab_tests`, `access_denied_logs`, `account_activities`, `account_contacts`, `account_plans`, `accounts`, `achievements`, `active_power_ups`, `active_sessions`, `activities`, `activities_active`, `activity_audit_logs`, `activity_goals`, `agenda_events`, `ai_agent_actions` … +416 |
| grant | authenticated | select, insert, update, maintain | `cadence_steps`, `cadence_tasks`, `cadences`, `prospect_cadences` |
| grant | authenticated | select, maintain | `available_spins`, `csp_violation_reports`, `login_attempts`, `maintenance_log` |
| grant | authenticated | select, update | `slow_query_alerts` |
| grant | authenticated | select, update, delete, maintain | `approval_requests`, `comercial_politica_avaliacao` |
| grant | authenticated | select, update, usage | `migration_log_id_seq`, `orders_conversion_seq`, `plan_rollback_ddl_id_seq` |
| grant | authenticated, anon | execute | `get_current_salesperson_id` |
| grant | authenticated, anon, service_role | execute | `fn_cron_expected_interval`, `fn_cron_stalled_threshold`, `fn_test_simulate_stalled_check`, `fn_test_cleanup_cron_alerts`, `fn_test_backdate_cron_alert`, `fn_test_mark_cron_failure` |
| grant | authenticated, service_role | execute | `compute_optimal_send_time`, `record_engagement_signal`, `get_global_send_time_stats`, `get_client_top_products`, `get_industry_top_products`, `get_industry_benchmark_stats`, `get_client_seasonality`, `get_industry_seasonality`, `get_dashboard_kpis`, `fn_test_cleanup_dedupe_privileges`, `fn_list_cron_jobs`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale` … +187 |
| grant | authenticated, service_role | select | `v_quote_conversion_history`, `v_quote_conversion_metrics_daily`, `activities_active`, `clients_active`, `tasks_active`, `v_active_activities`, `v_active_clients`, `v_active_products`, `v_active_suppliers`, `v_active_teams`, `mv_competitive_ranking`, `comercial_alcada_desconto`, `comercial_alcada_desconto_historico`, `comercial_parametro_orcamento`, `pedido_envio_parcial` |
| grant | authenticated, service_role | usage, select | `orders_conversion_seq` |
| grant | postgres | execute | `retry_pending_internal_edge_jobs`, `retry_pending_internal_edge_jobs` |
| grant | postgres, service_role | execute | `log_audit_event`, `retry_pending_internal_edge_jobs` |
| grant | service_role | all | `web_vitals_samples`, `password_reset_requests`, `mv_competitive_ranking`, `competitive_ranking`, `password_reset_requests`, `external_seller_map`, `v4_callback_dead_letters`, `v4_callback_metrics`, `v4_callback_alert_settings`, `v4_callback_alerts`, `webhook_inbound_dedupe`, `quote_sync_inbound_log`, `quotes_inbound`, `webhook_inbound_log`, `maintenance_log` … +43 |
| grant | service_role | execute | `increment_race_car_wins`, `increment_race_car_overtakes`, `public`, `public`, `upsert_client_from_quote`, `upsert_client_from_quote`, `convert_quote_to_order`, `enqueue_v4_callback`, `auto_add_client_to_portfolio`, `increment_v4_callback_metric`, `fn_cleanup_webhook_dedupe`, `fn_cleanup_webhook_dedupe`, `fn_auto_map_inbound_seller`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale` … +884 |
| grant | service_role | select | `v_quote_to_sale_invariants`, `v_security_definer_exposure`, `v_platform_wal_health`, `v_platform_slo`, `v_web_vitals_p75`, `sales_with_markup`, `v_deleted_clients`, `sales_with_markup`, `v_quote_to_sale_invariants`, `evento_fila_saude`, `evento_fila_saude`, `evento_fila_motivos`, `evento_rota_saude`, `evento_rota_entrada`, `evento_fila_saude` … +11 |
| grant | service_role | select, insert | `pedido_fato` |
| grant | service_role | select, insert, delete | `report_embed_rate` |
| grant | service_role | select, insert, update | `cron_job_last_run`, `cron_job_last_run_cursor`, `contratos_produzidos`, `contratos_produzidos`, `contratos_produzidos` |
| grant | service_role | select, insert, update, delete | `internal_edge_job_allowlist`, `error_log_alerts`, `csp_violation_reports`, `quote_client_approval_evidence` |
| grant | service_role | select, insert, update, delete, truncate, references, trigger, maintain | `_internal_secrets`, `ab_tests`, `access_denied_logs`, `account_activities`, `account_contacts`, `account_plans`, `accounts`, `achievements`, `active_power_ups`, `active_sessions`, `activities`, `activities_active`, `activity_audit_logs`, `activity_goals`, `agenda_events` … +479 |
| grant | service_role | select, update, usage | `comercial_parametro_orcamento_id_seq`, `evento_publicacao_falha_id_seq`, `migration_log_id_seq`, `orders_conversion_seq`, `pedido_fato_id_seq`, `plan_rollback_ddl_id_seq` |
| grant | service_role | usage | `evento_publicacao_falha_id_seq`, `evento_publicacao_falha_id_seq`, `evento_publicacao_falha_id_seq`, `acesso_auditoria_id_seq`, `evento_publicacao_falha_id_seq` |
| grant | service_role, authenticated | execute | `is_webhook_host_allowed` |
| revoke | PUBLIC | all | `get_semantic_coverage`, `mark_entity_for_reindex`, `auto_promote_sequence_winners`, `increment_race_car_wins`, `increment_race_car_overtakes`, `increment_v4_callback_metric`, `fn_cleanup_webhook_dedupe`, `webhook_inbound_dedupe`, `v_platform_slo`, `dequeue_call_recording_ingest_jobs`, `complete_call_recording_ingest_job`, `record_login_attempt`, `fn_cleanup_webhook_dedupe`, `award_bonus_if_eligible`, `notify_salesperson_on_bonus_paid` … +47 |
| revoke | PUBLIC | execute | `public`, `disable_totp`, `initialize_totp`, `disable_sms`, `has_pending_reset_request`, `get_mfa_status`, `public`, `public`, `fn_cleanup_webhook_dedupe`, `fn_auto_map_inbound_seller`, `detect_stalled_cron_jobs`, `verify_reauth_request`, `get_mfa_status`, `get_monthly_sales_benchmark`, `bulk_transition_sale_status` … +32 |
| revoke | PUBLIC, anon | all | `get_dashboard_kpis`, `fn_test_cleanup_dedupe_privileges`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale`, `orders_conversion_seq`, `fn_convert_quote_to_sale`, `fn_admin_platform_slo`, `fn_record_conversion_attempt`, `v_quote_conversion_history`, `v_quote_conversion_metrics_daily`, `fn_admin_conversion_trail`, `fn_admin_cleanup_stale_logs`, `fn_admin_web_vitals_p75`, `fn_admin_reset_circuit`, `admin_get_cron_job_stats` … +170 |
| revoke | PUBLIC, anon | execute | `fn_list_cron_jobs`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale`, `fn_convert_quote_to_sale`, `fn_get_orders_conversion_seq_last`, `fn_backfill_orders_conversion_seq`, `fn_admin_security_definer_exposure`, `fn_admin_wal_health`, `compute_salesperson_retention_cohort`, `compute_salesperson_retention_cohort` |
| revoke | PUBLIC, anon, authenticated | all | `private.add_salesperson_xp`, `private.refresh_competitive_ranking`, `private.refresh_monthly_sales_summary`, `private.snapshot_race_daily`, `private.award_achievement_if_not_exists`, `private.check_is_first_activation`, `private.update_performance_bet_progress`, `private.update_territory_conquests`, `upsert_client_from_quote`, `convert_quote_to_order`, `enqueue_v4_callback`, `auto_add_client_to_portfolio`, `v_quote_to_sale_invariants`, `v_security_definer_exposure`, `v_platform_wal_health` … +340 |
| revoke | PUBLIC, anon, authenticated | execute | `check_battle_achievements`, `compute_scheduled_report_next_run`, `fn_calculate_icp_score`, `increment_asset_view_count`, `maintain_sales_streaks`, `manage_stock_on_sale`, `generate_mfa_backup_codes`, `get_current_user_email`, `record_engagement_signal`, `is_authenticated`, `backfill_orders_conversion_seq`, `fn_slo_burn_rate`, `fn_check_slo_burn_rate`, `increment_race_car_wins`, `increment_race_car_overtakes` … +6 |
| revoke | PUBLIC, anon, authenticated | insert | `approval_requests` |
| revoke | PUBLIC, anon, authenticated | insert, update, delete | `maintenance_log` |
| revoke | PUBLIC, anon, authenticated, service_role | all | `private.pedido_teste_saida`, `private.tg_pedido_teste_saida_so_fecha`, `private.pedido_teste_abrir_saida`, `private.pedido_teste_fechar_saida`, `private.destino_ligado`, `private.avisos_antigos_como_historico`, `private.giros_creditados`, `private.creditar_giro`, `private.premiar_venda_criada_como_ganha`, `private.premiar_vencedor_da_batalha` |
| revoke | PUBLIC, authenticated | all | `indicadores_360_champions` |
| revoke | anon | all | `salespeople_public`, `salespeople_public`, `salespeople_public`, `fn_cleanup_webhook_dedupe`, `webhook_inbound_dedupe`, `fn_cleanup_webhook_dedupe`, `edge_call_failures`, `webhook_allowed_domains`, `stage_conversion_metrics`, `v_platform_slo`, `increment_embed_view`, `sales`, `clients`, `client_portfolio`, `commissions` … +427 |
| revoke | anon | execute | `public`, `public`, `get_current_salesperson_id`, `handle_sale_commissions`, `set_sdr_id_on_insert`, `fn_cleanup_webhook_dedupe`, `fn_auto_map_inbound_seller`, `log_audit_event`, `verify_reauth_request`, `get_mfa_status`, `get_monthly_sales_benchmark`, `fn_auto_map_inbound_seller`, `update_own_sale` |
| revoke | anon | select | `monthly_sales_summary`, `territories` |
| revoke | anon, authenticated | all | `mv_competitive_ranking`, `mv_competitive_ranking`, `mv_competitive_ranking`, `geocode_cache`, `webhook_dispatch_rate`, `supply_outbox`, `credit_outbox`, `winloss_webhook_outbox`, `webhook_outbox`, `private.auto_enroll_in_cadence`, `internal_edge_job_allowlist`, `sales_outbox`, `_internal_secrets`, `daily_challenge_rotations`, `evento_publicacao_falha_id_seq` … +9 |
| revoke | anon, authenticated | execute | `detect_stalled_cron_jobs` |
| revoke | anon, authenticated | insert, update | `quotes_inbound`, `salesperson_badges` |
| revoke | anon, authenticated | insert, update, delete | `available_spins` |
| revoke | anon, authenticated | truncate | `public` |
| revoke | authenticated | all | `fn_cleanup_webhook_dedupe`, `webhook_inbound_dedupe`, `fn_cleanup_webhook_dedupe`, `increment_embed_view`, `_internal_secrets`, `daily_challenge_rotations`, `post_internal_edge_job` |
| revoke | authenticated | execute | `log_audit_event`, `fn_cleanup_webhook_dedupe`, `fn_auto_map_inbound_seller`, `fn_auto_map_inbound_seller` |
| revoke | authenticated | insert | `comercial_politica_avaliacao` |
| revoke | authenticated | insert, update, delete | `csp_violation_reports` |
| revoke | authenticated | insert, update, delete, truncate, references, trigger | `maintenance_log`, `login_attempts` |
| revoke | authenticated | trigger, references | `webhook_allowed_domains` |
| revoke | authenticated | update | `follow_up_audit_logs`, `acesso_usuario` |
| revoke | authenticated, anon | delete | `cadences`, `cadence_steps`, `prospect_cadences`, `cadence_tasks` |
| revoke | public | all | `fn_admin_list_dead_letter_ingest_jobs`, `fn_admin_replay_dead_letter_ingest_job`, `fn_admin_cron_alert_breakdown`, `fn_gc_call_recording_ingest_jobs`, `increment_embed_view`, `tarefas_pode_configurar`, `tarefas_regra_salvar`, `tarefas_regra_remover`, `tarefas_robo_salvar`, `tarefas_robo_ligar`, `tarefas_pode_configurar_algum`, `tarefas_pode_aprovar_aviso`, `tarefas_modelo_aviso_salvar`, `tarefas_modelo_aviso_aprovar`, `tarefas_modelo_aviso_ligar` |
| revoke | public | execute | `log_audit_event`, `get_current_salesperson_id`, `has_role`, `is_admin_or_manager`, `log_audit_event` |
| revoke | public, anon | all | `duplicar_cadencia`, `cadencias_ativas_para_gifts`, `pode_gerir_cadencias`, `duplicar_cadencia`, `arquivar_cadencia`, `devolver_cadencia_ao_uso`, `enroll_quote_in_cadence`, `cadencia_parar_por_motivo`, `cadencia_motivo_de_parada`, `pode_gerir_politica_comercial`, `comercial_politica_publicar`, `comercial_politica_nova_versao`, `arquivar_passo_cadencia`, `enroll_quote_in_cadence`, `pedido_pode_produzir` … +23 |
| revoke | public, anon, authenticated | all | `eventos_publicar`, `eventos_reservar_lote`, `eventos_finalizar`, `eventos_receber`, `eventos_reenfileirar`, `eventos_reprocessar_entrada`, `eventos_reenviar_janela`, `evento_fila_saude`, `evento_inbox_ligacao_hello`, `eventos_publicar`, `eventos_reservar_lote`, `eventos_finalizar`, `eventos_receber`, `evento_inbox_processar`, `evento_inbox_ao_receber` … +112 |

## Riscos de acesso detectados

| Tabela | Problema | Arquivos |
|---|---|---|
| `app_config` | RLS ligado sem nenhuma política → só service_role acessa |  |
| `client_portfolio` | front faz UPDATE mas nenhuma política RLS permite UPDATE → vai falhar/retornar vazio para usuários | `src/hooks/crm/useClientPortfolio.ts` |
| `status_transitions` | RLS ligado sem nenhuma política → só service_role acessa | `src/hooks/pipeline/moverEmMassaComContingencia.ts` |

## Multi-tenancy

- Chave de tenant: **`account_id`** presente em 12 tabela(s): `sales`, `account_contacts`, `account_activities`, `support_tickets`, `renewals`, `product_usage_events`, `product_usage_summary`, `onboarding_journeys`, `expansion_opportunities`, `csat_ces_surveys`, `qbr_schedule`, `account_plans`
- Cobertura: 2% das tabelas. Abaixo de 60% — isolamento provavelmente por usuário (auth.uid()) ou misto; não flagado por tabela.

## Soft delete (registros 'apagados' continuam na tabela — filtre!)

| Tabela | Coluna |
|---|---|
| `sales` | `deleted_at` |
| `salespeople` | `is_active` |
| `notification_preferences` | `is_active` |
| `tasks` | `deleted_at` |
| `activities` | `deleted_at` |
| `cadences` | `is_active` |
| `clients` | `deleted_at` |
| `products` | `deleted_at` |
| `teams` | `is_active` |
| `teams` | `deleted_at` |
| `client_portfolio` | `is_active` |
| `client_portfolio` | `deleted_at` |
| `weekly_challenges` | `is_active` |
| `daily_challenges` | `is_active` |
| `suppliers` | `is_active` |
| `suppliers` | `deleted_at` |
| `deals` | `deleted_at` |
| `rate_limit_settings` | `is_active` |
| `webhooks` | `is_active` |
| `notifications` | `archived_at` |
| `experiments` | `is_active` |
| `quotes` | `deleted_at` |
| `workflow_rules` | `is_active` |
| `active_power_ups` | `is_active` |
| `api_tokens` | `is_active` |
| `team_custom_fields` | `is_active` |
| `message_templates` | `is_active` |
| `pipelines` | `is_active` |
| `commission_rules` | `is_active` |
| `approval_workflows` | `is_active` |
| `sla_policies` | `is_active` |
| `lead_routing_rules` | `is_active` |
| `workflows` | `is_active` |
| `cadence_enrollment_rules` | `is_active` |
| `automation_workflows` | `is_active` |
| `sales_enablement_assets` | `is_active` |
| `expansion_playbooks` | `is_active` |
| `qbr_schedule` | `is_active` |
| `report_schedules` | `is_active` |
| `embedded_report_tokens` | `is_active` |
| `dialer_queues` | `is_active` |
| `competitors_registry` | `is_active` |
| `task_catalog` | `active` |
| `winloss_webhook_subscriptions` | `active` |
| `follow_up_templates` | `is_active` |
| `cadence_funnel_rules` | `is_active` |
| `sdr_alert_configs` | `is_active` |
| `lead_source_configs` | `is_active` |
| `price_protection_rules` | `is_active` |
| `coaching_scorecard_config` | `is_active` |
| `call_intelligence_triggers` | `is_active` |
| `pricing_rules` | `active` |
| `v4_callback_alert_settings` | `is_active` |
| `commission_bonuses` | `is_active` |
| `geo_blocked_regions` | `is_active` |
| `prize_wheel_prizes` | `is_active` |
| `comercial_periodo_pico` | `ativo` |
| `evento_destinos` | `ativo` |
| `indicadores_360_chaves` | `ativo` |
| `alteracao_pedido_aprovador` | `ativo` |
| `private.colaborador_dp` | `ativo` |
| `acesso_usuario` | `ativo` |
| `acesso_papeis` | `ativo` |
| `tarefa_quadros` | `ativo` |
| `tarefa_colunas` | `ativo` |
| `tarefa_motivos_cancelamento` | `ativo` |
| `tarefa_modelos_aviso` | `ativo` |
| `tarefa_robos` | `ativo` |

## Auditoria (colunas de rastreio)

| Tabela | Colunas |
|---|---|
| `saved_filters` | `created_at`, `updated_at` |
| `audit_log` | `created_at` |
| `sales` | `created_at`, `deleted_by`, `updated_at` |
| `daily_metrics` | `created_at` |
| `category_metrics` | `created_at` |
| `salespeople` | `created_at`, `updated_at` |
| `sales_goals` | `created_at` |
| `deal_outcomes` | `created_at` |
| `objections_library` | `created_at`, `created_by`, `updated_at` |
| `notification_preferences` | `created_at`, `updated_at` |
| `tasks` | `created_at`, `deleted_by`, `updated_at` |
| `playbooks` | `created_at`, `updated_at` |
| `playbook_items` | `created_at` |
| `lead_scores` | `created_at`, `updated_at` |
| `activities` | `created_at`, `deleted_by` |
| `cadences` | `created_at`, `updated_at` |
| `cadence_steps` | `created_at` |
| `prospect_cadences` | `created_at`, `updated_at` |
| `cadence_tasks` | `created_at`, `updated_at` |
| `activity_goals` | `created_at`, `updated_at` |
| `achievements` | `created_at` |
| `salesperson_xp` | `created_at`, `updated_at` |
| `xp_history` | `created_at` |
| `clients` | `created_at`, `deleted_by`, `updated_at` |
| `products` | `created_at`, `deleted_by`, `updated_at` |
| `user_roles` | `created_at`, `updated_at` |
| `access_denied_logs` | `created_at` |
| `security_alert_settings` | `created_at`, `updated_at` |
| `security_alert_history` | `created_at` |
| `circuit_breaker_events` | `created_at` |
| `teams` | `created_at`, `deleted_by`, `updated_at` |
| `team_closers` | `created_at` |
| `icp_data` | `created_at`, `updated_at` |
| `client_portfolio` | `created_at`, `deleted_by`, `updated_at` |
| `lead_routing_log` | `created_at` |
| `portfolio_settings` | `updated_at` |
| `sdr_alert_history` | `created_at` |
| `email_logs` | `created_at` |
| `chat_conversations` | `created_at`, `updated_at` |
| `chat_messages` | `created_at` |
| `deal_chat_history` | `created_at` |
| `weekly_challenges` | `created_at`, `updated_at` |
| `challenge_progress` | `created_at`, `updated_at` |
| `daily_challenges` | `created_at`, `updated_at` |
| `daily_challenge_progress` | `created_at`, `updated_at` |
| `daily_streak_achievements` | `created_at` |
| `push_subscriptions` | `created_at`, `updated_at` |
| `demand_forecasts` | `created_at`, `updated_at` |
| `inventory_levels` | `created_at`, `updated_at` |
| `stock_movements` | `created_at` |
| `suppliers` | `created_at`, `deleted_by`, `updated_at` |
| `supplier_products` | `created_at`, `updated_at` |
| `supplier_orders` | `created_at`, `created_by`, `updated_at` |
| `supplier_order_items` | `created_at` |
| `supplier_risk_assessments` | `created_at` |
| `digital_signatures` | `created_at`, `created_by`, `updated_at` |
| `document_signers` | `created_at` |
| `price_history` | `created_at` |
| `price_alerts` | `created_at` |
| `login_attempts` | `created_at` |
| `rate_limit_logs` | `created_at` |
| `blocked_ips` | `created_at`, `updated_at` |
| `ip_whitelist` | `created_at`, `updated_at` |
| `rate_limit_settings` | `created_at`, `updated_at` |
| `active_sessions` | `created_at` |
| `user_mfa_settings` | `created_at`, `updated_at` |
| `mfa_verification_attempts` | `created_at` |
| `sms_verification_codes` | `created_at` |
| `reauthentication_requests` | `created_at` |
| `known_devices` | `created_at` |
| `login_alerts` | `created_at` |
| `webauthn_credentials` | `created_at` |
| `webauthn_challenges` | `created_at` |
| `permissions` | `created_at` |
| `role_permissions` | `created_at` |
| `password_reset_requests` | `created_at`, `updated_at` |
| `salesperson_preferences` | `created_at`, `updated_at` |
| `user_2fa` | `created_at`, `updated_at` |
| `webhooks` | `created_at`, `created_by`, `updated_at` |
| `webhook_logs` | `created_at` |
| `webhook_events` | `created_at` |
| `call_tracking` | `created_at` |
| `notifications` | `created_at` |
| `experiments` | `created_at` |
| `password_history` | `created_at` |
| `session_activity` | `created_at` |
| `data_access_log` | `created_at` |
| `user_2fa_log` | `created_at` |
| `user_2fa_backup_codes` | `created_at` |
| `security_events` | `created_at` |
| `ab_tests` | `created_at`, `updated_at` |
| `feature_flags` | `created_at`, `updated_at` |
| `quotes` | `created_at`, `created_by`, `deleted_by`, `updated_at` |
| `quote_sync_logs` | `created_at` |
| `workflow_rules` | `created_at`, `updated_at` |
| `email_tracking_events` | `created_at` |
| `dashboard_layouts` | `created_at`, `updated_at` |
| `victory_feed` | `created_at` |
| `feed_reactions` | `created_at` |
| `feed_comments` | `created_at` |
| `sales_battles` | `created_at`, `created_by` |
| `competitive_seasons` | `created_at` |
| `rank_change_notifications` | `created_at` |
| `salesperson_leagues` | `created_at`, `updated_at` |
| `sales_streaks` | `updated_at` |
| `weekly_matchups` | `created_at` |
| `available_spins` | `updated_at` |
| `collectible_badges` | `created_at` |
| `progressive_goals` | `created_at`, `updated_at` |
| `competitive_chat_messages` | `created_at` |
| `kudos` | `created_at` |
| `tournaments` | `created_at`, `created_by` |
| `tournament_participants` | `created_at` |
| `tournament_matches` | `created_at` |
| `performance_bets` | `created_at`, `updated_at` |
| `sales_territories` | `created_at`, `updated_at` |
| `territory_history` | `created_at` |
| `query_telemetry` | `created_at` |
| `api_tokens` | `created_at`, `created_by` |
| `score_change_logs` | `created_at` |
| `team_custom_fields` | `created_at`, `updated_at` |
| `salesperson_custom_field_values` | `updated_at` |
| `mood_entries` | `created_at` |
| `combo_tracking` | `created_at`, `updated_at` |
| `leagues` | `created_at` |
| `league_members` | `updated_at` |
| `page_analytics` | `created_at` |
| `message_templates` | `created_at`, `updated_at` |
| `channel_interactions` | `created_at` |
| `error_logs` | `created_at` |
| `pipelines` | `created_at`, `updated_at` |
| `pipeline_stages` | `created_at` |
| `nps_surveys` | `created_at` |
| `commission_rules` | `created_at`, `created_by`, `updated_at` |
| `commissions` | `created_at`, `updated_at` |
| `agenda_events` | `created_at`, `updated_at` |
| `approval_workflows` | `created_at`, `created_by`, `updated_at` |
| `approval_requests` | `created_at`, `updated_at` |
| `webhook_deliveries` | `created_at` |
| `audit_logs` | `created_at` |
| `sla_policies` | `created_at`, `created_by`, `updated_at` |
| `sla_violations` | `created_at`, `updated_at` |
| `lead_routing_rules` | `created_at`, `created_by`, `updated_at` |
| `workflows` | `created_at`, `created_by`, `updated_at` |
| `cadence_enrollment_rules` | `created_at`, `created_by`, `updated_at` |
| `cadence_ab_tests` | `created_at`, `created_by`, `updated_at` |
| `call_recordings` | `created_at`, `updated_at` |
| `call_transcripts` | `created_at` |
| `call_insights` | `created_at` |
| `deal_health_scores` | `created_at`, `updated_at` |
| `accounts` | `created_at`, `updated_at` |
| `account_contacts` | `created_at`, `updated_at` |
| `account_activities` | `created_at` |
| `automation_workflows` | `created_at`, `created_by`, `updated_at` |
| `sales_enablement_assets` | `created_at`, `created_by`, `updated_at` |
| `asset_usage_logs` | `created_at` |
| `buying_committee_members` | `created_at`, `created_by`, `updated_at` |
| `support_tickets` | `created_at`, `updated_at` |
| `renewals` | `created_at`, `updated_at` |
| `onboarding_journeys` | `created_at`, `updated_at` |
| `onboarding_steps` | `created_at` |
| `expansion_playbooks` | `created_at`, `updated_at` |
| `expansion_opportunities` | `created_at`, `updated_at` |
| `qbr_schedule` | `created_at`, `updated_at` |
| `custom_reports` | `created_at`, `updated_at` |
| `report_schedules` | `created_at`, `created_by`, `updated_at` |
| `embedded_report_tokens` | `created_at`, `created_by` |
| `cohort_analyses` | `created_at`, `updated_at` |
| `scheduled_reports` | `created_at`, `created_by`, `updated_at` |
| `report_embed_tokens` | `created_at`, `created_by` |
| `sequences` | `created_at`, `updated_at` |
| `sequence_steps` | `created_at` |
| `sequence_enrollments` | `created_at`, `updated_at` |
| `sequence_step_executions` | `created_at` |
| `sequence_step_variants` | `created_at` |
| `contact_send_time_profile` | `updated_at` |
| `contact_engagement_score` | `updated_at` |
| `engagement_score_history` | `created_at` |
| `inbound_reply_events` | `created_at` |
| `channel_credentials` | `created_at`, `updated_at` |
| `outbound_messages` | `created_at`, `updated_at` |
| `semantic_index` | `updated_at` |
| `ai_agent_runs` | `created_at`, `updated_at` |
| `lead_score_explanations` | `created_at`, `updated_at` |
| `email_bulk_jobs` | `created_at`, `updated_at` |
| `email_bulk_drafts` | `created_at`, `updated_at` |
| `send_time_profiles` | `created_at` |
| `scheduled_sends` | `created_at` |
| `email_engagement_scores` | `created_at` |
| `dialer_queues` | `created_at`, `updated_at` |
| `call_logs` | `created_at` |
| `twilio_call_sessions` | `created_at` |
| `competitors_registry` | `created_at`, `updated_at` |
| `competitor_mentions` | `created_at` |
| `coaching_actions` | `created_at`, `updated_at` |
| `call_sentiment_timeline` | `created_at` |
| `call_critical_moments` | `created_at`, `updated_at` |
| `critical_moment_notifications` | `created_at` |
| `deal_stakeholders` | `created_at`, `updated_at` |
| `deal_committee_coverage` | `created_at`, `updated_at` |
| `deal_velocity_predictions` | `created_at`, `updated_at` |
| `stage_velocity_baselines` | `created_at`, `updated_at` |
| `stage_conversion_metrics` | `created_at`, `updated_at` |
| `stage_bottleneck_insights` | `created_at`, `updated_at` |
| `revenue_forecasts` | `created_at`, `updated_at` |
| `forecast_deal_contributions` | `created_at` |
| `race_seasons` | `created_at`, `updated_at` |
| `race_cars` | `created_at`, `updated_at` |
| `race_events` | `created_at` |
| `pipeline_coverage_snapshots` | `created_at` |
| `pipeline_coverage_recommendations` | `created_at` |
| `quota_attainment_alerts` | `created_at` |
| `call_metric_benchmarks` | `updated_at` |
| `call_questions` | `created_at` |
| `call_objections` | `created_at` |
| `objection_library` | `updated_at` |
| `committee_extraction_runs` | `created_at` |
| `deal_stage_transitions` | `created_at` |
| `win_loss_analyses` | `created_at` |
| `win_loss_insights` | `created_at` |
| `forecast_snapshots` | `created_at` |
| `quota_attainment_actions` | `created_at` |
| `skill_assessments` | `created_at`, `updated_at` |
| `skill_development_tracks` | `created_at`, `updated_at` |
| `ranking_notifications` | `created_at` |
| `coaching_sessions` | `created_at`, `updated_at` |
| `race_scoring_rules` | `created_at` |
| `conversation_analyses` | `created_at` |
| `executive_briefings` | `created_at`, `created_by` |
| `task_catalog` | `created_at`, `created_by`, `updated_at` |
| `task_assignments` | `created_at`, `updated_at` |
| `xp_adjustments` | `created_at` |
| `squads` | `created_at`, `created_by`, `updated_at` |
| `race_daily_snapshots` | `created_at` |
| `race_user_daily_checkins` | `created_at` |
| `race_reactions` | `created_at` |
| `race_teams` | `created_at`, `updated_at` |
| `race_rivalries_persistent` | `created_at`, `updated_at` |
| `race_overlay_telemetry` | `created_at` |
| `race_user_preferences` | `created_at`, `updated_at` |
| `win_loss_insight_comments` | `created_at` |
| `user_winloss_preferences` | `updated_at` |
| `winloss_webhook_subscriptions` | `created_at`, `created_by` |
| `winloss_webhook_deliveries` | `created_at` |
| `winloss_webhook_dead_letters` | `created_at`, `updated_at` |
| `user_app_settings` | `created_at`, `updated_at` |
| `orders` | `created_at`, `updated_at` |
| `order_items` | `created_at` |
| `order_status_events` | `created_at` |
| `winloss_alert_settings` | `updated_at`, `updated_by` |
| `winloss_webhook_replay_audit` | `created_at` |
| `winloss_webhook_replay_invocations` | `created_at` |
| `winloss_webhook_dispatch_metrics` | `created_at` |
| `integration_connections` | `created_at`, `created_by`, `updated_at` |
| `integration_autotest_settings` | `updated_at`, `updated_by` |
| `salesperson_commission_configs` | `created_at`, `updated_at` |
| `commercial_approval_requests` | `created_at`, `updated_at` |
| `follow_up_settings` | `created_at`, `updated_at` |
| `follow_up_audit_logs` | `created_at` |
| `whatsapp_template_versions` | `created_at`, `created_by` |
| `follow_up_templates` | `created_at`, `created_by`, `updated_at` |
| `follow_up_territory_rules` | `created_at`, `updated_at` |
| `follow_up_notifications` | `created_at` |
| `intent_audit_logs` | `created_at`, `created_by` |
| `cadence_funnel_rules` | `created_at`, `updated_at` |
| `lead_detailed_logs` | `created_at`, `created_by` |
| `cadence_alert_templates` | `created_at`, `updated_at` |
| `cadence_outcome_rules` | `created_at`, `updated_at` |
| `duplicate_block_logs` | `created_at` |
| `client_interactions` | `created_at` |
| `product_stock_log` | `created_at` |
| `activity_audit_logs` | `created_at` |
| `sdr_alert_configs` | `created_at`, `updated_at` |
| `sdr_performance_settings` | `created_at`, `updated_at` |
| `mql_qualifications` | `created_at`, `updated_at` |
| `lead_source_configs` | `created_at`, `updated_at` |
| `price_protection_rules` | `created_at`, `updated_at` |
| `coaching_scorecard_config` | `created_at`, `updated_at` |
| `call_intelligence_triggers` | `created_at`, `updated_at` |
| `icp_parameters` | `created_at`, `updated_at` |
| `league_history` | `created_at` |
| `territories` | `updated_at` |
| `monthly_sales_summary` | `updated_at` |
| `sale_notifications_audit` | `created_at` |
| `enriched_company_intelligence` | `created_at`, `updated_at` |
| `buying_signals` | `created_at` |
| `person_intelligence` | `created_at`, `updated_at` |
| `account_plans` | `created_at`, `created_by`, `updated_at` |
| `cs_tickets` | `created_at`, `updated_at` |
| `client_renewals` | `created_at`, `updated_at` |
| `quote_items` | `created_at` |
| `pricing_rules` | `created_at`, `updated_at` |
| `buying_committee` | `created_at`, `updated_at` |
| `pipeline_inspections` | `created_at` |
| `ai_sales_insights` | `created_at` |
| `whatsapp_conversations` | `created_at` |
| `web_vitals_samples` | `created_at` |
| `external_seller_map` | `created_at`, `updated_at` |
| `v4_callback_dead_letters` | `created_at`, `updated_at` |
| `v4_callback_metrics` | `created_at`, `updated_at` |
| … +89 linhas — lista completa em `context.json` | |

## Dados pessoais / sensíveis (LGPD — cuidado em logs, exports, prompts de IA)

| Tabela | Coluna |
|---|---|
| `salespeople` | `email` |
| `notification_preferences` | `email` |
| `clients` | `email` |
| `clients` | `phone` |
| `clients` | `cnpj` |
| `access_denied_logs` | `ip_address` |
| `suppliers` | `email` |
| `suppliers` | `phone` |
| `suppliers` | `address` |
| `suppliers` | `cnpj` |
| `document_signers` | `email` |
| `login_attempts` | `email` |
| `login_attempts` | `ip_address` |
| `blocked_ips` | `ip_address` |
| `ip_whitelist` | `ip_address` |
| `active_sessions` | `ip_address` |
| `mfa_verification_attempts` | `ip_address` |
| `reauthentication_requests` | `ip_address` |
| `known_devices` | `ip_address` |
| `login_alerts` | `ip_address` |
| `password_reset_requests` | `ip_address` |
| `session_activity` | `ip_address` |
| `user_2fa_log` | `ip_address` |
| `security_events` | `ip_address` |
| `audit_logs` | `ip_address` |
| `account_contacts` | `email` |
| `account_contacts` | `phone` |
| `deal_stakeholders` | `email` |
| `deal_stakeholders` | `phone` |
| `person_intelligence` | `email` |
| `website_visitor_logs` | `ip_address` |
| `email_opt_outs` | `email` |
| `geo_access_logs` | `ip_address` |
| `private.alteracao_pedido_aprovador_previsto` | `email` |
| `private.pedido_direcao` | `email` |
| `acesso_usuario` | `email` |

## Colunas de dinheiro (tipo importa: numeric ✅ / float ❌)

| Tabela | Coluna | Tipo |
|---|---|---|
| `sales` | `amount` | `numeric(12,2)` |
| `sales` | `total_cost` | `numeric(14,2)` |
| `sales` | `cost_source` | `text` |
| `sales` | `cost_synced_at` | `timestamp` |
| `daily_metrics` | `total_sales` | `integer` |
| `salespeople` | `commission_rate` | `numeric(5,2)` |
| `salesperson_xp` | `total_xp` | `integer` |
| `clients` | `total_value` | `numeric(12,2)` |
| `products` | `price` | `numeric(12,2)` |
| `products` | `cost_synced_at` | `timestamp` |
| `supplier_orders` | `total_amount` | `numeric(12,2)` |
| `supplier_order_items` | `total_price` | `numeric(12,2)` |
| `price_history` | `price_change_percent` | `numeric` |
| `price_alerts` | `price_change_percent` | `numeric` |
| `quotes` | `total_value` | `numeric(15,2)` |
| `quotes` | `subtotal` | `numeric(15,2)` |
| `quotes` | `discount_percent` | `numeric` |
| `quotes` | `discount_amount` | `numeric(15,2)` |
| `progressive_goals` | `total_xp_earned` | `integer` |
| `tournaments` | `total_rounds` | `integer` |
| `sales_territories` | `total_revenue` | `numeric` |
| `sales_territories` | `total_deals` | `integer` |
| `commissions` | `commission_amount` | `numeric(12,2)` |
| `approval_requests` | `discount_percentage` | `numeric(5,2)` |
| `approval_requests` | `custo_total` | `numeric(15,2)` |
| `onboarding_journeys` | `total_steps` | `integer` |
| `contact_engagement_score` | `total_opens` | `integer` |
| `contact_engagement_score` | `total_clicks` | `integer` |
| `contact_engagement_score` | `total_replies` | `integer` |
| `email_engagement_scores` | `total_sent` | `integer` |
| `email_engagement_scores` | `total_opens` | `integer` |
| `email_engagement_scores` | `total_clicks` | `integer` |
| `email_engagement_scores` | `total_replies` | `integer` |
| `twilio_call_sessions` | `price` | `numeric` |
| `race_cars` | `total_races` | `integer` |
| `race_cars` | `total_wins` | `integer` |
| `race_cars` | `total_overtakes` | `integer` |
| `call_question_analysis` | `total_questions` | `integer` |
| `call_objection_analysis` | `total_objections` | `integer` |
| `win_loss_analyses` | `amount` | `numeric` |
| `ranking_notifications` | `total_sales` | `numeric` |
| `xp_adjustments` | `amount` | `integer` |
| `race_daily_snapshots` | `total_sales` | `numeric` |
| `winloss_webhook_dead_letters` | `total_latency_ms` | `integer` |
| `orders` | `subtotal` | `numeric(12,2)` |
| `orders` | `shipping` | `numeric(12,2)` |
| `orders` | `total` | `numeric(12,2)` |
| `order_items` | `total_price` | `numeric` |
| `integration_autotest_jobs` | `total` | `integer` |
| `competitors_pricing` | `price` | `numeric(12,2)` |
| `territories` | `total_revenue` | `numeric` |
| `territories` | `total_deals` | `integer` |
| `enriched_company_intelligence` | `total_funding` | `text` |
| `quote_items` | `discount_amount` | `numeric(15,2)` |
| `quote_items` | `total_price` | `numeric(15,2)` |
| `pricing_rules` | `discount_percentage` | `numeric(5,2)` |
| `pipeline_inspections` | `amount_at_inspection` | `numeric` |
| `quotes_inbound` | `total` | `numeric(14,2)` |
| `slow_query_alerts` | `total_exec_ms` | `double` |
| `edge_retry_events` | `total_attempts` | `integer` |
| `personal_assistant_nudges` | `feedback` | `text` |
| `personal_assistant_nudges` | `feedback_at` | `timestamp` |
| `comercial_excecao` | `valor_referencia` | `numeric(15,2)` |
| `private.progressive_goal_sales` | `amount` | `numeric` |
| `alteracao_pedido` | `valor_anterior` | `numeric` |
| `alteracao_pedido` | `valor_novo` | `numeric` |
| `tarefa_config` | `valor` | `jsonb` |
| `private.territorios_antes_20270348` | `total_revenue` | `numeric` |
| `private.territorios_antes_20270348` | `total_deals` | `integer` |
