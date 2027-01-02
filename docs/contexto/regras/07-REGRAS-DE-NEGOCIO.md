# 07 · REGRAS DE NEGÓCIO

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `58cab96327` · branch `main` · 2027-01-02 14:04 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## A. Regras escritas por humanos (`manual/` — prioridade máxima, nunca sobrescrito)

_Nenhum arquivo em `manual/`. Copie `manual/TEMPLATE-regras-de-negocio.md` para `manual/regras.md` e preencha._

## B. Quem pode ver/alterar o quê (RLS — conforme migrations do repo; schema real em `06`)

| Tabela | Política | Comando | Roles | Modo | USING | WITH CHECK |
|---|---|---|---|---|---|---|
| `saved_filters` | Users can insert own filters | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `saved_filters` | Users manage own filters | ALL | public | permissive | `auth.uid() = user_id` |  |
| `salespeople` | Users can delete own salesperson record | DELETE | authenticated | permissive | `auth_user_id = auth.uid()` |  |
| `achievements` | Authenticated users can read achievements | SELECT | authenticated | permissive | `true` |  |
| `salesperson_xp` | Authenticated users can read salesperson_xp | SELECT | authenticated | permissive | `true` |  |
| `cadence_steps` | Authenticated users can read cadence_steps | SELECT | authenticated | permissive | `true` |  |
| `cadences` | Authenticated users can read cadences | SELECT | authenticated | permissive | `true` |  |
| `category_metrics` | Authenticated users can read category_metrics | SELECT | authenticated | permissive | `true` |  |
| `products` | Authenticated users can read products | SELECT | authenticated | permissive | `true` |  |
| `playbooks` | Authenticated users can read playbooks | SELECT | authenticated | permissive | `true` |  |
| `playbook_items` | Authenticated users can read playbook_items | SELECT | authenticated | permissive | `true` |  |
| `objections_library` | Authenticated users can read objections_library | SELECT | authenticated | permissive | `true` |  |
| `user_roles` | Admins can manage all roles | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `access_denied_logs` | Authenticated users can log access denied | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `security_alert_settings` | Admins can view security settings | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `security_alert_settings` | Admins can update security settings | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `security_alert_settings` | Admins can insert security settings | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `clients` | Admins and managers can delete clients | DELETE | public | permissive | `is_admin_or_manager(auth.uid())` |  |
| `products` | Admins and managers can delete products | DELETE | public | permissive | `is_admin_or_manager(auth.uid())` |  |
| `teams` | Admins and managers can delete teams | DELETE | public | permissive | `is_admin_or_manager(auth.uid())` |  |
| `client_portfolio` | Admins and managers can delete client_portfolio | DELETE | public | permissive | `is_admin_or_manager(auth.uid())` |  |
| `bitrix24_sync_logs` | Admins and managers can view sync logs | SELECT | public | permissive | `is_admin_or_manager(auth.uid())` |  |
| `suppliers` | Admins and managers can delete suppliers | DELETE | public | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `deals` | Users can view active deals | SELECT | public | permissive | `deleted_at IS NULL AND ( true )` |  |
| `clients` | Admins can view deleted records | SELECT | public | permissive | `deleted_at IS NOT NULL AND EXISTS ( SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true )` |  |
| `deals` | Admins can view deleted deals | SELECT | public | permissive | `deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true)` |  |
| `activities` | Admins can view deleted activities | SELECT | public | permissive | `deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true)` |  |
| `products` | Admins can view deleted products | SELECT | public | permissive | `deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true)` |  |
| `suppliers` | Admins can view deleted suppliers | SELECT | public | permissive | `deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true)` |  |
| `teams` | Admins can view deleted teams | SELECT | public | permissive | `deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND is_admin = true)` |  |
| `deals` | Users can read deals if has permission | SELECT | public | permissive | `has_permission(auth.uid(), 'deals', 'read') OR assigned_to = auth.uid()` |  |
| `deals` | Users can create deals if has permission | INSERT | public | permissive |  | `has_permission(auth.uid(), 'deals', 'create')` |
| `deals` | Users can update deals if has permission | UPDATE | public | permissive | `has_permission(auth.uid(), 'deals', 'update') OR assigned_to = auth.uid()` |  |
| `user_mfa_settings` | Users can update own MFA settings | UPDATE | public | permissive | `auth.uid() = user_id` |  |
| `sales` | Users can delete own sales | DELETE | public | permissive | `salesperson_id = get_current_salesperson_id() OR is_admin_or_manager(auth.uid())` |  |
| `clients` | Users can delete own clients | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `deals` | Users can view own deals | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `deals` | Users can insert own deals | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `deals` | Users can delete own deals | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `activities` | Users can view own activities | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `activities` | Users can delete own activities | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `products` | Everyone can view active products | SELECT | public | permissive | `active = true` |  |
| `tasks` | Users can view own or assigned tasks | SELECT | public | permissive | `auth.uid() = user_id OR auth.uid() = assigned_to` |  |
| `tasks` | Users can update assigned tasks | UPDATE | public | permissive | `auth.uid() = user_id OR auth.uid() = assigned_to` |  |
| `tasks` | Users can delete own tasks | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `webhooks` | Users can view their own webhooks | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `webhooks` | Users can create their own webhooks | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `webhooks` | Users can update their own webhooks | UPDATE | public | permissive | `auth.uid() = user_id` |  |
| `webhooks` | Users can delete their own webhooks | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `call_tracking` | Users can view their own call tracking | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `daily_challenges` | Users can view their own challenges | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `login_attempts` | Admins can view login attempts | SELECT | public | permissive | `EXISTS ( SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin' )` |  |
| `deals` | Admins can do anything on deals | ALL | public | permissive | `EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )` |  |
| `deals` | Managers can view all deals | SELECT | public | permissive | `EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('manager', 'admin') )` |  |
| `deals` | Users can view assigned deals | SELECT | public | permissive | `assigned_to = auth.uid() OR created_by = auth.uid()` |  |
| `deals` | Users can update own deals | UPDATE | public | permissive | `assigned_to = auth.uid() OR created_by = auth.uid()` |  |
| `deals` | Users can create deals | INSERT | public | permissive |  | `created_by = auth.uid()` |
| `clients` | Admins full access clients | ALL | public | permissive | `EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )` |  |
| `clients` | Managers view all clients | SELECT | public | permissive | `EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('manager', 'admin') )` |  |
| `clients` | Users view assigned clients | SELECT | public | permissive | `assigned_to = auth.uid() OR created_by = auth.uid()` |  |
| `clients` | Users modify own clients | UPDATE | public | permissive | `assigned_to = auth.uid()` |  |
| `clients` | Users create clients | INSERT | public | permissive |  | `created_by = auth.uid()` |
| `activities` | Admins activities | ALL | public | permissive | `EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )` |  |
| `activities` | View activities of accessible deals | SELECT | public | permissive | `user_id = auth.uid() OR EXISTS ( SELECT 1 FROM deals WHERE deals.id = activities.deal_id AND (deals.assigned_to = auth.uid() OR deals.created_by = auth.uid()) ) OR EXISTS ( SELECT 1 FROM clients WHERE clients.id = activities.client_id AND (clients.assigned_to = auth.uid() OR clients.created_by = aut …` |  |
| `activities` | Create own activities | INSERT | public | permissive |  | `user_id = auth.uid()` |
| `activities` | Update own activities | UPDATE | public | permissive | `user_id = auth.uid()` |  |
| `tasks` | View assigned tasks | SELECT | public | permissive | `assigned_to = auth.uid() OR created_by = auth.uid() OR EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('admin', 'manager') )` |  |
| `tasks` | Create tasks | INSERT | public | permissive |  | `created_by = auth.uid()` |
| `tasks` | Update tasks | UPDATE | public | permissive | `assigned_to = auth.uid() OR created_by = auth.uid()` |  |
| `notes` | View own notes | SELECT | public | permissive | `user_id = auth.uid() OR is_public = true OR EXISTS ( SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin' )` |  |
| `notes` | Create notes | INSERT | public | permissive |  | `user_id = auth.uid()` |
| `notes` | Update own notes | UPDATE | public | permissive | `user_id = auth.uid()` |  |
| `notes` | Delete own notes | DELETE | public | permissive | `user_id = auth.uid()` |  |
| `users` | Users view own profile | SELECT | public | permissive | `id = auth.uid() OR EXISTS ( SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'manager') )` |  |
| `users` | Users update own profile | UPDATE | public | permissive | `id = auth.uid()` |  |
| `users` | Admins full users access | ALL | public | permissive | `EXISTS ( SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin' )` |  |
| `saved_filters` | Users can view their own saved filters | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `saved_filters` | Users can delete their own saved filters | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `quotes` | Admins can delete quotes | DELETE | public | permissive | `is_admin_or_manager(auth.uid())` |  |
| `workflow_rules` | Users can manage own workflow rules | ALL | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` | `salesperson_id = public.get_current_salesperson_id()` |
| `email_tracking_events` | Users can view own email tracking | ALL | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` | `salesperson_id = public.get_current_salesperson_id()` |
| `dashboard_layouts` | Users can manage own dashboard layout | ALL | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` | `salesperson_id = public.get_current_salesperson_id()` |
| `feed_reactions` | Authenticated can delete own reactions | DELETE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `sales_battles` | Admins can manage battles | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `battle_participants` | Admins can update participants | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `competitive_seasons` | Admins can manage seasons | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `rank_change_notifications` | Users can update own notifications | UPDATE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `salesperson_leagues` | Anyone can read leagues | SELECT | authenticated | permissive | `true` |  |
| `salesperson_leagues` | System can manage leagues | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `sales_streaks` | Anyone can read streaks | SELECT | authenticated | permissive | `true` |  |
| `sales_streaks` | Insert own streak | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `weekly_matchups` | Anyone can read matchups | SELECT | authenticated | permissive | `true` |  |
| `weekly_matchups` | Admins manage matchups | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `salesperson_badges` | Authenticated can view earned badges | SELECT | authenticated | permissive | `true` |  |
| `salesperson_badges` | Users can update own badges | UPDATE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `salesperson_badges` | System can insert badges | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `progressive_goals` | Users can insert own goals | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `kudos` | Authenticated can view kudos | SELECT | authenticated | permissive | `true` |  |
| `kudos` | Users can send kudos | INSERT | authenticated | permissive |  | `from_salesperson_id = public.get_current_salesperson_id()` |
| `kudos` | Admins can update kudos | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `tournaments` | Auth users can read tournaments | SELECT | authenticated | permissive | `true` |  |
| `tournament_participants` | Auth users can read participants | SELECT | authenticated | permissive | `true` |  |
| `tournament_matches` | Auth users can read matches | SELECT | authenticated | permissive | `true` |  |
| `sales_territories` | Auth users can read territories | SELECT | authenticated | permissive | `true` |  |
| `territory_history` | Auth users can read territory history | SELECT | authenticated | permissive | `true` |  |
| `active_sessions` | Users can read own sessions | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `active_sessions` | Users can insert own sessions | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `active_sessions` | Users can update own sessions | UPDATE | authenticated | permissive | `user_id = auth.uid()` |  |
| `active_sessions` | Users can delete own sessions | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `push_subscriptions` | Users can read own push subscriptions | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `push_subscriptions` | Users can insert own push subscriptions | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `push_subscriptions` | Users can update own push subscriptions | UPDATE | authenticated | permissive | `user_id = auth.uid()` |  |
| `push_subscriptions` | Users can delete own push subscriptions | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `webauthn_challenges` | Users can read own webauthn challenges | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `webauthn_challenges` | Users can insert own webauthn challenges | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `webauthn_challenges` | Users can delete own webauthn challenges | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `rate_limit_logs` | Admins can read rate_limit_logs | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `activity_goals` | Users can insert own activity_goals | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `activity_goals` | Users can update own activity_goals | UPDATE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `activity_goals` | Admins can delete activity_goals | DELETE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `achievements` | Users can insert own achievements | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `active_power_ups` | Users can insert own power_ups | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `deal_stage_history` | Users can insert own deal_stage_history | INSERT | authenticated | permissive |  | `sale_id IN ( SELECT id FROM public.sales WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |
| `deal_stage_history` | Users can update own deal_stage_history | UPDATE | authenticated | permissive | `sale_id IN ( SELECT id FROM public.sales WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |  |
| `cadence_tasks` | Users can insert own cadence_tasks | INSERT | authenticated | permissive |  | `prospect_cadence_id IN ( SELECT id FROM public.prospect_cadences WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |
| `cadence_tasks` | Users can update own cadence_tasks | UPDATE | authenticated | permissive | `prospect_cadence_id IN ( SELECT id FROM public.prospect_cadences WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |  |
| `icp_data` | Admins can insert icp_data | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `icp_data` | Admins can update icp_data | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `playbook_progress` | Users can insert own playbook_progress | INSERT | authenticated | permissive |  | `completed_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |
| `playbook_progress` | Users can update own playbook_progress | UPDATE | authenticated | permissive | `completed_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `playbook_progress` | Users can delete own playbook_progress | DELETE | authenticated | permissive | `completed_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `prospect_cadences` | Users can insert own prospect_cadences | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |
| `prospect_cadences` | Users can update own prospect_cadences | UPDATE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `prospect_cadences` | Users can delete own prospect_cadences | DELETE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `performance_bets` | Users can insert own bets | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `performance_bets` | Users can update own bets | UPDATE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `battle_participants` | Users can join battles as self | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `feed_comments` | Users can insert own feed_comments | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `feed_reactions` | Users can insert own feed_reactions | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `sales_territories` | Admins can insert territories | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `sales_territories` | Admins can update territories | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `tournaments` | Admins can insert tournaments | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `tournaments` | Admins can update tournaments | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `tournament_matches` | Admins can insert matches | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `tournament_matches` | Admins can update matches | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `tournament_participants` | Users can insert own tournament_participants | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |
| `tournament_participants` | Users can update own tournament_participants | UPDATE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `territory_history` | Admins can insert territory_history | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `salespeople` | Admins can insert salespeople | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `lead_routing_log` | Admins can insert lead_routing_log | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `rank_change_notifications` | Users can insert own rank_notifications | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `victory_feed` | Users can insert own victory_feed | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |
| `quote_sync_logs` | Admins can insert quote_sync_logs | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `clients` | Users can read assigned clients | SELECT | authenticated | permissive | `id IN ( SELECT client_id FROM public.client_portfolio WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |  |
| `suppliers` | Admin and managers can read suppliers | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `chat_conversations` | Users can read own chat_conversations | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `chat_messages` | Users can read own chat_messages | SELECT | authenticated | permissive | `conversation_id IN ( SELECT id FROM public.chat_conversations WHERE salesperson_id = public.get_current_salesperson_id() )` |  |
| `document_signers` | Users can read own document_signers | SELECT | authenticated | permissive | `document_id IN ( SELECT id FROM public.digital_signatures WHERE created_by = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |  |
| `deal_chat_history` | Users can read own deal_chat_history | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `client_portfolio` | Users can read own client_portfolio | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `document_signers` | Authenticated users can insert document_signers | INSERT | authenticated | permissive |  | `document_id IN ( SELECT id FROM public.digital_signatures WHERE created_by = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |
| `document_signers` | Authenticated users can update document_signers | UPDATE | authenticated | permissive | `document_id IN ( SELECT id FROM public.digital_signatures WHERE created_by = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |  |
| `chat_conversations` | Users can insert own chat_conversations | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id()` |
| `chat_conversations` | Users can update own chat_conversations | UPDATE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `chat_conversations` | Users can delete own chat_conversations | DELETE | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `digital_signatures` | Users can read own digital_signatures | SELECT | authenticated | permissive | `created_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `digital_signatures` | Users can update own digital_signatures | UPDATE | authenticated | permissive | `created_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `chat_messages` | Users can insert own chat_messages | INSERT | authenticated | permissive |  | `conversation_id IN ( SELECT id FROM public.chat_conversations WHERE salesperson_id = public.get_current_salesperson_id() )` |
| `lead_routing_log` | Admin and managers can read lead_routing_log | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `daily_streak_achievements` | Users can read own daily_streak_achievements | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `challenge_progress` | Users can read own challenge_progress | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `daily_challenge_progress` | Users can read own daily_challenge_progress | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `price_alerts` | Admin and managers can update price_alerts | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `deal_chat_history` | Users can insert own deal_chat_history | INSERT | authenticated | permissive |  | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |
| `digital_signatures` | Users can insert own digital_signatures | INSERT | authenticated | permissive |  | `created_by = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |
| `xp_history` | Users can read own xp_history | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `price_history` | Admin and managers can insert price_history | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `salespeople` | Admin can update any salesperson | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `icp_data` | Users can read own client icp_data | SELECT | authenticated | permissive | `client_id IN (SELECT client_id FROM public.client_portfolio WHERE salesperson_id = public.get_current_salesperson_id()) OR public.is_admin_or_manager(auth.uid())` |  |
| `deal_stage_history` | Users can read own deal_stage_history | SELECT | authenticated | permissive | `sale_id IN (SELECT id FROM public.sales WHERE salesperson_id = public.get_current_salesperson_id()) OR public.is_admin_or_manager(auth.uid())` |  |
| `prospect_cadences` | Users can read own prospect_cadences | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `daily_metrics` | Admin and managers can read daily_metrics | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `territory_history` | Users can read own territory_history | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `rate_limit_settings` | Admin can read rate_limit_settings | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `permissions` | Admin and managers can read permissions | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `role_permissions` | Admin and managers can read role_permissions | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `salespeople` | Users can read own salesperson record | SELECT | authenticated | permissive | `auth_user_id = auth.uid() OR public.is_admin_or_manager(auth.uid())` |  |
| `progressive_goals` | Users can view own goals or admin | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `activity_goals` | Users can view own activity_goals or admin | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid())` |  |
| `cadence_tasks` | Users can view own cadence_tasks or admin | SELECT | authenticated | permissive | `prospect_cadence_id IN ( SELECT id FROM public.prospect_cadences WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |  |
| `playbook_progress` | Users can view own playbook_progress or admin | SELECT | authenticated | permissive | `completed_by = public.get_current_salesperson_id() OR sale_id IN ( SELECT id FROM public.sales WHERE salesperson_id = public.get_current_salesperson_id() ) OR public.is_admin_or_manager(auth.uid())` |  |
| `password_reset_requests` | Users can insert own reset requests | INSERT | authenticated | permissive |  | `user_id = auth.uid() AND user_email = public.get_current_user_email() AND status = 'pending'` |
| `circuit_breaker_events` | Admin/manager can log circuit breaker events | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `price_alerts` | Admin/manager can insert price_alerts | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `user_mfa_settings` | Deny direct SELECT - use RPCs | SELECT | authenticated | permissive | `false` |  |
| `sms_verification_codes` | Deny direct SELECT - use RPCs | SELECT | authenticated | permissive | `false` |  |
| `team_closers` | Authenticated can view team closers | SELECT | authenticated | permissive | `true` |  |
| `weekly_challenges` | Authenticated can view weekly challenges | SELECT | authenticated | permissive | `true` |  |
| `daily_challenges` | Authenticated can view daily challenges | SELECT | authenticated | permissive | `true` |  |
| `rank_change_notifications` | Users can read own rank notifications | SELECT | authenticated | permissive | `salesperson_id = public.get_current_salesperson_id()` |  |
| `user_roles` | Only admins can insert roles | INSERT | authenticated | permissive |  | `has_role(auth.uid(), 'admin'::app_role)` |
| `user_roles` | Only admins can update roles | UPDATE | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| `user_roles` | Only admins can delete roles | DELETE | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role)` |  |
| `sms_verification_codes` | Deny direct INSERT - use RPCs | INSERT | authenticated | permissive |  | `false` |
| `sdr_alert_history` | Only admins can view SDR alert history | SELECT | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role)` |  |
| `query_telemetry` | Admins can view telemetry | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `query_telemetry` | Admins can delete telemetry | DELETE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `api_tokens` | Admins can manage API tokens | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `score_change_logs` | Admins and managers can view score logs | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `team_custom_fields` | Admins can manage custom fields | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `salesperson_custom_field_values` | Admins can manage field values | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `score_change_logs` | Authenticated can insert score logs | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid())` |
| `team_custom_fields` | Authenticated can view custom fields | SELECT | authenticated | permissive | `public.is_authenticated()` |  |
| `mood_entries` | Users can read own mood entries | SELECT | authenticated | permissive | `salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() )` |  |
| `mood_entries` | Users can insert own mood entries | INSERT | authenticated | permissive |  | `salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() )` |
| `mood_entries` | Users can update own mood entries | UPDATE | authenticated | permissive | `salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() )` |  |
| `combo_tracking` | Anyone can read combo_tracking | SELECT | authenticated | permissive | `true` |  |
| `leagues` | Anyone can read leagues | SELECT | authenticated | permissive | `true` |  |
| `league_members` | Anyone can read league_members | SELECT | authenticated | permissive | `true` |  |
| `storage.objects` | Authenticated users can upload their own avatar | INSERT | authenticated | permissive |  | `bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]` |
| `storage.objects` | Users can update their own avatar | UPDATE | authenticated | permissive | `bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]` |  |
| `storage.objects` | Users can delete their own avatar | DELETE | authenticated | permissive | `bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]` |  |
| `storage.objects` | Users can read own quote PDFs | SELECT | authenticated | permissive | `bucket_id = 'quote-pdfs' AND ( auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin_or_manager(auth.uid()) )` |  |
| `storage.objects` | Users can delete own quote PDFs | DELETE | authenticated | permissive | `bucket_id = 'quote-pdfs' AND ( auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin_or_manager(auth.uid()) )` |  |
| `storage.objects` | Service role can upload quote PDFs | INSERT | service_role | permissive |  | `bucket_id = 'quote-pdfs'` |
| `storage.objects` | Service role can update quote PDFs | UPDATE | service_role | permissive | `bucket_id = 'quote-pdfs'` |  |
| `performance_bets` | Users can read own or all bets | SELECT | authenticated | permissive | `salesperson_id = (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() LIMIT 1) OR public.is_admin_or_manager(auth.uid())` |  |
| `page_analytics` | Users can insert own analytics | INSERT | authenticated | permissive |  | `salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid())` |
| `page_analytics` | Users can view own analytics | SELECT | authenticated | permissive | `salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid())` |  |
| `page_analytics` | Users can update own analytics | UPDATE | authenticated | permissive | `salesperson_id IN (SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid())` |  |
| `query_telemetry` | Authenticated users can insert own telemetry | INSERT | authenticated | permissive |  | `auth.uid() IS NOT NULL` |
| `feature_flags` | Authenticated users can view feature flags | SELECT | authenticated | permissive | `true` |  |
| `feature_flags` | Only admins can manage feature flags | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` | `public.has_role(auth.uid(), 'admin')` |
| `error_logs` | Only admins can view error logs | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `error_logs` | Authenticated users can insert their own error logs | INSERT | authenticated | permissive |  | `auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid())` |
| `user_mfa_settings` | Authenticated users can insert their own MFA settings | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `sms_verification_codes` | Deny select on sms_verification_codes | SELECT | authenticated | permissive | `false` |  |
| `sms_verification_codes` | Deny insert on sms_verification_codes | INSERT | authenticated | permissive |  | `false` |
| `sms_verification_codes` | Deny update on sms_verification_codes | UPDATE | authenticated | permissive | `false` |  |
| `sms_verification_codes` | Deny delete on sms_verification_codes | DELETE | authenticated | permissive | `false` |  |
| `sms_verification_codes` | Deny anon select on sms_verification_codes | SELECT | anon | permissive | `false` |  |
| `sms_verification_codes` | Deny anon insert on sms_verification_codes | INSERT | anon | permissive |  | `false` |
| `sms_verification_codes` | Deny anon update on sms_verification_codes | UPDATE | anon | permissive | `false` |  |
| `sms_verification_codes` | Deny anon delete on sms_verification_codes | DELETE | anon | permissive | `false` |  |
| `access_denied_logs` | Authenticated users can log access denied events | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `quotes` | Salespeople can view own quotes | SELECT | authenticated | permissive | `get_current_salesperson_id() IS NOT NULL AND created_by IS NOT NULL AND created_by = get_current_salesperson_id()` |  |
| `quotes` | Admins and managers can view all quotes | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')` |  |
| `quote_sync_logs` | Admins can view quote sync logs | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `notification_preferences` | Users can view own notification preferences | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `notification_preferences` | Users can update own notification preferences | UPDATE | authenticated | permissive | `user_id = auth.uid()` |  |
| `notification_preferences` | Users can delete own notification preferences | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `notification_preferences` | Users can insert own notification preferences | INSERT | authenticated | permissive |  | `user_id = auth.uid()` |
| `password_reset_requests` | Users can view their own reset requests | SELECT | authenticated | permissive | `auth.uid() IS NOT NULL AND user_email = get_current_user_email()` |  |
| `password_reset_requests` | Admins can manage password_reset_requests | ALL | authenticated | permissive | `has_role(auth.uid(), 'admin'::app_role)` | `has_role(auth.uid(), 'admin'::app_role)` |
| `active_power_ups` | Users can view own or admin can view all power-ups | SELECT | authenticated | permissive | `salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) OR public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)` |  |
| `available_spins` | Users can view own or admin can view all spins | SELECT | authenticated | permissive | `salesperson_id IN ( SELECT id FROM public.salespeople WHERE auth_user_id = auth.uid() ) OR public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'manager'::public.app_role)` |  |
| `realtime.messages` | Scoped realtime subscriptions | ALL | authenticated | permissive | `topic LIKE 'realtime:public:%' OR topic = ('user:' \|\| auth.uid()::text) OR topic = ('presence:' \|\| auth.uid()::text)` | `topic LIKE 'realtime:public:%' OR topic = ('user:' \|\| auth.uid()::text) OR topic = ('presence:' \|\| auth.uid()::text)` |
| `supplier_risk_assessments` | Admin/manager can view supplier_risk_assessments | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `price_history` | Admin/manager can view price_history | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `price_alerts` | Admin/manager can view price_alerts | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `supplier_products` | Admin/manager can view supplier_products | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `supplier_orders` | Admin/manager can view supplier_orders | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `supplier_order_items` | Admin/manager can view supplier_order_items | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `salesperson_custom_field_values` | Own or admin can view field values | SELECT | authenticated | permissive | `salesperson_id = get_current_salesperson_id() OR is_admin_or_manager(auth.uid())` |  |
| `inventory_levels` | Admin/manager can view inventory levels | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `stock_movements` | Admin/manager can view stock movements | SELECT | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `prize_wheel_spins` | Own or admin can view spins | SELECT | authenticated | permissive | `salesperson_id = get_current_salesperson_id() OR is_admin_or_manager(auth.uid())` |  |
| `sales` | Admins can update any sale | UPDATE | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `salesperson_xp` | Admins can update salesperson_xp | UPDATE | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `sales_streaks` | Admins can update sales_streaks | UPDATE | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `combo_tracking` | Admins can update combo_tracking | UPDATE | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `progressive_goals` | Admins can update progressive_goals | UPDATE | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `league_members` | Admins can update league_members | UPDATE | authenticated | permissive | `is_admin_or_manager(auth.uid())` |  |
| `pipelines` | Authenticated users can view pipelines | SELECT | authenticated | permissive | `true` |  |
| `pipeline_stages` | Authenticated users can view pipeline stages | SELECT | authenticated | permissive | `true` |  |
| `approval_workflows` | Authenticated users can view active workflows | SELECT | authenticated | permissive | `is_active = true` |  |
| `approval_workflows` | Admins and managers can manage workflows | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `approval_requests` | Users can view own requests | SELECT | authenticated | permissive | `requester_id = auth.uid() OR public.is_admin_or_manager(auth.uid())` |  |
| `approval_requests` | Admins and managers can update requests | UPDATE | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `approval_decisions` | Users can view decisions on their requests | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.approval_requests ar WHERE ar.id = request_id AND (ar.requester_id = auth.uid() OR public.is_admin_or_manager(auth.uid())) )` |  |
| `approval_decisions` | Admins and managers can create decisions | INSERT | authenticated | permissive |  | `public.is_admin_or_manager(auth.uid()) AND approver_id = auth.uid()` |
| `webhooks` | Admins and managers can view webhooks | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `webhooks` | Admins and managers can manage webhooks | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `webhook_deliveries` | Admins and managers can view deliveries | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` |  |
| `sla_policies` | Authenticated can view SLA policies | SELECT | authenticated | permissive | `true` |  |
| `sla_policies` | Admin/manager can manage SLA policies | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `sla_violations` | Salespeople view own violations | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid()) OR EXISTS (SELECT 1 FROM public.sales s WHERE s.id = sla_violations.sale_id AND s.salesperson_id = public.get_current_salesperson_id())` |  |
| `sla_violations` | Admin/manager manage violations | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `lead_routing_rules` | Authenticated view routing rules | SELECT | authenticated | permissive | `true` |  |
| `lead_routing_rules` | Admin/manager manage routing rules | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `lead_assignments` | View own assignments | SELECT | authenticated | permissive | `public.is_admin_or_manager(auth.uid()) OR salesperson_id = public.get_current_salesperson_id()` |  |
| `lead_assignments` | Admin/manager manage assignments | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `workflows` | Admins/managers can manage workflows | ALL | authenticated | permissive | `public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')` | `public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')` |
| `workflows` | Authenticated can view active workflows | SELECT | authenticated | permissive | `is_active = true OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')` |  |
| `workflow_executions` | Admins view all executions | SELECT | authenticated | permissive | `public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager') OR triggered_by = auth.uid()` |  |
| `workflow_executions` | Admins update executions | UPDATE | authenticated | permissive | `public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')` |  |
| `workflow_executions` | Users insert own executions | INSERT | authenticated | permissive |  | `triggered_by = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')` |
| `cadence_enrollment_rules` | Authenticated can view enrollment rules | SELECT | authenticated | permissive | `true` |  |
| `cadence_enrollment_rules` | Admins/managers can manage enrollment rules | ALL | authenticated | permissive | `public.is_admin_or_manager(auth.uid())` | `public.is_admin_or_manager(auth.uid())` |
| `cadence_ab_tests` | Authenticated can view ab tests | SELECT | authenticated | permissive | `true` |  |
| … +905 linhas — lista completa em `context.json` | | | | | | |

## C. Restrições de dados (obrigatório / único / default / CHECK / FK / calculada)

| Tabela | Coluna | Regra |
|---|---|---|
| `saved_filters` | `id` | PK; default gen_random_uuid() |
| `saved_filters` | `user_id` | obrigatório; FK → users.id ON DELETE CASCADE |
| `saved_filters` | `entity_type` | obrigatório |
| `saved_filters` | `name` | obrigatório |
| `saved_filters` | `filters` | default '{}'::jsonb |
| `saved_filters` | `is_default` | default false |
| `saved_filters` | `created_at` | default now() |
| `saved_filters` | `updated_at` | default now() |
| `saved_filters` | `(tabela)` | constraint unique_filter_name_per_user_entity UNIQUE (user_id, entity_type, name) |
| `saved_filters` | `(tabela)` | constraint saved_filters_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE |
| `entity_versions` | `id` | PK; default gen_random_uuid() |
| `entity_versions` | `entity_type` | obrigatório |
| `entity_versions` | `entity_id` | obrigatório |
| `entity_versions` | `version_number` | obrigatório |
| `entity_versions` | `data` | default '{}'::jsonb |
| `entity_versions` | `changed_by` | FK → users.id ON DELETE SET NULL |
| `entity_versions` | `changed_at` | default now() |
| `entity_versions` | `(tabela)` | constraint unique_entity_version UNIQUE (entity_type, entity_id, version_number) |
| `entity_versions` | `(tabela)` | constraint entity_versions_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id) ON DELETE SET NULL |
| `audit_log` | `id` | PK; default gen_random_uuid() |
| `audit_log` | `table_name` | obrigatório |
| `audit_log` | `record_id` | obrigatório |
| `audit_log` | `action` | obrigatório |
| `audit_log` | `user_id` | FK → users.id ON DELETE SET NULL |
| `audit_log` | `created_at` | default now() |
| `audit_log` | `(tabela)` | constraint audit_log_action_check CHECK ((action = ANY (ARRAY['INSERT'::text, 'UPDATE'::text, 'DELETE'::text]))) |
| `audit_log` | `(tabela)` | constraint audit_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL |
| `sales` | `id` | PK; default gen_random_uuid() |
| `sales` | `client_name` | obrigatório |
| `sales` | `product_name` | obrigatório |
| `sales` | `amount` | obrigatório |
| `sales` | `status` | default 'pending'::text |
| `sales` | `category` | default 'subscription'::text |
| `sales` | `created_at` | default now() |
| `sales` | `updated_at` | default now() |
| `sales` | `salesperson_id` | FK → salespeople.id ON DELETE SET NULL |
| `sales` | `source` | default 'other'::text |
| `sales` | `pipeline_id` | FK → pipelines.id ON DELETE SET NULL |
| `sales` | `account_id` | FK → accounts.id ON DELETE SET NULL |
| `sales` | `client_id` | FK → clients.id ON DELETE SET NULL |
| `sales` | `product_id` | FK → products.id ON DELETE SET NULL |
| `sales` | `stock_reduced` | default false |
| `sales` | `enrichment_data` | default '{}'::jsonb |
| `sales` | `enrichment_status` | default 'pending'::text |
| `sales` | `lost_to_competitor_id` | FK → competitors_registry.id ON DELETE SET NULL |
| `sales` | `territory_id` | FK → territories.id ON DELETE SET NULL |
| `sales` | `ai_prediction_score` | default 0 |
| `sales` | `whatsapp_status` | default 'not_connected'::text |
| `sales` | `sdr_id` | FK → salespeople.id ON DELETE SET NULL |
| `sales` | `closer_id` | FK → salespeople.id ON DELETE SET NULL |
| `sales` | `is_first_sale` | default false |
| `sales` | `version` | default 1 |
| `sales` | `eh_teste` | default false |
| `sales` | `(tabela)` | constraint sales_amount_positive CHECK ((amount >= (0)::numeric)) |
| `sales` | `(tabela)` | constraint sales_category_check CHECK ((category = ANY (ARRAY['subscription'::text, 'service'::text, 'project'::text, 'other'::text, 'brindes'::text]))) |
| `sales` | `(tabela)` | constraint sales_cost_source_check CHECK (((cost_source IS NULL) OR (cost_source = ANY (ARRAY['promo_gifts'::text, 'manual'::text, 'product_default'::text])))) |
| `sales` | `(tabela)` | constraint sales_status_check CHECK ((status = ANY (ARRAY['completed'::text, 'pending'::text, 'cancelled'::text, 'lead'::text, 'qualified'::text, 'proposal'::text, 'negotiation'::text, 'closed'::text, 'prospecting'::text, 'won'::text, 'lost'::text, 'archived'::text]))) |
| `sales` | `(tabela)` | constraint sales_account_id_fkey FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_client_id_fkey FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_closer_id_fkey FOREIGN KEY (closer_id) REFERENCES salespeople(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_lost_to_competitor_id_fkey FOREIGN KEY (lost_to_competitor_id) REFERENCES competitors_registry(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_pipeline_id_fkey FOREIGN KEY (pipeline_id) REFERENCES pipelines(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_sdr_id_fkey FOREIGN KEY (sdr_id) REFERENCES salespeople(id) ON DELETE SET NULL |
| `sales` | `(tabela)` | constraint sales_territory_id_fkey FOREIGN KEY (territory_id) REFERENCES territories(id) ON DELETE SET NULL |
| `daily_metrics` | `id` | PK; default gen_random_uuid() |
| `daily_metrics` | `date` | obrigatório |
| `daily_metrics` | `revenue` | default 0 |
| `daily_metrics` | `revenue_goal` | default 0 |
| `daily_metrics` | `new_clients` | default 0 |
| `daily_metrics` | `total_sales` | default 0 |
| `daily_metrics` | `conversion_rate` | default 0 |
| `daily_metrics` | `avg_ticket` | default 0 |
| `daily_metrics` | `created_at` | default now() |
| `daily_metrics` | `(tabela)` | constraint daily_metrics_date_key UNIQUE (date) |
| `category_metrics` | `id` | PK; default gen_random_uuid() |
| `category_metrics` | `date` | obrigatório |
| `category_metrics` | `category` | obrigatório |
| `category_metrics` | `percentage` | default 0 |
| `category_metrics` | `created_at` | default now() |
| `category_metrics` | `(tabela)` | constraint category_metrics_date_category_key UNIQUE (date, category) |
| `salespeople` | `id` | PK; default gen_random_uuid() |
| `salespeople` | `name` | obrigatório |
| `salespeople` | `commission_rate` | default 4.00 |
| `salespeople` | `is_active` | default true |
| `salespeople` | `created_at` | default now() |
| `salespeople` | `updated_at` | default now() |
| `salespeople` | `role` | default 'hybrid'::salesperson_role |
| `salespeople` | `score_total` | default 0 |
| `salespeople` | `squad_id` | FK → squads.id ON DELETE SET NULL |
| `salespeople` | `notify_sales_in_app` | default true |
| `salespeople` | `notify_sales_email` | default false |
| `salespeople` | `eh_teste` | default false |
| `salespeople` | `(tabela)` | constraint salespeople_auth_user_id_key UNIQUE (auth_user_id) |
| `salespeople` | `(tabela)` | constraint salespeople_email_key UNIQUE (email) |
| `salespeople` | `(tabela)` | constraint salespeople_squad_id_fkey FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE SET NULL |
| `sales_goals` | `id` | PK; default gen_random_uuid() |
| `sales_goals` | `salesperson_id` | obrigatório; FK → salespeople.id ON DELETE RESTRICT |
| `sales_goals` | `month` | obrigatório |
| `sales_goals` | `goal_amount` | default 0 |
| `sales_goals` | `created_at` | default now() |
| `sales_goals` | `(tabela)` | constraint sales_goals_salesperson_id_month_key UNIQUE (salesperson_id, month) |
| `sales_goals` | `(tabela)` | constraint sales_goals_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE RESTRICT |
| `deal_outcomes` | `id` | PK; default gen_random_uuid() |
| `deal_outcomes` | `sale_id` | FK → sales.id ON DELETE CASCADE |
| `deal_outcomes` | `salesperson_id` | FK → salespeople.id ON DELETE CASCADE |
| `deal_outcomes` | `outcome` | obrigatório |
| `deal_outcomes` | `reason` | obrigatório |
| `deal_outcomes` | `created_at` | default now() |
| `deal_outcomes` | `(tabela)` | constraint deal_outcomes_outcome_check CHECK ((outcome = ANY (ARRAY['won'::text, 'lost'::text]))) |
| `deal_outcomes` | `(tabela)` | constraint deal_outcomes_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE |
| `deal_outcomes` | `(tabela)` | constraint deal_outcomes_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE |
| `deal_stage_history` | `id` | PK; default gen_random_uuid() |
| `deal_stage_history` | `sale_id` | FK → sales.id ON DELETE CASCADE |
| `deal_stage_history` | `stage` | obrigatório |
| `deal_stage_history` | `entered_at` | default now() |
| `deal_stage_history` | `is_backfilled` | default false |
| `deal_stage_history` | `(tabela)` | constraint deal_stage_history_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE |
| `objections_library` | `id` | PK; default gen_random_uuid() |
| `objections_library` | `objection` | obrigatório |
| `objections_library` | `response` | obrigatório |
| `objections_library` | `category` | default 'general'::text |
| `objections_library` | `effectiveness_score` | default 0 |
| `objections_library` | `usage_count` | default 0 |
| `objections_library` | `created_by` | FK → salespeople.id ON DELETE SET NULL |
| `objections_library` | `created_at` | default now() |
| `objections_library` | `updated_at` | default now() |
| `objections_library` | `tags` | default '{}'::text[] |
| `objections_library` | `(tabela)` | constraint objections_library_created_by_fkey FOREIGN KEY (created_by) REFERENCES salespeople(id) ON DELETE SET NULL |
| `notification_preferences` | `id` | PK; default gen_random_uuid() |
| `notification_preferences` | `email` | obrigatório |
| `notification_preferences` | `is_active` | default true |
| `notification_preferences` | `frequency` | default 'daily'::text |
| `notification_preferences` | `notify_stagnant_deals` | default true |
| `notification_preferences` | `notify_inactive_clients` | default true |
| `notification_preferences` | `notify_at_risk_goals` | default true |
| `notification_preferences` | `stagnant_threshold_days` | default 14 |
| `notification_preferences` | `inactive_threshold_days` | default 60 |
| `notification_preferences` | `preferred_time` | default '08:00:00'::time |
| `notification_preferences` | `created_at` | default now() |
| `notification_preferences` | `updated_at` | default now() |
| `notification_preferences` | `consecutive_days_threshold` | default 3 |
| `notification_preferences` | `(tabela)` | constraint valid_frequency CHECK ((frequency = ANY (ARRAY['realtime'::text, 'daily'::text, 'weekly'::text]))) |
| `tasks` | `id` | PK; default gen_random_uuid() |
| `tasks` | `title` | obrigatório |
| `tasks` | `salesperson_id` | FK → salespeople.id ON DELETE CASCADE |
| `tasks` | `sale_id` | FK → sales.id ON DELETE SET NULL |
| `tasks` | `priority` | default 'medium'::task_priority |
| `tasks` | `status` | default 'pending'::task_status |
| `tasks` | `task_type` | default 'other'::task_type |
| `tasks` | `due_date` | default CURRENT_DATE |
| `tasks` | `created_at` | default now() |
| `tasks` | `updated_at` | default now() |
| `tasks` | `source_insight_id` | FK → win_loss_insights.id ON DELETE SET NULL |
| `tasks` | `client_id` | FK → clients.id ON DELETE CASCADE |
| `tasks` | `(tabela)` | constraint tasks_due_date_check CHECK ((due_date >= '2020-01-01'::date)) |
| `tasks` | `(tabela)` | constraint tasks_client_id_fkey FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE |
| `tasks` | `(tabela)` | constraint tasks_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL |
| `tasks` | `(tabela)` | constraint tasks_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE |
| `tasks` | `(tabela)` | constraint tasks_source_insight_id_fkey FOREIGN KEY (source_insight_id) REFERENCES win_loss_insights(id) ON DELETE SET NULL |
| `playbooks` | `id` | PK; default gen_random_uuid() |
| `playbooks` | `stage` | obrigatório |
| `playbooks` | `title` | obrigatório |
| `playbooks` | `created_at` | default now() |
| `playbooks` | `updated_at` | default now() |
| `playbook_items` | `id` | PK; default gen_random_uuid() |
| `playbook_items` | `playbook_id` | obrigatório; FK → playbooks.id ON DELETE CASCADE |
| `playbook_items` | `content` | obrigatório |
| `playbook_items` | `item_order` | default 0 |
| `playbook_items` | `is_required` | default false |
| `playbook_items` | `item_type` | default 'checklist'::text |
| `playbook_items` | `created_at` | default now() |
| `playbook_items` | `asset_id` | FK → sales_enablement_assets.id ON DELETE SET NULL |
| `playbook_items` | `(tabela)` | constraint playbook_items_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES sales_enablement_assets(id) ON DELETE SET NULL |
| `playbook_items` | `(tabela)` | constraint playbook_items_playbook_id_fkey FOREIGN KEY (playbook_id) REFERENCES playbooks(id) ON DELETE CASCADE |
| `playbook_progress` | `id` | PK; default gen_random_uuid() |
| `playbook_progress` | `playbook_item_id` | obrigatório; FK → playbook_items.id ON DELETE CASCADE |
| `playbook_progress` | `sale_id` | obrigatório; FK → sales.id ON DELETE CASCADE |
| `playbook_progress` | `completed_at` | default now() |
| `playbook_progress` | `completed_by` | FK → salespeople.id ON DELETE SET NULL |
| `playbook_progress` | `(tabela)` | constraint playbook_progress_playbook_item_id_sale_id_key UNIQUE (playbook_item_id, sale_id) |
| `playbook_progress` | `(tabela)` | constraint playbook_progress_completed_by_fkey FOREIGN KEY (completed_by) REFERENCES salespeople(id) ON DELETE SET NULL |
| `playbook_progress` | `(tabela)` | constraint playbook_progress_playbook_item_id_fkey FOREIGN KEY (playbook_item_id) REFERENCES playbook_items(id) ON DELETE CASCADE |
| `playbook_progress` | `(tabela)` | constraint playbook_progress_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE |
| `lead_scores` | `id` | PK; default gen_random_uuid() |
| `lead_scores` | `sale_id` | obrigatório; FK → sales.id ON DELETE CASCADE |
| `lead_scores` | `score` | default 0 |
| `lead_scores` | `factors` | default '{}'::jsonb |
| `lead_scores` | `calculated_at` | default now() |
| `lead_scores` | `created_at` | default now() |
| `lead_scores` | `updated_at` | default now() |
| `lead_scores` | `(tabela)` | constraint lead_scores_sale_id_key UNIQUE (sale_id) |
| `lead_scores` | `(tabela)` | constraint lead_scores_score_range CHECK (((score IS NULL) OR ((score >= 0) AND (score <= 100)))) |
| `lead_scores` | `(tabela)` | constraint lead_scores_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE |
| `activities` | `id` | PK; default gen_random_uuid() |
| `activities` | `sale_id` | FK → sales.id ON DELETE SET NULL |
| `activities` | `salesperson_id` | FK → salespeople.id ON DELETE SET NULL |
| `activities` | `activity_type` | obrigatório |
| `activities` | `outcome` | obrigatório |
| `activities` | `created_at` | default now() |
| `activities` | `client_id` | FK → clients.id ON DELETE SET NULL |
| `activities` | `lead_status` | default 'prospect'::text |
| `activities` | `qualification_score` | default 0 |
| `activities` | `deleted_by` | FK → users.id |
| `activities` | `(tabela)` | constraint activities_duration_positive CHECK (((duration_minutes IS NULL) OR (duration_minutes >= 0))) |
| `activities` | `(tabela)` | constraint activities_client_id_fkey FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL |
| `activities` | `(tabela)` | constraint activities_deleted_by_fkey FOREIGN KEY (deleted_by) REFERENCES auth.users(id) |
| `activities` | `(tabela)` | constraint activities_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL |
| `activities` | `(tabela)` | constraint activities_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE SET NULL |
| `cadences` | `id` | PK; default gen_random_uuid() |
| `cadences` | `name` | obrigatório |
| `cadences` | `is_active` | default true |
| `cadences` | `created_at` | default now() |
| `cadences` | `updated_at` | default now() |
| `cadences` | `cadence_type` | default 'prospecting'::cadence_type |
| `cadences` | `version` | default 1 |
| `cadences` | `origem_id` | FK → cadences.id ON DELETE SET NULL |
| `cadences` | `stop_on_reply` | default true |
| `cadences` | `stop_on_won` | default true |
| `cadences` | `stop_on_lost` | default true |
| `cadences` | `stop_on_unsubscribe` | default true |
| `cadences` | `allowed_start` | default '08:00:00'::time |
| `cadences` | `allowed_end` | default '18:00:00'::time |
| `cadences` | `allowed_weekdays` | default '{1 |
| `cadences` | `timezone` | default 'America/Sao_Paulo'::text |
| `cadences` | `(tabela)` | constraint cadences_origem_id_fkey FOREIGN KEY (origem_id) REFERENCES cadences(id) ON DELETE SET NULL |
| `cadence_steps` | `id` | PK; default gen_random_uuid() |
| `cadence_steps` | `cadence_id` | obrigatório; FK → cadences.id ON DELETE RESTRICT |
| `cadence_steps` | `day_number` | default 1 |
| `cadence_steps` | `action_type` | obrigatório |
| `cadence_steps` | `title` | obrigatório |
| `cadence_steps` | `step_order` | default 0 |
| `cadence_steps` | `created_at` | default now() |
| `cadence_steps` | `needs_approval` | default false |
| `cadence_steps` | `singu_variables` | default '[]'::jsonb |
| `cadence_steps` | `task_type` | default 'manual'::text |
| `cadence_steps` | `encerra_cadencia` | default false |
| `cadence_steps` | `ancora` | default 'depois_do_envio'::text |
| `cadence_steps` | `(tabela)` | constraint cadence_steps_action_type_check CHECK ((action_type = ANY (ARRAY['email'::text, 'call'::text, 'linkedin'::text, 'whatsapp'::text, 'meeting'::text, 'other'::text]))) |
| `cadence_steps` | `(tabela)` | constraint cadence_steps_ancora_check CHECK ((ancora = ANY (ARRAY['depois_do_envio'::text, 'antes_do_vencimento'::text]))) |
| `cadence_steps` | `(tabela)` | constraint cadence_steps_offset_hours_check CHECK (((offset_hours IS NULL) OR ((offset_hours > (0)::numeric) AND (offset_hours <= (2000)::numeric)))) |
| `cadence_steps` | `(tabela)` | constraint cadence_steps_prioridades_check CHECK (((prioridades IS NULL) OR (prioridades <@ ARRAY['alta'::text, 'media'::text, 'baixa'::text]))) |
| `cadence_steps` | `(tabela)` | constraint cadence_steps_cadence_id_fkey FOREIGN KEY (cadence_id) REFERENCES cadences(id) ON DELETE RESTRICT |
| `prospect_cadences` | `id` | PK; default gen_random_uuid() |
| `prospect_cadences` | `sale_id` | FK → sales.id ON DELETE CASCADE |
| `prospect_cadences` | `cadence_id` | obrigatório; FK → cadences.id ON DELETE RESTRICT |
| `prospect_cadences` | `salesperson_id` | FK → salespeople.id ON DELETE SET NULL |
| `prospect_cadences` | `status` | default 'active'::text |
| `prospect_cadences` | `started_at` | default now() |
| `prospect_cadences` | `current_step` | default 0 |
| `prospect_cadences` | `created_at` | default now() |
| `prospect_cadences` | `updated_at` | default now() |
| `prospect_cadences` | `enrolled_via_rule_id` | FK → cadence_enrollment_rules.id ON DELETE SET NULL |
| `prospect_cadences` | `enrollment_source` | default 'manual'::text |
| `prospect_cadences` | `quote_id` | FK → quotes.id ON DELETE CASCADE |
| `prospect_cadences` | `funnel_stage` | default 'new'::text |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_funnel_stage_check CHECK ((funnel_stage = ANY (ARRAY['new'::text, 'high_interest'::text, 'waiting_approval'::text, 'scheduled'::text]))) |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_prioridade_check CHECK (((prioridade IS NULL) OR (prioridade = ANY (ARRAY['alta'::text, 'media'::text, 'baixa'::text])))) |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_sale_id_cadence_id_key UNIQUE (sale_id, cadence_id) |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_status_check CHECK ((status = ANY (ARRAY['active'::text, 'paused'::text, 'completed'::text, 'cancelled'::text]))) |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_target_check CHECK (((sale_id IS NOT NULL) OR (quote_id IS NOT NULL))) |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_cadence_id_fkey FOREIGN KEY (cadence_id) REFERENCES cadences(id) ON DELETE RESTRICT |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_enrolled_via_rule_id_fkey FOREIGN KEY (enrolled_via_rule_id) REFERENCES cadence_enrollment_rules(id) ON DELETE SET NULL |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_quote_id_fkey FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE |
| `prospect_cadences` | `(tabela)` | constraint prospect_cadences_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE SET NULL |
| `cadence_tasks` | `id` | PK; default gen_random_uuid() |
| `cadence_tasks` | `prospect_cadence_id` | obrigatório; FK → prospect_cadences.id ON DELETE CASCADE |
| `cadence_tasks` | `cadence_step_id` | obrigatório; FK → cadence_steps.id ON DELETE RESTRICT |
| `cadence_tasks` | `scheduled_date` | obrigatório |
| `cadence_tasks` | `status` | default 'pending'::text |
| `cadence_tasks` | `created_at` | default now() |
| `cadence_tasks` | `priority` | default 'normal'::text |
| `cadence_tasks` | `task_type` | default 'manual'::text |
| `cadence_tasks` | `updated_at` | default now() |
| `cadence_tasks` | `tentativa` | default 1 |
| `cadence_tasks` | `(tabela)` | constraint cadence_tasks_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'processing'::text, 'completed'::text, 'skipped'::text, 'failed'::text]))) |
| `cadence_tasks` | `(tabela)` | constraint cadence_tasks_cadence_step_id_fkey FOREIGN KEY (cadence_step_id) REFERENCES cadence_steps(id) ON DELETE RESTRICT |
| `cadence_tasks` | `(tabela)` | constraint cadence_tasks_prospect_cadence_id_fkey FOREIGN KEY (prospect_cadence_id) REFERENCES prospect_cadences(id) ON DELETE CASCADE |
| `activity_goals` | `id` | PK; default gen_random_uuid() |
| `activity_goals` | `salesperson_id` | obrigatório; FK → salespeople.id ON DELETE RESTRICT |
| `activity_goals` | `calls_goal` | default 30 |
| `activity_goals` | `emails_goal` | default 20 |
| `activity_goals` | `meetings_goal` | default 3 |
| `activity_goals` | `linkedin_goal` | default 10 |
| `activity_goals` | `whatsapp_goal` | default 15 |
| `activity_goals` | `created_at` | default now() |
| `activity_goals` | `updated_at` | default now() |
| `activity_goals` | `(tabela)` | constraint activity_goals_salesperson_id_key UNIQUE (salesperson_id) |
| `activity_goals` | `(tabela)` | constraint activity_goals_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE RESTRICT |
| `achievements` | `id` | PK; default gen_random_uuid() |
| `achievements` | `salesperson_id` | obrigatório; FK → salespeople.id ON DELETE RESTRICT |
| `achievements` | `achievement_type` | default 'daily_goal'::text |
| `achievements` | `achievement_date` | default CURRENT_DATE |
| `achievements` | `details` | default '{}'::jsonb |
| `achievements` | `created_at` | default now() |
| `achievements` | `(tabela)` | constraint achievements_salesperson_id_fkey FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE RESTRICT |
| `salesperson_xp` | `id` | PK; default gen_random_uuid() |
| `salesperson_xp` | `salesperson_id` | obrigatório; FK → salespeople.id ON DELETE CASCADE |
| … +4492 linhas — lista completa em `context.json` | | |

## D. Automações no banco (triggers e funções — regras que rodam sozinhas)

| Trigger | Quando | Tabela | Executa | Condição |
|---|---|---|---|---|
| trigger_saved_filters_updated_at | BEFORE UPDATE | `saved_filters` | `update_saved_filters_updated_at` |  |
| on_auth_user_created_role | AFTER INSERT | `auth.users` | `handle_new_user_role` |  |
| audit_soft_delete_clients | AFTER UPDATE | `clients` | `log_soft_delete` |  |
| audit_soft_delete_deals | AFTER UPDATE | `deals` | `log_soft_delete` |  |
| log_deals_access | AFTER INSERT OR UPDATE OR DELETE | `deals` | `log_data_access` |  |
| audit_deals | AFTER INSERT OR UPDATE OR DELETE | `deals` | `audit_trigger_func` |  |
| audit_clients | AFTER INSERT OR UPDATE OR DELETE | `clients` | `audit_trigger_func` |  |
| audit_users | AFTER INSERT OR UPDATE OR DELETE | `users` | `audit_trigger_func` |  |
| trg_sequences_updated_at | BEFORE UPDATE | `sequences` | `update_updated_at_column` |  |
| trg_touch_winloss_alert_settings | BEFORE UPDATE | `winloss_alert_settings` | `touch_winloss_alert_settings` |  |
| audit_sales_changes | AFTER UPDATE | `sales` | `handle_audit_logging` |  |
| tarefas_antes_de_gravar | BEFORE INSERT OR UPDATE | `tarefas` | `tarefas_antes_de_gravar` |  |
| tarefas_registrar_evento | AFTER INSERT OR UPDATE | `tarefas` | `tarefas_registrar_evento` |  |
| tarefas_conferir_checklist | BEFORE UPDATE | `tarefas` | `tarefas_conferir_checklist` |  |
| tarefas_conferir_fechamento | BEFORE INSERT OR UPDATE | `tarefas` | `tarefas_conferir_fechamento` |  |
| tarefas_conferir_coluna | BEFORE INSERT OR UPDATE | `tarefas` | `tarefas_conferir_coluna` |  |
| tarefas_robo_antes_de_gravar | BEFORE INSERT OR UPDATE | `tarefa_robos` | `tarefas_robo_antes_de_gravar` |  |
| tarefas_robo_guardar_versao | AFTER INSERT OR UPDATE | `tarefa_robos` | `tarefas_robo_guardar_versao` |  |
| tarefas_robos_disparar | AFTER INSERT OR UPDATE | `tarefas` | `tarefas_robos_disparar` |  |
| tarefas_robos_disparar_comentario | AFTER INSERT | `tarefa_comentarios` | `tarefas_robos_disparar_comentario` |  |
| audit_activities_trigger | AFTER UPDATE | `activities` | `audit_activity_changes` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `activities` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `client_portfolio` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `clients` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `commissions` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `orders` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `products` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `quote_client_approval_evidence` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `quotes` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `suppliers` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `teams` | `audit_log_row_change` |  |
| audit_business_changes | AFTER DELETE OR UPDATE | `user_roles` | `audit_log_row_change` |  |
| audit_business_changes | AFTER INSERT OR DELETE OR UPDATE | `sales` | `audit_log_row_change` |  |
| audit_business_changes | AFTER INSERT OR DELETE OR UPDATE | `webhooks` | `audit_log_row_change` |  |
| audit_business_changes | AFTER INSERT OR DELETE OR UPDATE | `winloss_webhook_subscriptions` | `audit_log_row_change` |  |
| audit_tasks_changes | AFTER UPDATE | `tasks` | `handle_audit_logging` |  |
| bump_version | BEFORE UPDATE | `quotes` | `bump_row_version` |  |
| bump_version | BEFORE UPDATE | `sales` | `bump_row_version` |  |
| call_recording_ingest_jobs_updated_at | BEFORE UPDATE | `call_recording_ingest_jobs` | `update_updated_at_column` |  |
| check_mood_value | BEFORE INSERT OR UPDATE | `mood_entries` | `validate_mood_value` |  |
| comercial_alcada_desconto_registra | AFTER INSERT OR DELETE OR UPDATE | `comercial_alcada_desconto` | `comercial_alcada_desconto_registra` |  |
| comercial_alcada_desconto_sobreposicao | BEFORE INSERT OR UPDATE | `comercial_alcada_desconto` | `comercial_alcada_desconto_checa_sobreposicao` |  |
| guard_follow_up_audit_log_update | BEFORE UPDATE | `follow_up_audit_logs` | `guard_follow_up_audit_log_update` |  |
| log_clients_access | AFTER INSERT OR DELETE OR UPDATE | `clients` | `log_data_access` |  |
| on_asset_ai_activation | AFTER UPDATE OF VIEW_COUNT | `sales_enablement_assets` | `notify_asset_ai_status` |  |
| on_asset_influence_boost | AFTER INSERT | `asset_usage_logs` | `notify_asset_influence_boost` |  |
| on_competitor_price_update | AFTER INSERT | `competitors_pricing` | `check_price_threats` |  |
| refresh_monthly_summary_on_sale | AFTER INSERT OR DELETE OR UPDATE | `sales` | `trigger_refresh_monthly_summary` |  |
| sales_status_no_vocabulario_trg | BEFORE INSERT OR UPDATE OF STATUS | `sales` | `sales_status_no_vocabulario` |  |
| set_updated_at | BEFORE UPDATE | `private.progressive_goal_sales` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `available_spins` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `buying_committee` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `cadence_alert_templates` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `cadence_outcome_rules` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `call_metric_benchmarks` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `combo_tracking` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `contact_engagement_score` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `contact_send_time_profile` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `daily_challenge_progress` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `daily_challenges` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `dashboard_layouts` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `external_seller_map` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `follow_up_settings` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `geo_blocked_regions` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `icp_parameters` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `league_members` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `monthly_sales_summary` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `objection_library` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `orders` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `pipelines` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `progressive_goals` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `sales_streaks` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `sales_territories` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `salesperson_commission_configs` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `salesperson_custom_field_values` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `salesperson_leagues` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `scheduled_reports` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `sdr_alert_configs` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `sdr_performance_settings` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `semantic_index` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `team_custom_fields` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `territories` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `user_winloss_preferences` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `v4_callback_dead_letters` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `winloss_alert_settings` | `handle_updated_at` |  |
| set_updated_at | BEFORE UPDATE | `workflow_rules` | `handle_updated_at` |  |
| set_updated_at_lead_source_configs | BEFORE UPDATE | `lead_source_configs` | `update_updated_at_column` |  |
| set_updated_at_webhook_allowed_domains | BEFORE UPDATE | `webhook_allowed_domains` | `update_updated_at_column` |  |
| set_updated_at_webhook_dispatch_rate | BEFORE UPDATE | `webhook_dispatch_rate` | `update_updated_at_column` |  |
| tr_auto_add_client_portfolio | AFTER INSERT | `clients` | `auto_add_client_to_portfolio` |  |
| tr_auto_followup_on_sale | AFTER UPDATE | `sales` | `auto_create_sale_followup` |  |
| tr_check_battle_achievements | AFTER UPDATE OF WINNER_ID | `weekly_matchups` | `check_battle_achievements` |  |
| tr_competitor_mention_health | AFTER INSERT OR UPDATE | `competitor_mentions` | `trigger_recalculate_deal_health` |  |
| tr_critical_moment_health | AFTER INSERT OR UPDATE | `call_critical_moments` | `trigger_recalculate_deal_health` |  |
| tr_follow_up_marca_ativacao | BEFORE INSERT OR UPDATE | `follow_up_settings` | `follow_up_marca_ativacao` |  |
| tr_handle_sale_commissions | AFTER INSERT OR UPDATE | `sales` | `handle_sale_commissions` |  |
| tr_handle_stock_on_sale | AFTER UPDATE | `sales` | `handle_stock_management` |  |
| tr_lancar_ajuste_de_xp | AFTER INSERT | `xp_adjustments` | `lancar_ajuste_de_xp` |  |
| tr_maintain_streaks | AFTER INSERT | `activities` | `maintain_sales_streaks` |  |
| tr_manage_stock | BEFORE INSERT OR UPDATE | `sales` | `manage_stock_on_sale` |  |
| tr_mirror_activity_to_account | AFTER INSERT | `activities` | `mirror_activity_to_account` |  |
| tr_notify_battle_victory | AFTER UPDATE | `sales_battles` | `fn_notify_victory` | `(new.status = 'completed'::text)` |
| tr_notify_sale_victory | AFTER UPDATE | `sales` | `fn_notify_victory` |  |
| tr_performance_update_activities | AFTER INSERT OR UPDATE | `activities` | `handle_performance_update` |  |
| tr_performance_update_sales | AFTER INSERT OR UPDATE | `sales` | `handle_performance_update` |  |
| tr_set_sdr_id | BEFORE INSERT | `sales` | `set_sdr_id_on_insert` |  |
| tr_sync_battle_score_activities | AFTER INSERT OR UPDATE | `activities` | `sync_battle_score` |  |
| tr_sync_battle_score_sales | AFTER INSERT OR UPDATE | `sales` | `sync_battle_score` |  |
| tr_sync_bets_activities | AFTER INSERT OR DELETE OR UPDATE | `activities` | `sync_performance_bets` |  |
| tr_sync_bets_sales | AFTER INSERT OR DELETE OR UPDATE | `sales` | `sync_performance_bets` |  |
| tr_sync_combo_activities | AFTER INSERT | `activities` | `sync_combo_on_activity` |  |
| tr_sync_territory | AFTER INSERT OR DELETE OR UPDATE | `sales` | `sync_territory_ownership` |  |
| tr_sync_total_xp | AFTER INSERT | `xp_history` | `sync_total_xp` |  |
| tr_sync_weekly_xp | AFTER INSERT | `xp_history` | `sync_weekly_xp_from_history` |  |
| tr_template_versioning | BEFORE UPDATE | `follow_up_settings` | `handle_template_versioning` |  |
| tr_update_product_stock | AFTER INSERT OR UPDATE | `sales` | `update_product_stock` |  |
| tr_victory_sale | AFTER UPDATE | `sales` | `auto_victory_post` |  |
| trg_ab_tests_updated_at | BEFORE UPDATE | `ab_tests` | `update_updated_at_column` |  |
| trg_account_contacts_updated_at | BEFORE UPDATE | `account_contacts` | `update_updated_at_column` |  |
| trg_accounts_updated_at | BEFORE UPDATE | `accounts` | `update_updated_at_column` |  |
| trg_activities_auto_pause | AFTER INSERT | `activities` | `trg_activities_auto_pause_sequences` |  |
| trg_ai_agent_runs_updated_at | BEFORE UPDATE | `ai_agent_runs` | `update_updated_at_column` |  |
| trg_ai_narrative_cache_updated_at | BEFORE UPDATE | `ai_narrative_cache` | `update_updated_at_column` |  |
| trg_alteracao_pedido_prazo | BEFORE INSERT | `alteracao_pedido` | `tg_alteracao_pedido_prazo` |  |
| trg_app_config_updated_at | BEFORE UPDATE | `app_config` | `update_updated_at_column` |  |
| trg_asset_view_increment | AFTER INSERT | `asset_usage_logs` | `increment_asset_view_count` |  |
| trg_audit_user_roles | AFTER INSERT OR DELETE OR UPDATE | `user_roles` | `audit_user_roles_change` |  |
| trg_auto_assign_lead_on_sale | AFTER INSERT | `sales` | `tg_auto_assign_lead_on_sale` |  |
| trg_auto_coaching_after_summary | AFTER INSERT OR UPDATE OF SUMMARIZED_AT | `call_recordings` | `trigger_auto_coaching_on_recording` |  |
| trg_auto_create_commission | AFTER INSERT OR UPDATE OF STATUS | `sales` | `auto_create_commission` |  |
| trg_auto_enroll_on_sale | AFTER INSERT OR UPDATE OF STATUS | `sales` | `auto_enroll_in_cadence` |  |
| trg_auto_enroll_quote_cadence | AFTER INSERT OR UPDATE OF STATUS | `quotes` | `auto_enroll_quote_cadence` |  |
| trg_auto_forecast_category | BEFORE INSERT OR UPDATE OF STATUS | `sales` | `auto_set_forecast_category` |  |
| trg_auto_link_sale_to_account | BEFORE INSERT OR UPDATE OF CLIENT_NAME | `sales` | `auto_link_sale_to_account` |  |
| trg_auto_pause_cadence_on_response | AFTER INSERT | `channel_interactions` | `auto_pause_cadence_on_response` |  |
| trg_auto_task_queue_settings_updated_at | BEFORE UPDATE | `auto_task_queue_settings` | `update_updated_at_column` |  |
| trg_automation_workflows_updated_at | BEFORE UPDATE | `automation_workflows` | `update_updated_at_column` |  |
| trg_award_sale_xp | AFTER INSERT OR UPDATE OF STATUS | `sales` | `trg_award_sale_xp` |  |
| trg_award_xp_on_quote_approved_via_cadence | AFTER UPDATE | `quotes` | `award_xp_on_quote_approved_via_cadence` |  |
| trg_award_xp_on_quote_cadence_task_complete | AFTER UPDATE | `cadence_tasks` | `award_xp_on_quote_cadence_task_complete` |  |
| trg_badges_atividade | AFTER INSERT | `activities` | `trg_badges_atividade` | `(new.salesperson_id IS NOT NULL)` |
| trg_badges_liga | AFTER UPDATE OF LEAGUE_ID | `league_members` | `trg_badges_liga` | `(old.league_id IS DISTINCT FROM new.league_id)` |
| trg_badges_missao | AFTER INSERT OR UPDATE OF COMPLETED_AT | `daily_challenge_progress` | `trg_badges_missao` | `(new.completed_at IS NOT NULL)` |
| trg_badges_reacao | AFTER INSERT | `feed_reactions` | `trg_badges_reacao` |  |
| trg_badges_roleta | AFTER INSERT | `prize_wheel_spins` | `trg_badges_roleta` |  |
| trg_bcm_updated_at | BEFORE UPDATE | `buying_committee_members` | `update_updated_at_column` |  |
| trg_bloquear_giro_direto | BEFORE INSERT | `prize_wheel_spins` | `bloquear_giro_direto` |  |
| trg_cadence_steps_nova_versao | AFTER INSERT OR DELETE OR UPDATE | `cadence_steps` | `incrementar_versao_cadencia_por_passo` |  |
| trg_cadence_versions_append_only | BEFORE DELETE OR UPDATE | `cadence_versions` | `bloquear_mudanca_historico_cadencia` |  |
| trg_cadences_incrementa_versao | BEFORE UPDATE | `cadences` | `incrementar_versao_cadencia` |  |
| trg_cadences_registra_versao | AFTER INSERT OR UPDATE | `cadences` | `registrar_versao_cadencia` |  |
| trg_cadences_sem_exclusao | BEFORE DELETE | `cadences` | `recusar_exclusao_cadencia` |  |
| trg_campaign_health_alerts_updated | BEFORE UPDATE | `campaign_health_alerts` | `update_updated_at_column` |  |
| trg_ccm_updated_at | BEFORE UPDATE | `call_critical_moments` | `update_updated_at_column` |  |
| trg_champions_falha_republicada_entrega | AFTER UPDATE OF REPUBLICADO_EM | `evento_publicacao_falha` | `champions_falha_republicada_entrega` |  |
| trg_channel_credentials_limpa_segredos | AFTER DELETE | `channel_credentials` | `channel_credentials_limpa_segredos` |  |
| trg_channel_credentials_updated_at | BEFORE UPDATE | `channel_credentials` | `update_updated_at_column` |  |
| trg_churn_alert_settings_updated_at | BEFORE UPDATE | `churn_alert_settings` | `update_updated_at_column` |  |
| trg_client_churn_alerts_state_updated_at | BEFORE UPDATE | `client_churn_alerts_state` | `update_updated_at_column` |  |
| trg_coaching_actions_updated_at | BEFORE UPDATE | `coaching_actions` | `update_updated_at_column` |  |
| trg_comercial_avaliacao_append_only | BEFORE DELETE OR UPDATE | `comercial_politica_avaliacao` | `bloquear_mudanca_avaliacao_comercial` |  |
| trg_comercial_excecao_carimba_decisor | BEFORE INSERT OR UPDATE | `comercial_excecao` | `carimbar_decisor_excecao` |  |
| trg_comercial_excecao_historico | AFTER DELETE OR UPDATE | `comercial_excecao` | `registrar_historico_excecao` |  |
| trg_comercial_excecao_historico_append_only | BEFORE DELETE OR UPDATE | `comercial_excecao_historico` | `recusar_edicao_historico_excecao` |  |
| trg_comercial_excecao_minimo_avisa | AFTER INSERT OR UPDATE OF DECISAO | `comercial_excecao` | `tg_excecao_pedido_minimo_avisa` | `(new.tipo = 'pedido_minimo'::text)` |
| trg_comercial_excecao_minimo_confere | BEFORE INSERT OR UPDATE | `comercial_excecao` | `tg_excecao_pedido_minimo_confere` |  |
| trg_comercial_pico_sem_exclusao | BEFORE DELETE | `comercial_periodo_pico` | `recusar_exclusao_regra_comercial` |  |
| trg_comercial_politica_sem_exclusao | BEFORE DELETE | `comercial_politica` | `recusar_exclusao_regra_comercial` |  |
| trg_comercial_versao_imutavel | BEFORE UPDATE | `comercial_politica_versao` | `bloquear_mudanca_versao_publicada` |  |
| trg_comercial_versao_sem_exclusao | BEFORE DELETE | `comercial_politica_versao` | `recusar_exclusao_regra_comercial` |  |
| trg_competitors_registry_updated_at | BEFORE UPDATE | `competitors_registry` | `update_updated_at_column` |  |
| trg_confere_minimo_na_confirmacao | BEFORE INSERT OR UPDATE OF STATUS | `orders` | `tg_orders_pedido_minimo` |  |
| trg_convert_quote_to_order | AFTER INSERT OR UPDATE OF STATUS | `quotes` | `convert_quote_to_order` |  |
| trg_credit_enqueue_from_order | AFTER INSERT | `orders` | `tg_credit_enqueue_from_order` |  |
| trg_credit_outbox_vendedor | BEFORE INSERT | `credit_outbox` | `tg_fila_vendedor_e_teste` |  |
| trg_data_retention_policies_updated_at | BEFORE UPDATE | `data_retention_policies` | `update_updated_at_column` |  |
| trg_data_subject_requests_guard_payload | BEFORE INSERT OR UPDATE OF PAYLOAD | `data_subject_requests` | `data_subject_requests_guard_payload` |  |
| trg_deal_health_scores_updated | BEFORE UPDATE | `deal_health_scores` | `update_updated_at_column` |  |
| trg_deal_stage_history | AFTER INSERT OR UPDATE OF STATUS | `sales` | `trg_deal_stage_history` |  |
| trg_designs_inbound_updated_at | BEFORE UPDATE | `designs_inbound` | `set_designs_inbound_updated_at` |  |
| trg_dialer_queues_updated | BEFORE UPDATE | `dialer_queues` | `update_updated_at_column` |  |
| trg_dvp_updated_at | BEFORE UPDATE | `deal_velocity_predictions` | `update_updated_at_column` |  |
| trg_email_bulk_drafts_recovery | BEFORE UPDATE | `email_bulk_drafts` | `track_bulk_draft_recovery` |  |
| trg_email_bulk_drafts_updated | BEFORE UPDATE | `email_bulk_drafts` | `update_updated_at_column` |  |
| trg_email_bulk_jobs_updated | BEFORE UPDATE | `email_bulk_jobs` | `update_updated_at_column` |  |
| trg_email_tracking_to_cadence_intent | AFTER INSERT | `email_tracking_events` | `trg_process_email_tracking_event` |  |
| trg_enforce_status_transition | BEFORE UPDATE OF STATUS | `commissions` | `enforce_status_transition` |  |
| trg_enforce_status_transition | BEFORE UPDATE OF STATUS | `sales` | `enforce_status_transition` |  |
| trg_enqueue_v4_callback | AFTER UPDATE OF STATUS | `quotes` | `enqueue_v4_callback` |  |
| trg_estorno_comissao_no_cancelamento | AFTER UPDATE OF STATUS | `orders` | `tg_estorno_comissao_no_cancelamento` |  |
| trg_evento_destinos_ligado | AFTER INSERT OR UPDATE OF ATIVO | `evento_destinos` | `tg_evento_destinos_ligado` |  |
| trg_evento_inbox_processar | AFTER INSERT | `evento_inbox` | `evento_inbox_ao_receber` |  |
| trg_exp_opps_uat | BEFORE UPDATE | `expansion_opportunities` | `update_updated_at_column` |  |
| trg_exp_playbooks_uat | BEFORE UPDATE | `expansion_playbooks` | `update_updated_at_column` |  |
| trg_fixar_data_atividade | BEFORE INSERT OR UPDATE OF CREATED_AT | `activities` | `fixar_data_atividade` |  |
| trg_forecast_cache_invalidate | AFTER UPDATE | `revenue_forecasts` | `trg_invalidate_forecast_narrative_cache` |  |
| trg_generate_cadence_tasks | AFTER INSERT | `prospect_cadences` | `generate_cadence_tasks` |  |
| trg_geo_access_logs_updated_at | BEFORE UPDATE | `geo_access_logs` | `update_updated_at_column` |  |
| trg_icp_parameters_recalcula | AFTER INSERT OR UPDATE | `icp_parameters` | `fn_icp_recalcular_por_parametros` |  |
| trg_inbox_erro_de_pedido | AFTER INSERT | `evento_inbox_erros` | `tg_inbox_erro_de_pedido` |  |
| trg_integration_autotest_settings_updated | BEFORE UPDATE | `integration_autotest_settings` | `update_updated_at_column` |  |
| trg_integration_connections_updated | BEFORE UPDATE | `integration_connections` | `update_updated_at_column` |  |
| trg_integration_logs_updated_at | BEFORE UPDATE | `integration_logs` | `update_updated_at_column` |  |
| trg_integration_secret_refs_updated_at | BEFORE UPDATE | `integration_secret_refs` | `update_updated_at_column` |  |
| trg_internal_secrets_updated_at | BEFORE UPDATE | `_internal_secrets` | `update_updated_at_column` |  |
| trg_lead_routing_rules_updated | BEFORE UPDATE | `lead_routing_rules` | `update_updated_at_column` |  |
| trg_lead_score_explanations_updated | BEFORE UPDATE | `lead_score_explanations` | `update_updated_at_column` |  |
| trg_lead_scores_history | AFTER INSERT OR UPDATE OF SCORE | `lead_scores` | `record_lead_score_history` |  |
| trg_log_order_creation | AFTER INSERT | `orders` | `log_order_creation` |  |
| trg_log_order_status_change | BEFORE UPDATE OF STATUS | `orders` | `log_order_status_change` |  |
| trg_normalize_quotes_inbound | BEFORE INSERT OR UPDATE | `quotes_inbound` | `fn_normalize_quotes_inbound` |  |
| trg_notify_bonus_paid | AFTER INSERT OR UPDATE OF STATUS | `commission_bonus_awards` | `notify_salesperson_on_bonus_paid` | `(new.status = 'paid'::text)` |
| trg_notify_critical_moment | AFTER INSERT | `call_critical_moments` | `notify_critical_moment_created` |  |
| trg_notify_critical_winloss | AFTER INSERT | `win_loss_patterns` | `notify_critical_winloss_pattern` |  |
| trg_onb_journeys_uat | BEFORE UPDATE | `onboarding_journeys` | `update_updated_at_column` |  |
| trg_order_items_guarda_formalizado | BEFORE INSERT OR DELETE OR UPDATE | `order_items` | `tg_order_items_guarda_formalizado` |  |
| trg_order_items_linha_do_gifts | BEFORE INSERT | `order_items` | `tg_order_items_linha_do_gifts` |  |
| trg_order_items_setores | BEFORE INSERT | `order_items` | `tg_order_items_setores` |  |
| trg_order_items_sku_gifts | BEFORE INSERT | `order_items` | `tg_order_items_sku_gifts` |  |
| trg_order_marca_primeira_venda | BEFORE INSERT | `orders` | `tg_order_marca_primeira_venda` |  |
| trg_outbound_messages_updated_at | BEFORE UPDATE | `outbound_messages` | `update_updated_at_column` |  |
| trg_outbox_entregas_guarda | BEFORE INSERT | `outbox_entregas` | `tg_outbox_entregas_guarda` |  |
| trg_pa_nudges_protect | BEFORE UPDATE | `personal_assistant_nudges` | `protect_pa_nudge_content` |  |
| trg_pa_nudges_updated_at | BEFORE UPDATE | `personal_assistant_nudges` | `update_updated_at_column` |  |
| trg_pab_updated_at | BEFORE UPDATE | `personal_assistant_briefings` | `update_updated_at_column` |  |
| trg_pedido_teste_saida_sem_truncate | BEFORE TRUNCATE | `private.pedido_teste_saida` | `tg_pedido_teste_saida_so_fecha` |  |
| trg_pedido_teste_saida_so_fecha | BEFORE DELETE OR UPDATE | `private.pedido_teste_saida` | `tg_pedido_teste_saida_so_fecha` |  |
| trg_price_protection_rules_updated_at | BEFORE UPDATE | `price_protection_rules` | `update_updated_at_column` |  |
| trg_pricing_rules_updated_at | BEFORE UPDATE | `pricing_rules` | `update_updated_at_column` |  |
| trg_product_stock_log_sync_stock | AFTER INSERT | `product_stock_log` | `sync_product_stock_from_log` |  |
| trg_provisao_comissao_na_formalizacao | AFTER INSERT OR UPDATE OF STATUS | `orders` | `tg_provisao_comissao_na_formalizacao` |  |
| trg_publica_status_do_pedido | AFTER INSERT OR UPDATE OF STATUS | `orders` | `tg_publica_status_do_pedido` |  |
| trg_qbr_schedule_uat | BEFORE UPDATE | `qbr_schedule` | `update_updated_at_column` |  |
| trg_quote_approval_evidence_before_insert | BEFORE INSERT | `quote_client_approval_evidence` | `tg_quote_approval_evidence_before_insert` |  |
| trg_quote_items_sku_gifts | BEFORE INSERT | `quote_items` | `tg_quote_items_sku_gifts` |  |
| trg_quotes_a_mudanca_segura_o_vencimento | BEFORE UPDATE OF STATUS | `quotes` | `tg_mudanca_segura_o_vencimento` |  |
| trg_quotes_guard_client_approval | BEFORE INSERT OR UPDATE OF STATUS | `quotes` | `tg_quotes_guard_client_approval` |  |
| trg_quotes_inbound_ordering_guard | BEFORE INSERT OR UPDATE | `quotes_inbound` | `fn_quotes_inbound_ordering_guard` |  |
| trg_quotes_inbound_updated_at | BEFORE UPDATE | `quotes_inbound` | `set_quotes_inbound_updated_at` |  |
| trg_quotes_propaga_data_evento | AFTER UPDATE OF DATA_EVENTO | `quotes` | `tg_quotes_propaga_data_evento` |  |
| trg_race_cars_guard_counters | BEFORE INSERT OR UPDATE | `race_cars` | `race_cars_guard_counters` |  |
| trg_race_cars_updated | BEFORE UPDATE | `race_cars` | `update_updated_at_column` |  |
| trg_race_seasons_updated | BEFORE UPDATE | `race_seasons` | `update_updated_at_column` |  |
| trg_race_user_preferences_updated_at | BEFORE UPDATE | `race_user_preferences` | `update_updated_at_column` |  |
| trg_rate_limit_logs_updated_at | BEFORE UPDATE | `rate_limit_logs` | `update_updated_at_column` |  |
| trg_recompute_engagement_on_signal | AFTER INSERT OR UPDATE | `contact_send_time_profile` | `trg_recompute_engagement` |  |
| trg_record_sale_stage_transition | AFTER INSERT OR UPDATE OF STATUS | `sales` | `record_sale_stage_transition` |  |
| trg_recording_generate_coaching | AFTER INSERT OR UPDATE OF TRANSCRIPT | `call_recordings` | `trg_recording_generate_coaching` |  |
| trg_refresh_ranking_apos_venda | AFTER INSERT OR DELETE OR UPDATE | `sales` | `refresh_ranking_after_sales_change` |  |
| trg_renewals_uat | BEFORE UPDATE | `renewals` | `update_updated_at_column` |  |
| trg_sales_marca_a_comissao | AFTER UPDATE | `sales` | `tg_sales_marca_a_comissao` | `(old.eh_teste IS DISTINCT FROM new.eh_teste)` |
| trg_sales_motivo_de_perda_da_lista | BEFORE INSERT OR UPDATE OF LOSS_REASON | `sales` | `tg_sales_motivo_de_perda_da_lista` |  |
| trg_sales_outbox_updated_at | BEFORE UPDATE | `sales_outbox` | `tg_sales_outbox_touch_updated_at` |  |
| trg_sales_outbox_vendedor | BEFORE INSERT | `sales_outbox` | `tg_fila_vendedor_e_teste` |  |
| trg_sales_stamp_closed_at | BEFORE INSERT OR UPDATE OF STATUS | `sales` | `trg_sales_stamp_closed_at` |  |
| trg_sea_updated_at | BEFORE UPDATE | `sales_enablement_assets` | `update_updated_at_column` |  |
| trg_seq_enrollments_updated_at | BEFORE UPDATE | `sequence_enrollments` | `update_updated_at_column` |  |
| trg_sequences_updated | BEFORE UPDATE | `sequences` | `update_updated_at_column` |  |
| trg_sla_policies_updated | BEFORE UPDATE | `sla_policies` | `update_updated_at_column` |  |
| trg_sla_violations_updated | BEFORE UPDATE | `sla_violations` | `update_updated_at_column` |  |
| trg_snapshot_committee_coverage | AFTER INSERT OR UPDATE | `deal_committee_coverage` | `snapshot_committee_coverage` |  |
| trg_snapshot_engagement_score | AFTER INSERT OR UPDATE | `email_engagement_scores` | `snapshot_engagement_score` |  |
| trg_squads_updated_at | BEFORE UPDATE | `squads` | `update_updated_at_column` |  |
| trg_stage_inactivity_rules_updated | BEFORE UPDATE | `stage_inactivity_rules` | `update_updated_at_column` |  |
| trg_stage_probabilities_updated_at | BEFORE UPDATE | `stage_probabilities` | `update_updated_at_column` |  |
| trg_supply_enqueue_from_order_item | AFTER INSERT | `order_items` | `tg_supply_enqueue_from_order_item` |  |
| trg_supply_outbox_personalizacao | BEFORE INSERT | `supply_outbox` | `tg_supply_outbox_personalizacao` |  |
| trg_supply_outbox_produto_sku | BEFORE INSERT | `supply_outbox` | `tg_supply_outbox_produto_sku` |  |
| trg_supply_outbox_vendedor | BEFORE INSERT | `supply_outbox` | `tg_fila_vendedor_e_teste` |  |
| trg_supply_outbox_vinculo_singu | BEFORE INSERT | `supply_outbox` | `tg_supply_outbox_vinculo_singu` |  |
| trg_support_tickets_uat | BEFORE UPDATE | `support_tickets` | `update_updated_at_column` |  |
| trg_svb_updated_at | BEFORE UPDATE | `stage_velocity_baselines` | `update_updated_at_column` |  |
| trg_task_assignments_updated | BEFORE UPDATE | `task_assignments` | `update_updated_at_column` |  |
| trg_task_catalog_updated | BEFORE UPDATE | `task_catalog` | `update_updated_at_column` |  |
| trg_trava_percentual_comissao_fechada | BEFORE UPDATE | `commissions` | `fn_trava_percentual_comissao_fechada` |  |
| trg_ultrapassagem_ranking_ins | AFTER INSERT | `sales` | `notify_rank_overtake` |  |
| trg_ultrapassagem_ranking_upd | AFTER UPDATE | `sales` | `notify_rank_overtake` |  |
| trg_v4_callback_alert_settings_updated_at | BEFORE UPDATE | `v4_callback_alert_settings` | `update_updated_at_column` |  |
| trg_webhook_outbox_from_approval | AFTER INSERT OR UPDATE OF STATUS | `approval_requests` | `tg_webhook_outbox_from_approval` |  |
| trg_webhook_outbox_from_client | AFTER INSERT | `clients` | `tg_webhook_outbox_from_client` |  |
| trg_webhook_outbox_from_quote_approval | AFTER UPDATE OF STATUS | `quotes` | `tg_webhook_outbox_from_quote_approval` |  |
| trg_webhook_outbox_from_sale | AFTER INSERT OR UPDATE | `sales` | `tg_webhook_outbox_from_sale` |  |
| trg_webhook_outbox_from_task | AFTER UPDATE OF STATUS | `tasks` | `tg_webhook_outbox_from_task` |  |
| trg_webhook_outbox_updated_at | BEFORE UPDATE | `webhook_outbox` | `tg_webhook_outbox_touch_updated_at` |  |
| trg_website_visitor_log_consent | BEFORE INSERT | `website_visitor_logs` | `fn_website_visitor_log_consent` |  |
| trg_winloss_enqueue_from_sale | AFTER INSERT OR UPDATE OF STATUS | `sales` | `tg_winloss_enqueue_from_sale` | `(NOT new.eh_teste)` |
| trg_winloss_outbox_updated_at | BEFORE UPDATE | `winloss_webhook_outbox` | `tg_winloss_outbox_touch_updated_at` |  |
| trig_update_icp_score | BEFORE INSERT OR UPDATE | `icp_data` | `fn_calculate_icp_score` |  |
| trigger_record_price_history | AFTER UPDATE | `supplier_products` | `record_price_history` |  |
| trigger_single_default_filter | BEFORE INSERT OR UPDATE OF IS_DEFAULT | `saved_filters` | `ensure_single_default_filter` | `(new.is_default = true)` |
| update_ab_tests_updated_at | BEFORE UPDATE | `cadence_ab_tests` | `update_updated_at_column` |  |
| update_account_plans_updated_at | BEFORE UPDATE | `account_plans` | `update_updated_at_column` |  |
| update_activity_goals_updated_at | BEFORE UPDATE | `activity_goals` | `update_updated_at_column` |  |
| update_agenda_events_updated_at | BEFORE UPDATE | `agenda_events` | `update_updated_at_column` |  |
| update_approval_requests_updated_at | BEFORE UPDATE | `approval_requests` | `update_updated_at_column` |  |
| update_approval_workflows_updated_at | BEFORE UPDATE | `approval_workflows` | `update_updated_at_column` |  |
| update_bets_on_activity | AFTER INSERT OR UPDATE | `activities` | `trigger_update_performance_bets` |  |
| update_bets_on_sale | AFTER INSERT OR UPDATE | `sales` | `trigger_update_performance_bets` |  |
| update_blocked_ips_updated_at | BEFORE UPDATE | `blocked_ips` | `update_updated_at_column` |  |
| update_cadence_funnel_rules_updated_at | BEFORE UPDATE | `cadence_funnel_rules` | `update_updated_at_column` |  |
| … +80 linhas — lista completa em `context.json` | | | | |

Erros lançados por funções SQL (`RAISE EXCEPTION` = regra de negócio no banco):

| Função | Mensagem | Origem |
|---|---|---|
| `acesso_pode` | acesso_pode_sem_entidade_ou_acao | `supabase/promo-tarefas/promo_acessos_modelo.sql` |
| `acesso_pode` | acesso_pode_escopo_invalido: % | `supabase/promo-tarefas/promo_acessos_modelo.sql` |
| `acesso_auditar` | auditoria_sem_entidade_ou_acao | `supabase/promo-tarefas/promo_acessos_modelo.sql` |
| `tarefas_prazo_horas_uteis` | prazo_horas_uteis_longe_demais: % horas | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_horas_uteis_entre` | horas_uteis_entre_longe_demais: % a % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_proximo_dia_util` | sem_dia_util_em_10_anos: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_ultimo_dia_util_ate` | sem_dia_util_em_10_anos: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_andar_dias_uteis` | dias_uteis_fora_da_faixa: % (sentido %) | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_andar_dias_uteis` | sem_dia_util_em_30_anos: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_dias_uteis_entre` | dias_uteis_entre_longe_demais: % a % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_somar_horas_uteis` | horas_uteis_fora_da_faixa: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_somar_horas_uteis` | janela_invalida: % a % (%) | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_somar_horas_uteis` | horas_uteis_longe_demais: % horas | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_ajustar_para_janela` | janela_invalida: % a % (%) | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_antes_de_gravar` | tarefa % só conclui pelo evento % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_antes_de_gravar` | prazo da tarefa % so muda por quem criou ou pelo chefe do responsavel | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_checklist` | tarefa % tem item obrigatório pendente no checklist | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_fechamento` | tarefa % só cancela com motivo | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_fechamento` | motivo "%" não está na lista do quadro | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_fechamento` | tarefa % só conclui com o resultado escrito | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_coluna` | coluna % nao pertence ao quadro % ou tem status diferente de % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_coluna` | coluna % (%) cheia: % de % cartoes | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_coluna` | responsavel % ja tem % de % cartoes em andamento no quadro % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_varrer_atrasos` | varrer_atrasos_sem_data | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_colaborador` | colaborador_sem_id | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_ferias` | ferias_sem_id_ou_colaborador | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_ferias` | ferias_sem_periodo | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_acesso` | acesso_sem_colaborador_sistema_ou_perfil | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_carteira` | carteira_sem_empresa | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_avaliar_folha` | operador de condição desconhecido: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | evento sem evento_id ou tipo | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | calendario_feriado_sem_data | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | calendario_feriado_alterado_sem_id | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | tarefa_solicitada_incompleta | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | sem permissão na tarefa % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | tarefa % está fechada | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | minutos fora de 1..1440 | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | ação % desconhecida | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_antes_de_gravar` | coluna % não é do quadro % do robô | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | coluna % não existe ou está desligada | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | modelo de aviso % não aprovado | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | kit de eventos ausente: aviso não sai | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | kit de eventos ausente: pedido a % não sai | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | ação de robô desconhecida: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_regras_semear` | sistema_sem_regra_na_semente: % | `supabase/promo-tarefas/promo_tarefas_regras_semente.sql` |
| `tarefas_regras_ligar` | chaves_obrigatorias | `supabase/promo-tarefas/promo_tarefas_regras_semente.sql` |
| `acesso_tratar_evento` | origem_nao_e_dono: % nao publica % | `supabase/schema.sql` |
| `acesso_tratar_evento` | acesso_incompleto: faltam ids.dp_colaborador_id ou dados.vigencia.inicio | `supabase/schema.sql` |
| `bloquear_giro_direto` | Giro da roleta so pode ser registrado pelo proprio giro | `supabase/schema.sql` |
| `champions_outbox_enfileirar_sem_entrega` | limite_invalido | `supabase/schema.sql` |
| `champions_outbox_enfileirar_sem_entrega` | [DESDE_OBRIGATORIO] Diga a partir de quando. | `supabase/schema.sql` |
| `cliente_respondeu_tratar` | origem_nao_e_dono: % nao publica % | `supabase/schema.sql` |
| `dp_tratar_evento` | origem_nao_e_dono: % nao publica % | `supabase/schema.sql` |
| `dp_tratar_evento` | evento_sem_colaborador: ids.dp_colaborador_id ausente | `supabase/schema.sql` |
| `dp_tratar_evento` | percentual_incompleto: faltam percentual e vigencia_inicio, ou a data do fim | `supabase/schema.sql` |
| `dp_tratar_evento` | encerramento_sem_regra: o aviso nao diz qual regra termina | `supabase/schema.sql` |
| `guard_activity_soft_delete` | Somente admin ou gestor pode restaurar uma atividade excluída | `supabase/schema.sql` |
| `guard_follow_up_audit_log_update` | Log de auditoria de follow-up: só status e retry_count podem ser alterados | `supabase/schema.sql` |
| `orders_exige_sinal_e_modo_fiscal` | [PEDIDO_SEM_SINAL_PAGO] O sinal de % ainda nao foi confirmado pelo Financeiro; o pedido nao vai para producao. | `supabase/schema.sql` |
| `orders_exige_sinal_e_modo_fiscal` | [PEDIDO_SEM_MODO_FISCAL] O Financeiro ainda nao decidiu o modo fiscal do pedido %; ele nao vai para producao. | `supabase/schema.sql` |
| `orders_exige_sinal_e_modo_fiscal` | [PEDIDO_COM_MODO_FISCAL_A_CONFERIR] O modo fiscal do pedido % (%) ainda esta a conferir; ele nao vai para producao. | `supabase/schema.sql` |
| `pedido_envio_parcial_conferir` | [PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado. | `supabase/schema.sql` |
| `pedido_envio_parcial_conferir` | [PEDIDO_FORA_DE_FASE] Envio parcial so em pedido formalizado e ainda nao despachado. | `supabase/schema.sql` |
| `pedido_envio_parcial_conferir` | [ITENS_INVALIDOS] Informe ao menos um item. | `supabase/schema.sql` |
| `pedido_envio_parcial_conferir` | [ITENS_INVALIDOS] Item repetido, de outro pedido ou com quantidade invalida. | `supabase/schema.sql` |
| `pedido_envio_parcial_conferir` | [QUANTIDADE_MAIOR_QUE_O_SALDO] % tem saldo de % para envio. | `supabase/schema.sql` |
| `pedido_envio_parcial_conferir` | [NAO_E_PARCIAL] Isto e tudo o que falta enviar: nao precisa de autorizacao de envio parcial. | `supabase/schema.sql` |
| `pedido_teste_abrir_saida` | [PRAZO_INVALIDO] De 1 a 24 horas. | `supabase/schema.sql` |
| `pedido_teste_abrir_saida` | [PEDIDO_NAO_ENCONTRADO] % | `supabase/schema.sql` |
| `pedido_teste_abrir_saida` | [NAO_E_TESTE] O pedido % nao esta marcado como teste. | `supabase/schema.sql` |
| `pedido_teste_abrir_saida` | [JA_FOI_ABERTO] O pedido % ja teve a sua saida. Use outro. | `supabase/schema.sql` |
| `pedido_teste_abrir_saida` | [JA_HA_UM_ABERTO] Feche a saida que esta aberta antes de abrir outra. | `supabase/schema.sql` |
| `pedido_tratar_retorno` | origem_nao_e_dono: % nao publica % | `supabase/schema.sql` |
| `pedido_tratar_retorno` | % | `supabase/schema.sql` |
| `pedido_tratar_retorno` | % | `supabase/schema.sql` |
| `singu_contato_alterado` | evento_ausente | `supabase/schema.sql` |
| `singu_contato_alterado` | singu_empresa_ausente: o aviso de contato nao trouxe a empresa | `supabase/schema.sql` |
| `singu_tratar_evento` | evento_ausente | `supabase/schema.sql` |
| `singu_tratar_evento` | singu_empresa_ausente: o aviso % nao trouxe ids.singu_empresa_id | `supabase/schema.sql` |
| `singu_tratar_evento` | singu_alterado_em_invalido | `supabase/schema.sql` |
| `singu_tratar_evento` | singu_alterado_em_ausente: o aviso % precisa de alterado_em | `supabase/schema.sql` |
| `singu_tratar_evento` | singu_responsavel_invalido: responsavel_id nao e identificador | `supabase/schema.sql` |
| `tg_commissions_de_teste` | Comissão de teste não é aprovada nem paga. | `supabase/schema.sql` |
| `tg_order_items_guarda_formalizado` | [PEDIDO_FORMALIZADO] Item de pedido formalizado so muda por alteracao aprovada pelas quatro areas e pelo cliente. | `supabase/schema.sql` |
| `tg_order_items_valor` | [ITEM_SEM_VALOR] O item % esta sem valor. Confirme o preco, ou peca a gestao para marcar como cortesia. | `supabase/schema.sql` |
| `tg_orders_guarda_formalizado` | [CANCELA_COM_REGISTRO] Pedido só é cancelado pelo pedido de cancelamento, com motivo e registro. | `supabase/schema.sql` |
| `tg_orders_guarda_formalizado` | [PEDIDO_FORMALIZADO] Pedido formalizado so muda por alteracao aprovada pelas quatro areas e pelo cliente. | `supabase/schema.sql` |
| `tg_pedido_teste_saida_so_fecha` | [REGISTRO_FIXO] A saida de um pedido de teste so pode ser fechada, nunca alterada ou apagada. | `supabase/schema.sql` |
| `tg_quotes_item_sem_valor` | [CORTESIA_SO_GESTAO] So a gestao marca um item como cortesia. | `supabase/schema.sql` |
| `tg_quotes_item_sem_valor` | [CONFIRMACAO_SO_GESTAO] So Compras, pelo Gifts, ou a gestao confirma o valor de um item. | `supabase/schema.sql` |
| `tg_quotes_item_sem_valor` | [PROVA_DE_OUTRA_VERSAO] O orcamento mudou depois deste e-mail. Anexe a nova aprovacao do cliente. | `supabase/schema.sql` |
| `tg_quotes_moeda_da_integracao` | [MOEDA_DA_INTEGRACAO] O orcamento e feito em reais. Outra moeda so chega pela integracao. | `supabase/schema.sql` |
| `tg_quotes_motivo_de_perda_da_lista` | [MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista para rejeitar o orcamento. | `supabase/schema.sql` |
| `tg_quotes_validade_da_proposta` | [VALIDADE_ACIMA_DO_MAXIMO] A proposta vale no maximo % dias corridos (ate %). | `supabase/schema.sql` |
| `tg_sales_motivo_de_perda_da_lista` | [MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista de perda. | `supabase/schema.sql` |
| `add_league_weekly_xp` | Not authorized | `supabase/schema.sql` |
| `add_league_weekly_xp` | Invalid XP amount | `supabase/schema.sql` |
| `admin_edge_cron_status` | forbidden | `supabase/schema.sql` |
| `admin_get_cron_job_stats` | FORBIDDEN | `supabase/schema.sql` |
| `admin_marca_de_teste_clientes` | [SO_ADMINISTRADOR] Só o administrador vê os clientes de teste. | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [NOT_AUTHENTICATED] Sessão inválida ou expirada | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [SO_ADMINISTRADOR] Só o administrador muda a marca de teste. | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [MARCA_INVALIDA] Diga se o cliente é de teste ou de verdade. | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [MOTIVO_INVALIDO] Escreva o motivo, de 10 a 500 letras. | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [CLIENTE_NAO_ENCONTRADO] Cliente não encontrado. | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | % | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [NAO_FOI_TIRADA] Só volta a ser de teste o cliente que teve a marca tirada aqui. | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [COMISSAO_FECHADA] Já há comissão deste cliente aprovada ou paga. Resolva a comissão antes de devolver a marca. | `supabase/schema.sql` |
| `admin_marca_de_teste_definir` | [PEDIDO_ENVIADO] Outro setor já foi avisado de um pedido deste cliente. A marca não pode mais voltar. | `supabase/schema.sql` |
| `admin_marca_de_teste_historico` | [SO_ADMINISTRADOR] Só o administrador vê este histórico. | `supabase/schema.sql` |
| `admin_reset_query_stats` | access denied | `supabase/schema.sql` |
| `admin_reset_query_stats` | falha ao reiniciar as estatisticas de queries: % | `supabase/schema.sql` |
| `admin_settle_performance_bets` | Apenas admin pode liquidar apostas | `supabase/schema.sql` |
| `admin_top_queries` | access denied | `supabase/schema.sql` |
| `alteracao_pedido_aprovador_definir` | not_authorized | `supabase/schema.sql` |
| `alteracao_pedido_aprovador_definir` | [AREA_INVALIDA] Escolha a area de quem aprova. | `supabase/schema.sql` |
| `alteracao_pedido_aprovador_definir` | [EMAIL_INVALIDO] Confira o e-mail. | `supabase/schema.sql` |
| `alteracao_pedido_aprovadores` | not_authorized | `supabase/schema.sql` |
| `alteracao_pedido_cancelar` | [NAO_CANCELA] So quem pediu ou a gestao comercial cancela, e so antes de valer. | `supabase/schema.sql` |
| `alteracao_pedido_confirmar_cliente` | not_authenticated | `supabase/schema.sql` |
| `alteracao_pedido_confirmar_cliente` | [ALTERACAO_NAO_ENCONTRADA] Alteracao nao encontrada. | `supabase/schema.sql` |
| `alteracao_pedido_confirmar_cliente` | [FALTA_APROVACAO_INTERNA] A alteracao nao esta aguardando a aprovacao do cliente. | `supabase/schema.sql` |
| `alteracao_pedido_confirmar_cliente` | [PROVA_INVALIDA] O e-mail informado nao e deste pedido. | `supabase/schema.sql` |
| `alteracao_pedido_confirmar_cliente` | [PROVA_ANTIGA] O cliente precisa aprovar a alteracao: anexe o e-mail novo dele. | `supabase/schema.sql` |
| `alteracao_pedido_confirmar_cliente` | [EMAIL_GRATUITO] E-mail gratuito nao formaliza; o coordenador precisa liberar com justificativa. | `supabase/schema.sql` |
| `alteracao_pedido_confirmar_cliente` | [PEDIDO_MUDOU] O pedido mudou ou ja foi despachado desde o pedido de alteracao. Cancele e refaca. | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | not_authenticated | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | not_authorized | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | decisao_invalida | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | [JA_DECIDIDA] Esta alteracao nao esta mais aguardando aprovacao interna. | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | [NAO_DECIDE_A_PROPRIA] Quem pediu a alteracao nao pode aprovar. | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | [PRAZO_VENCIDO] O prazo desta aprovacao passou. Recuse, ou peca que a alteracao seja refeita. | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | [MOTIVO_OBRIGATORIO] Diga por que recusou. | `supabase/schema.sql` |
| `alteracao_pedido_decidir` | [JA_DECIDIU] Esta area ja decidiu, ou voce ja decidiu por outra area: cada aprovacao e de uma pessoa. | `supabase/schema.sql` |
| `alteracao_pedido_listar` | not_authenticated | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | not_authenticated | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [PEDIDO_FORA_DE_FASE] So pedido formalizado e ainda nao despachado passa por alteracao. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [PEDIDO_SEM_ORCAMENTO] Este pedido nao tem orcamento de origem para receber a nova aprovacao do cliente. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [MOTIVO_OBRIGATORIO] Explique por que o pedido precisa mudar. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [ITENS_INVALIDOS] Lista de itens invalida. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [ITENS_INVALIDOS] Item repetido, de outro pedido, ou com quantidade ou preco invalido. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [NADA_MUDOU] Nenhuma mudanca foi informada. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [PEDIDO_VAZIO] Tirar todos os itens e cancelamento, nao alteracao. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [VALOR_INVALIDO] O pedido ficaria com valor negativo. | `supabase/schema.sql` |
| `alteracao_pedido_solicitar` | [JA_EXISTE_ABERTA] Ja ha uma alteracao em andamento neste pedido. | `supabase/schema.sql` |
| `anonymize_data_subject` | forbidden: somente admin/manager ou service_role podem anonimizar titulares | `supabase/schema.sql` |
| `anonymize_data_subject` | pelo menos um identificador do titular é obrigatório (email, subject_id, phone ou ip) | `supabase/schema.sql` |
| `anonymize_jsonb_pii` | forbidden: somente admin/manager ou service_role podem varrer PII em JSONB | `supabase/schema.sql` |
| `anonymize_jsonb_pii` | pelo menos um identificador do titular e obrigatorio (email, subject_id, phone ou ip) | `supabase/schema.sql` |
| `anonymize_jsonb_pii` | sem primary key de coluna unica: update por caminho nao aplicavel | `supabase/schema.sql` |
| `aplicar_decisao_credito` | decisao_invalida | `supabase/schema.sql` |
| `aplicar_modo_fiscal` | modo_fiscal_invalido | `supabase/schema.sql` |
| `append_agent_step` | Run not found | `supabase/schema.sql` |
| `append_agent_step` | Not authorized | `supabase/schema.sql` |
| `approval_request_criar` | not_authenticated | `supabase/schema.sql` |
| `approval_request_criar` | workflow_nao_encontrado: % | `supabase/schema.sql` |
| `approval_request_criar` | workflow_inativo: % | `supabase/schema.sql` |
| `approval_request_criar` | valor_solicitado_obrigatorio | `supabase/schema.sql` |
| `approve_agent_run` | Run not found | `supabase/schema.sql` |
| `approve_agent_run` | Not authorized | `supabase/schema.sql` |
| `arquivar_cadencia` | sem_permissao_para_arquivar_cadencia | `supabase/schema.sql` |
| `arquivar_cadencia` | cadencia_inexistente | `supabase/schema.sql` |
| `arquivar_passo_cadencia` | sem_permissao_para_arquivar_passo_cadencia | `supabase/schema.sql` |
| `arquivar_passo_cadencia` | passo_de_cadencia_inexistente | `supabase/schema.sql` |
| `assign_cadence_variant` | autenticação obrigatória | `supabase/schema.sql` |
| `assign_task_to_squad` | Only admins can assign tasks to squads | `supabase/schema.sql` |
| `auto_assign_lead` | Apenas administradores e gestores podem atribuir leads | `supabase/schema.sql` |
| `auto_assign_lead` | sale_id é obrigatório | `supabase/schema.sql` |
| `auto_assign_lead` | Venda não encontrada | `supabase/schema.sql` |
| `auto_assign_lead` | Venda de teste não é distribuída | `supabase/schema.sql` |
| `auto_assign_lead` | Nenhuma regra ativa é compatível: existe regra com filtro de UF, que o sistema não avalia porque não há UF cadastrada no cliente | `supabase/schema.sql` |
| `auto_assign_lead` | Nenhuma regra ativa é compatível com a venda | `supabase/schema.sql` |
| `auto_assign_lead` | Estratégia de regra não suportada: % | `supabase/schema.sql` |
| `auto_assign_lead` | Nenhum vendedor ativo está disponível para atribuição | `supabase/schema.sql` |
| `auto_assign_lead` | A venda já foi atribuída por outra operação | `supabase/schema.sql` |
| `award_bonus_if_eligible` | not authenticated | `supabase/schema.sql` |
| `award_sale_xp` | Autenticação obrigatória | `supabase/schema.sql` |
| `award_sale_xp` | Venda não encontrada | `supabase/schema.sql` |
| `award_salesperson_xp` | forbidden: award_salesperson_xp é interno (service_role) | `supabase/schema.sql` |
| `bloquear_mudanca_avaliacao_comercial` | avaliacao_de_politica_so_aceita_acrescimo | `supabase/schema.sql` |
| `bloquear_mudanca_historico_cadencia` | historico_de_cadencia_so_aceita_acrescimo | `supabase/schema.sql` |
| `bloquear_mudanca_versao_publicada` | versao_publicada_nao_muda_crie_outra | `supabase/schema.sql` |
| `bulk_approve_assignments` | Only admins can bulk approve | `supabase/schema.sql` |
| `bulk_transition_sale_status` | p_new_status obrigatorio | `supabase/schema.sql` |
| `cadencia_reagendar_tentativa` | cadencia_reagendar_tentativa: tarefa % não existe | `supabase/schema.sql` |
| `cadencia_reagendar_tentativa` | cadencia_reagendar_tentativa: sem permissão para esta inscrição | `supabase/schema.sql` |
| `calculate_deal_risk_score` | not_authenticated | `supabase/schema.sql` |
| `calculate_deal_risk_score` | sale_not_found | `supabase/schema.sql` |
| `calculate_deal_risk_score` | not_authorized | `supabase/schema.sql` |
| `calendario_feriado_importar` | FORBIDDEN: importar feriado exige papel admin ou gestor | `supabase/schema.sql` |
| `capture_salesperson_telemetry` | Sem permissão para capturar telemetria | `supabase/schema.sql` |
| `check_2fa_failed_attempts` | forbidden | `supabase/schema.sql` |
| `claim_daily_challenge_reward` | Autenticação obrigatória para resgatar recompensa | `supabase/schema.sql` |
| `claim_daily_challenge_reward` | Perfil comercial não encontrado para o usuário autenticado | `supabase/schema.sql` |
| `claim_daily_challenge_reward` | Desafio não encontrado | `supabase/schema.sql` |
| `claim_daily_challenge_reward` | Desafio não concluído ou recompensa já resgatada | `supabase/schema.sql` |
| `claim_streak_achievements` | Autenticação obrigatória para resgatar conquistas | `supabase/schema.sql` |
| `claim_streak_achievements` | Perfil comercial não encontrado para o usuário autenticado | `supabase/schema.sql` |
| `claim_weekly_challenge_reward` | Autenticação obrigatória para resgatar recompensa | `supabase/schema.sql` |
| `claim_weekly_challenge_reward` | Perfil comercial não encontrado para o usuário autenticado | `supabase/schema.sql` |
| `claim_weekly_challenge_reward` | Desafio não encontrado | `supabase/schema.sql` |
| `claim_weekly_challenge_reward` | Desafio não concluído ou recompensa já resgatada | `supabase/schema.sql` |
| `colaborador_dp_confirmar` | [SO_ADMINISTRADOR] So o administrador confirma o par. | `supabase/schema.sql` |
| `colaborador_dp_confirmar` | [COLABORADOR_NAO_ENCONTRADO] O Departamento Pessoal ainda nao mandou esta pessoa. | `supabase/schema.sql` |
| `colaborador_dp_confirmar` | [VENDEDOR_INVALIDO] O vendedor nao existe, ou tem outro login. | `supabase/schema.sql` |
| `colaborador_dp_confirmar` | [ESCOLHA_O_LOGIN] Escolha o vendedor ou o login desta pessoa. | `supabase/schema.sql` |
| `colaborador_dp_confirmar` | [JA_TEM_PAR] Este login ou esta pessoa ja tem par. Desfaca o outro antes, com o motivo. | `supabase/schema.sql` |
| `colaborador_dp_desfazer` | [SO_ADMINISTRADOR] So o administrador desfaz o par. | `supabase/schema.sql` |
| `colaborador_dp_desfazer` | [MOTIVO_OBRIGATORIO] Diga por que o par esta errado. | `supabase/schema.sql` |
| `colaborador_dp_desfazer` | [SEM_PAR] Esta pessoa nao tem par confirmado. | `supabase/schema.sql` |
| `colaborador_dp_listar` | [SO_ADMINISTRADOR] So o administrador ve os pares com o Departamento Pessoal. | `supabase/schema.sql` |
| `colaborador_dp_sem_par` | [SO_ADMINISTRADOR] So o administrador ve os pares com o Departamento Pessoal. | `supabase/schema.sql` |
| `comercial_alcada_definir` | not_authenticated | `supabase/schema.sql` |
| `comercial_alcada_definir` | not_authorized | `supabase/schema.sql` |
| `comercial_alcada_definir` | percentual_invalido: % | `supabase/schema.sql` |
| `comercial_alcada_desconto_checa_sobreposicao` | alcada_vigencia_sobreposta | `supabase/schema.sql` |
| `comercial_alcada_desconto_registra` | alcada_nao_exclui: encerre a vigencia em vez de excluir | `supabase/schema.sql` |
| `comercial_alcada_encerrar` | not_authenticated | `supabase/schema.sql` |
| `comercial_alcada_encerrar` | not_authorized | `supabase/schema.sql` |
| `comercial_alcada_encerrar` | alcada_nao_encontrada: % | `supabase/schema.sql` |
| `comercial_alcada_encerrar` | alcada_ja_encerrada: % (vigencia_fim = %) | `supabase/schema.sql` |
| `comercial_alcada_encerrar` | vigencia_fim_obrigatoria | `supabase/schema.sql` |
| `comercial_alcada_encerrar` | vigencia_fim_antes_do_inicio: % < % | `supabase/schema.sql` |
| `comercial_alcada_historico` | not_authorized | `supabase/schema.sql` |
| `comercial_condicao_casa` | operador de condicao desconhecido: % | `supabase/schema.sql` |
| `comercial_desconto_avaliar` | percentual_invalido: % | `supabase/schema.sql` |
| `comercial_desconto_avaliar` | orcamento_nao_encontrado: % | `supabase/schema.sql` |
| `comercial_desconto_decidir` | not_authenticated | `supabase/schema.sql` |
| `comercial_desconto_decidir` | not_authorized | `supabase/schema.sql` |
| `comercial_desconto_decidir` | request_not_found | `supabase/schema.sql` |
| `comercial_desconto_decidir` | request_sem_orcamento: % | `supabase/schema.sql` |
| `comercial_desconto_fila` | not_authorized | `supabase/schema.sql` |
| `comercial_desconto_solicitar` | not_authenticated | `supabase/schema.sql` |
| `comercial_desconto_solicitar` | orcamento_nao_encontrado: % | `supabase/schema.sql` |
| `comercial_desconto_solicitar` | not_authorized | `supabase/schema.sql` |
| `comercial_politica_nova_versao` | somente_coordenador_comercial_edita | `supabase/schema.sql` |
| `comercial_politica_nova_versao` | politica_inexistente | `supabase/schema.sql` |
| `comercial_politica_publicar` | somente_coordenador_comercial_publica | `supabase/schema.sql` |
| `comercial_politica_publicar` | versao_inexistente | `supabase/schema.sql` |
| `complete_agent_run` | Run not found | `supabase/schema.sql` |
| `complete_agent_run` | Not authorized | `supabase/schema.sql` |
| `complete_call_recording_ingest_job` | job % not found | `supabase/schema.sql` |
| `compute_customer_health_v2` | not_authenticated | `supabase/schema.sql` |
| `compute_customer_health_v2` | not_authorized | `supabase/schema.sql` |
| `compute_pipeline_inspection` | Not authorized | `supabase/schema.sql` |
| `conta_conferir` | [CONTA_DESATIVADA] Esta conta esta desativada. Fale com o administrador. | `supabase/schema.sql` |
| `create_activities_from_action_items` | Recording not found | `supabase/schema.sql` |
| `create_activities_from_action_items` | Not authorized | `supabase/schema.sql` |
| `create_agent_run` | No salesperson context | `supabase/schema.sql` |
| `create_agent_run` | Target entity not found | `supabase/schema.sql` |
| `create_agent_run` | Target entity not owned by caller | `supabase/schema.sql` |
| `create_winloss_webhook_subscription` | Not authenticated | `supabase/schema.sql` |
| `create_winloss_webhook_subscription` | Apenas administradores podem criar webhooks. | `supabase/schema.sql` |
| `create_winloss_webhook_subscription` | URL inválida. | `supabase/schema.sql` |
| `decide_approval_request` | not_authenticated | `supabase/schema.sql` |
| `decide_approval_request` | not_authorized | `supabase/schema.sql` |
| `decide_approval_request` | invalid_decision: % | `supabase/schema.sql` |
| `decide_approval_request` | request_not_found | `supabase/schema.sql` |
| `decide_approval_request` | request_not_pending: % | `supabase/schema.sql` |
| `decide_approval_request` | workflow_not_found | `supabase/schema.sql` |
| `decide_approval_request` | already_decided | `supabase/schema.sql` |
| `decide_commercial_approval` | not_authenticated | `supabase/schema.sql` |
| `decide_commercial_approval` | status_invalido: % | `supabase/schema.sql` |
| `decide_commercial_approval` | solicitacao_nao_encontrada: % | `supabase/schema.sql` |
| `decide_commercial_approval` | not_authorized | `supabase/schema.sql` |
| `decide_commercial_approval` | not_authorized | `supabase/schema.sql` |
| `decide_commercial_approval` | solicitacao_ja_decidida: % | `supabase/schema.sql` |
| `decide_commercial_approval` | valor_ausente: new_values.amount | `supabase/schema.sql` |
| `decide_commercial_approval` | valor_ausente: new_values.rate | `supabase/schema.sql` |
| `decide_commercial_approval` | sem_efeito: regra de pontuacao % nao existe | `supabase/schema.sql` |
| `decide_commercial_approval` | tipo_desconhecido: % | `supabase/schema.sql` |
| `declare_step_winner` | Not authorized | `supabase/schema.sql` |
| `declare_step_winner` | Variant not found | `supabase/schema.sql` |
| `detect_slow_queries` | thresholds_must_be_positive | `supabase/schema.sql` |
| `devolucao_abrir` | not_authenticated | `supabase/schema.sql` |
| `devolucao_abrir` | [PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado. | `supabase/schema.sql` |
| `devolucao_abrir` | [CHAVE_OBRIGATORIA] Reenvio sem chave de identificacao. | `supabase/schema.sql` |
| `devolucao_abrir` | [CHAVE_EM_USO] Este envio ja foi usado em outro pedido. | `supabase/schema.sql` |
| `devolucao_abrir` | [TIPO_INVALIDO] Escolha devolucao ou troca. | `supabase/schema.sql` |
| `devolucao_abrir` | [ITENS_OBRIGATORIOS] Informe ao menos um item. | `supabase/schema.sql` |
| `devolucao_abrir` | [MOTIVO_OBRIGATORIO] Explique o motivo da devolucao ou troca. | `supabase/schema.sql` |
| `devolucao_abrir` | [MOTIVO_CODIGO_OBRIGATORIO] Escolha o tipo do motivo. | `supabase/schema.sql` |
| `devolucao_abrir` | [PEDIDO_CANCELADO] Pedido cancelado nao aceita devolucao ou troca. | `supabase/schema.sql` |
| `devolucao_abrir` | [ITEM_INVALIDO] Item repetido, de outro pedido, ou quantidade fora do limite do pedido. | `supabase/schema.sql` |
| `devolucao_abrir` | [QUANTIDADE_JA_EM_CASO] A quantidade somada aos casos anteriores passa a do pedido. | `supabase/schema.sql` |
| `devolucao_abrir` | [CASO_ABERTO] Este pedido ja tem um caso deste tipo em andamento. | `supabase/schema.sql` |
| `devolucao_detalhar` | not_authenticated | `supabase/schema.sql` |
| `devolucao_listar` | not_authenticated | `supabase/schema.sql` |
| `devolucao_mudar_situacao` | not_authenticated | `supabase/schema.sql` |
| `devolucao_mudar_situacao` | [FRENTE_INVALIDA] Frente desconhecida. | `supabase/schema.sql` |
| `devolucao_mudar_situacao` | [CASO_NAO_ENCONTRADO] Caso nao encontrado. | `supabase/schema.sql` |
| `devolucao_mudar_situacao` | [FRENTE_NAO_ENCONTRADA] Esta frente nao existe neste caso. | `supabase/schema.sql` |
| `devolucao_mudar_situacao` | [DESATUALIZADO] Esta frente mudou desde que voce a carregou. Recarregue a pagina antes de tentar de novo. | `supabase/schema.sql` |
| `devolucao_mudar_situacao` | [CASO_ENCERRADO] Este caso ja foi encerrado. | `supabase/schema.sql` |
| `devolucao_mudar_situacao` | [PASSAGEM_INVALIDA] Da situacao % nao se pode ir para %. | `supabase/schema.sql` |
| `devolver_cadencia_ao_uso` | sem_permissao_para_devolver_cadencia | `supabase/schema.sql` |
| `devolver_cadencia_ao_uso` | cadencia_inexistente | `supabase/schema.sql` |
| `duplicar_cadencia` | sem_permissao_para_duplicar_cadencia | `supabase/schema.sql` |
| `duplicar_cadencia` | cadencia_inexistente | `supabase/schema.sql` |
| … +290 linhas — lista completa em `context.json` | | |

## E. Estados, máquinas de estado e transições

### E.1 Colunas de status no banco

| Tabela | Coluna | Valores permitidos (enum/CHECK) | Default |
|---|---|---|---|
| `sales` | `status` | `archived`, `cancelled`, `closed`, `completed`, `lead`, `lost`, `negotiation`, `pending`, `proposal`, `prospecting`, `qualified`, `won` | `pending` |
| `sales` | `enrichment_status` | **livre (sem enum/CHECK)** | `pending` |
| `sales` | `whatsapp_status` | **livre (sem enum/CHECK)** | `not_connected` |
| `sales` | `stage` | **livre (sem enum/CHECK)** |  |
| `sales` | `deal_status` | **livre (sem enum/CHECK)** |  |
| `deal_stage_history` | `stage` | **livre (sem enum/CHECK)** |  |
| `tasks` | `status` | `pending`, `in_progress`, `completed`, `cancelled` | `pending` |
| `playbooks` | `stage` | **livre (sem enum/CHECK)** |  |
| `activities` | `lead_status` | **livre (sem enum/CHECK)** | `prospect` |
| `cadence_steps` | `step_order` | **livre (sem enum/CHECK)** | `0` |
| `prospect_cadences` | `status` | `active`, `cancelled`, `completed`, `paused` | `active` |
| `prospect_cadences` | `current_step` | **livre (sem enum/CHECK)** | `0` |
| `prospect_cadences` | `funnel_stage` | `high_interest`, `new`, `scheduled`, `waiting_approval` | `new` |
| `cadence_tasks` | `status` | `completed`, `failed`, `pending`, `processing`, `skipped` | `pending` |
| `products` | `status` | **livre (sem enum/CHECK)** | `ativo` |
| `circuit_breaker_events` | `previous_state` | **livre (sem enum/CHECK)** |  |
| `circuit_breaker_events` | `new_state` | **livre (sem enum/CHECK)** |  |
| `client_portfolio` | `status` | `active`, `at_risk`, `churned`, `inactive`, `nurturing` | `inactive` |
| `email_logs` | `status` | **livre (sem enum/CHECK)** | `sent` |
| `suppliers` | `state` | **livre (sem enum/CHECK)** |  |
| `supplier_orders` | `status` | `cancelled`, `confirmed`, `delivered`, `pending`, `shipped` | `pending` |
| `digital_signatures` | `status` | `draft`, `expired`, `pending`, `rejected`, `signed` | `draft` |
| `document_signers` | `status` | `pending`, `rejected`, `signed` | `pending` |
| `migration_log` | `status` | **livre (sem enum/CHECK)** |  |
| `password_reset_requests` | `status` | `approved`, `completed`, `expired`, `pending`, `rejected` | `pending` |
| `webhook_logs` | `status` | **livre (sem enum/CHECK)** |  |
| `webhook_logs` | `response_status` | **livre (sem enum/CHECK)** |  |
| `webhook_events` | `status` | `failed`, `pending`, `success` | `pending` |
| `quotes` | `status` | `accepted`, `approved`, `converted`, `draft`, `expired`, `rejected`, `sent`, `won` | `draft` |
| `quotes` | `sync_status` | **livre (sem enum/CHECK)** | `none` |
| `quotes` | `billing_status` | **livre (sem enum/CHECK)** | `pending` |
| `quote_sync_logs` | `status` | **livre (sem enum/CHECK)** | `success` |
| `sales_battles` | `status` | **livre (sem enum/CHECK)** | `active` |
| `competitive_seasons` | `status` | **livre (sem enum/CHECK)** | `active` |
| `weekly_matchups` | `status` | **livre (sem enum/CHECK)** | `active` |
| `tournaments` | `status` | `active`, `completed`, `upcoming` | `upcoming` |
| `tournament_matches` | `status` | `active`, `completed`, `pending` | `pending` |
| `performance_bets` | `status` | `active`, `cancelled`, `lost`, `won` | `active` |
| `message_templates` | `pipeline_stage` | **livre (sem enum/CHECK)** |  |
| `channel_interactions` | `status` | `delivered`, `failed`, `read`, `replied`, `scheduled`, `sent` | `sent` |
| `pipeline_stages` | `stage_order` | **livre (sem enum/CHECK)** | `0` |
| `nps_surveys` | `status` | `pending`, `responded`, `sent` | `pending` |
| `commissions` | `status` | `approved`, `cancelled`, `paid`, `pending` | `pending` |
| `agenda_events` | `status` | `cancelled`, `completed`, `in_progress`, `pending` | `pending` |
| `approval_requests` | `status` | `approved`, `cancelled`, `expired`, `pending`, `rejected` | `pending` |
| `webhook_deliveries` | `response_status` | **livre (sem enum/CHECK)** |  |
| `sla_policies` | `stage` | **livre (sem enum/CHECK)** |  |
| `sla_violations` | `stage` | **livre (sem enum/CHECK)** |  |
| `sla_violations` | `hours_in_stage` | **livre (sem enum/CHECK)** | `0` |
| `sla_violations` | `status` | **livre (sem enum/CHECK)** | `warning` |
| `lead_routing_rules` | `filter_state` | **livre (sem enum/CHECK)** |  |
| `workflow_executions` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `workflow_executions` | `step_log` | **livre (sem enum/CHECK)** |  |
| `cadence_enrollment_rules` | `trigger_stage` | **livre (sem enum/CHECK)** |  |
| `cadence_ab_tests` | `status` | **livre (sem enum/CHECK)** | `draft` |
| `call_recordings` | `status` | `analyzing`, `failed`, `pending`, `ready`, `transcribing` | `pending` |
| `deal_health_scores` | `days_in_stage` | **livre (sem enum/CHECK)** | `0` |
| `accounts` | `health_status` | `at_risk`, `critical`, `healthy`, `unknown` | `unknown` |
| `automation_runs` | `status` | `failed`, `partial`, `skipped`, `success` | `success` |
| `sales_enablement_assets` | `funnel_stage` | **livre (sem enum/CHECK)** |  |
| `pipeline_inspection_snapshots` | `stage` | **livre (sem enum/CHECK)** |  |
| `pipeline_inspection_snapshots` | `days_in_stage` | **livre (sem enum/CHECK)** | `0` |
| `support_tickets` | `status` | **livre (sem enum/CHECK)** | `open` |
| `renewals` | `status` | **livre (sem enum/CHECK)** | `upcoming` |
| `onboarding_journeys` | `status` | **livre (sem enum/CHECK)** | `not_started` |
| `onboarding_journeys` | `current_step` | **livre (sem enum/CHECK)** | `0` |
| `onboarding_steps` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `expansion_opportunities` | `status` | **livre (sem enum/CHECK)** | `identified` |
| `report_executions` | `status` | `failed`, `pending`, `running`, `success` | `pending` |
| `scheduled_report_runs` | `status` | `failed`, `running`, `success` | `running` |
| `sequence_steps` | `step_order` | **livre (sem enum/CHECK)** |  |
| `sequence_enrollments` | `status` | `active`, `completed`, `exited`, `failed`, `paused` | `active` |
| `sequence_enrollments` | `current_step` | **livre (sem enum/CHECK)** | `0` |
| `sequence_step_executions` | `status` | `failed`, `queued`, `sent`, `skipped` |  |
| `outbound_messages` | `status` | `delivered`, `failed`, `queued`, `read`, `sent` | `queued` |
| `ai_agent_runs` | `status` | `awaiting_approval`, `cancelled`, `completed`, `failed`, `pending`, `running` | `pending` |
| `ai_agent_actions` | `step_index` | **livre (sem enum/CHECK)** |  |
| `ai_agent_actions` | `status` | `error`, `executing`, `pending_approval`, `skipped`, `success` | `success` |
| `email_bulk_jobs` | `status` | **livre (sem enum/CHECK)** | `draft` |
| `scheduled_sends` | `status` | `cancelled`, `failed`, `pending`, `processing`, `sent` | `pending` |
| `dialer_queue_items` | `status` | `calling`, `done`, `pending`, `skipped`, `snoozed` | `pending` |
| `twilio_call_sessions` | `status` | **livre (sem enum/CHECK)** | `initiated` |
| `coaching_actions` | `status` | `accepted`, `dismissed`, `pending`, `practiced` | `pending` |
| `call_critical_moments` | `status` | `acknowledged`, `actioned`, `dismissed`, `new` | `new` |
| `deal_velocity_predictions` | `velocity_status` | `ahead`, `on_track`, `slow`, `stalled` | `on_track` |
| `deal_velocity_predictions` | `current_stage` | **livre (sem enum/CHECK)** |  |
| `deal_velocity_predictions` | `days_in_stage` | **livre (sem enum/CHECK)** |  |
| `deal_velocity_predictions` | `expected_days_in_stage` | **livre (sem enum/CHECK)** |  |
| `deal_velocity_predictions` | `stage_velocity_ratio` | **livre (sem enum/CHECK)** |  |
| `stage_velocity_baselines` | `stage` | **livre (sem enum/CHECK)** |  |
| `stage_conversion_metrics` | `from_stage` | **livre (sem enum/CHECK)** |  |
| `stage_conversion_metrics` | `to_stage` | **livre (sem enum/CHECK)** |  |
| `stage_bottleneck_insights` | `stage` | **livre (sem enum/CHECK)** |  |
| `race_seasons` | `status` | `active`, `finished`, `upcoming` | `upcoming` |
| `pipeline_coverage_snapshots` | `stage` | **livre (sem enum/CHECK)** |  |
| `win_probability_calibrations` | `stage` | **livre (sem enum/CHECK)** |  |
| `call_objections` | `resolution_status` | **livre (sem enum/CHECK)** | `unresolved` |
| `deal_stage_transitions` | `from_stage` | **livre (sem enum/CHECK)** |  |
| `deal_stage_transitions` | `to_stage` | **livre (sem enum/CHECK)** |  |
| `deal_velocity_alerts` | `current_stage` | **livre (sem enum/CHECK)** |  |
| `deal_velocity_alerts` | `hours_in_stage` | **livre (sem enum/CHECK)** | `0` |
| `win_loss_analyses` | `lost_stage` | **livre (sem enum/CHECK)** |  |
| `win_calibration_buckets` | `stage` | **livre (sem enum/CHECK)** |  |
| `win_probability_deal_calibrations` | `stage` | **livre (sem enum/CHECK)** |  |
| `coaching_sessions` | `status` | `canceled`, `completed`, `scheduled` | `scheduled` |
| `task_assignments` | `status` | `pending`, `in_progress`, `submitted`, `approved`, `rejected` | `pending` |
| `winloss_webhook_subscriptions` | `last_status` | **livre (sem enum/CHECK)** |  |
| `winloss_webhook_deliveries` | `status` | **livre (sem enum/CHECK)** | `0` |
| `winloss_webhook_dead_letters` | `last_status` | **livre (sem enum/CHECK)** |  |
| `winloss_webhook_dead_letters` | `status` | `archived`, `pending`, `replayed`, `replaying` | `pending` |
| `winloss_webhook_dead_letters` | `last_replay_status` | **livre (sem enum/CHECK)** |  |
| `orders` | `status` | `cancelled`, `confirmed`, `delivered`, `pending`, `preparing`, `shipped` | `pending` |
| `orders` | `credit_status` | `aguardando_credito`, `aprovado`, `nao_aplicavel`, `reprovado` | `nao_aplicavel` |
| `orders` | `etapa` | **livre (sem enum/CHECK)** |  |
| `order_status_events` | `status` | **livre (sem enum/CHECK)** |  |
| `winloss_webhook_replay_audit` | `http_status` | **livre (sem enum/CHECK)** | `0` |
| `integration_health_checks` | `status` | `success`, `failure`, `degraded`, `pending` |  |
| `integration_autotest_jobs` | `status` | **livre (sem enum/CHECK)** | `running` |
| `commercial_approval_requests` | `status` | `approved`, `pending`, `rejected` | `pending` |
| `follow_up_audit_logs` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `follow_up_notifications` | `status` | **livre (sem enum/CHECK)** | `unread` |
| `cadence_funnel_rules` | `from_stage` | `high_interest`, `new`, `scheduled`, `waiting_approval` |  |
| `cadence_funnel_rules` | `to_stage` | `high_interest`, `new`, `scheduled`, `waiting_approval` |  |
| `cadence_outcome_rules` | `to_stage` | **livre (sem enum/CHECK)** |  |
| `duplicate_block_logs` | `status` | **livre (sem enum/CHECK)** | `Blocked` |
| `integration_logs` | `status` | **livre (sem enum/CHECK)** |  |
| `mql_qualifications` | `qualification_status` | **livre (sem enum/CHECK)** | `pending` |
| `lead_churn_risk` | `status` | `active`, `ignored`, `resolved` | `active` |
| `sale_notifications_audit` | `status` | **livre (sem enum/CHECK)** | `sent` |
| `enriched_company_intelligence` | `funding_stage` | **livre (sem enum/CHECK)** |  |
| `cs_tickets` | `status` | **livre (sem enum/CHECK)** | `open` |
| `client_renewals` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `whatsapp_conversations` | `status` | **livre (sem enum/CHECK)** |  |
| `quote_sync_inbound_log` | `status` | `accepted`, `bad_request`, `duplicate`, `error`, `ignored`, `method_not_allowed`, `not_found`, `processed`, `rejected`, `unauthorized` |  |
| `quote_sync_inbound_log` | `http_status` | **livre (sem enum/CHECK)** |  |
| `quotes_inbound` | `status` | `approved`, `cancelled`, `converted`, `created`, `draft`, `expired`, `lost`, `open`, `pending`, `rejected`, `sent`, `updated`, `won` |  |
| `webhook_inbound_log` | `http_status` | **livre (sem enum/CHECK)** |  |
| `maintenance_log` | `status` | `completed`, `failed`, `running`, `skipped` | `running` |
| `quote_conversion_audit` | `previous_status` | **livre (sem enum/CHECK)** |  |
| `quote_conversion_audit` | `new_status` | **livre (sem enum/CHECK)** |  |
| `cron_failure_alerts` | `status` | **livre (sem enum/CHECK)** |  |
| `call_recording_ingest_jobs` | `status` | `dead_letter`, `failed`, `pending`, `processing`, `succeeded` | `pending` |
| `forecast_narrative_dead_letters` | `http_status` | **livre (sem enum/CHECK)** |  |
| `commission_bonus_awards` | `status` | `cancelled`, `paid`, `pending` | `pending` |
| `stage_inactivity_rules` | `stage` | **livre (sem enum/CHECK)** |  |
| `data_subject_requests` | `status` | `completed`, `in_progress`, `pending`, `rejected` | `pending` |
| `status_transitions` | `status_origem` | **livre (sem enum/CHECK)** |  |
| `status_transitions` | `status_destino` | **livre (sem enum/CHECK)** |  |
| `stage_probabilities` | `stage` | **livre (sem enum/CHECK)** |  |
| `plan_rollback_ddl` | `etapa` | **livre (sem enum/CHECK)** |  |
| `supply_outbox` | `status` | `dead`, `delivered`, `pending`, `processing` | `pending` |
| `credit_outbox` | `status` | `dead`, `delivered`, `pending`, `processing` | `pending` |
| `winloss_webhook_outbox` | `status` | `dead`, `delivered`, `pending`, `processing` | `pending` |
| `webhook_outbox` | `status` | `dead`, `delivered`, `pending`, `processing` | `pending` |
| `sales_outbox` | `status` | `dead`, `delivered`, `historico`, `pending`, `processing`, `quarentena` | `pending` |
| `comercial_politica` | `situacao` | `arquivada`, `rascunho` | `rascunho` |
| `comercial_politica_versao` | `situacao` | `arquivada`, `publicada`, `rascunho` | `rascunho` |
| `outbox_entregas` | `status` | `entregue`, `enviando`, `erro`, `morto`, `pendente` | `pendente` |
| `pedido_envio_parcial` | `status` | `autorizado`, `cancelado`, `pendente`, `recusado` | `pendente` |
| `alteracao_pedido` | `status` | `aguardando_cliente`, `aplicada`, `cancelada`, `em_aprovacao`, `recusada` | `em_aprovacao` |
| `pedido_fato` | `etapa` | `arte_fechada`, `compra_emitida`, `despachado`, `entregue`, `faturado`, `gravado`, `manuseado`, `material_aprovado`, `pronto_para_faturar` |  |
| `private.pedido_cancelamento` | `status` | `aguardando_decisao`, `aprovado`, `credito_cliente`, `desistido`, `devolver`, `nao`, `recusado`, `sim` |  |
| `private.pedido_cancelamento` | `fase` | **livre (sem enum/CHECK)** |  |
| `acesso_usuario` | `situacao` | **livre (sem enum/CHECK)** |  |
| `tarefa_colunas` | `status` | `backlog`, `cancelled`, `doing`, `done`, `todo`, `waiting` |  |
| `tarefas` | `status` | `backlog`, `cancelled`, `doing`, `done`, `todo`, `waiting` | `todo` |
| `tarefas` | `status_mudou_em` | **livre (sem enum/CHECK)** | `now` |
| `tarefa_ferias` | `situacao` | `cancelada`, `encerrada`, `marcada` |  |
| `tarefa_robo_execucoes` | `status` | `erro`, `ignorada`, `morta`, `ok`, `pendente` | `pendente` |
| `tarefa_robo_passos` | `status` | `desfeito`, `erro`, `ok`, `pulado`, `sem_destino` |  |
| `devolucao_caso` | `situacao` | **livre (sem enum/CHECK)** |  |
| `devolucao_frente` | `situacao` | **livre (sem enum/CHECK)** |  |
| `devolucao_historico` | `de_situacao` | **livre (sem enum/CHECK)** |  |
| `devolucao_historico` | `para_situacao` | **livre (sem enum/CHECK)** |  |

### E.2 Mapas de transição declarados no código

- **ALLOWED_COLUMNS** (`supabase/functions/external-db-bridge/index.ts`):
  ```ts
  activities: [ 'activity_type', 'client_id', 'contact_name', 'created_at', 'delete_reason', 'deleted_at', 'deleted_by', 'duration_minutes', 'id', 'lead_status', 'mql_qualified_at', 'notes', 'outcome', 'qualification_score', 'sale_id', 'salesperson_id' ], clients: [ 'activated_at', 'company', 'created_at', 'delete_reason', 'deleted_at', 'deleted_by', 'email', 'email_verified', 'id', 'is_activated', 'last_enrichment_id', 'last_interaction_at', 'lat', 'lead_source', 'lng', 'name', 'phone', 'phone_verified', 'ramo_atividade', 'total_value', 'updated_at', 'user_id' ], icp_data: [ 'capital_social', 'client_id', 'created_at', 'grupo_nicho', 'icp_match_override', 'icp_score', 'id', 'is_icp_match', 'n …
  ```

### E.3 Valores de status usados no código (escreve / compara / filtra)

| Campo | Valor | Uso | Onde |
|---|---|---|---|
| `type` | `ADD` | compara | `supabase/functions/ranking-api/index.ts` |
| `type` | `Permanent` | escreve | `supabase/functions/_shared/unsubscribe_test.ts`<br>`supabase/functions/_shared/webhook-integrity_test.ts` |
| `type` | `SET` | compara | `supabase/functions/ranking-api/index.ts` |
| `type` | `SKIP_WAITING` | compara, escreve | `public/sw.js`<br>`src/lib/swUpdater.ts` |
| `type` | `Transient` | escreve | `supabase/functions/_shared/unsubscribe_test.ts` |
| `type` | `action` | escreve | `src/pages/WorkflowsPage.tsx` |
| `type` | `activities_today` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `activity` | compara, escreve | `src/components/pipeline/DealTimeline.tsx`<br>`src/components/win-loss/DealTimelineExpand.tsx`<br>`src/hooks/useDealTimeline.ts`<br>`src/hooks/useTeamActivityFeed.ts`<br>`supabase/functions/_shared/semantic-content.ts` |
| `type` | `admin_summary` | escreve | `supabase/functions/sdr-consecutive-alerts/index.ts` |
| `type` | `ai_sales_coach` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `analysis` | escreve | `src/components/assistant/constants.ts` |
| `type` | `array` | escreve | `supabase/functions/ai-agent-orchestrator/index.ts`<br>`supabase/functions/ai-email-composer/index.ts`<br>`supabase/functions/analyze-pipeline-coverage/index.ts`<br>`supabase/functions/analyze-sentiment-timeline/index.ts`<br>`supabase/functions/analyze-skill-gaps/index.ts`<br>… +21 |
| `type` | `assign_owner` | compara, escreve | `supabase/functions/execute-workflow/index.ts`<br>`supabase/functions/territory-optimization/index.ts` |
| `type` | `at_risk_goal` | escreve | `src/hooks/notifications/useAlerts.ts`<br>`supabase/functions/send-alert-notifications/index.ts` |
| `type` | `authentication` | escreve | `supabase/functions/webauthn/index.ts` |
| `type` | `battlecard` | escreve | `src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| `type` | `bool` | escreve | `src/hooks/reporting/reportBuilderHelpers.ts` |
| `type` | `boolean` | compara, escreve | `src/components/engagement/PulseSurveyWidget.tsx` |
| `type` | `boost` | compara | `src/hooks/race/useRaceSounds.ts` |
| `type` | `bounce` | compara | `supabase/functions/_shared/unsubscribe.ts` |
| `type` | `cadence_alert` | escreve | `supabase/functions/send-cadence-alert/alerta.ts` |
| `type` | `calendar_preview` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `call` | compara, escreve | `src/components/pipeline/QuickActionsMenu.tsx`<br>`src/components/sdr/SDRCommandBar.tsx`<br>`src/components/tasks/NextBestAction.tsx`<br>`src/types/index.ts` |
| `type` | `call_now` | compara | `src/components/tasks/NextBestAction.tsx` |
| `type` | `call_recording` | compara | `supabase/functions/_shared/semantic-content.ts` |
| `type` | `change_stage` | compara, escreve | `src/components/pipeline/QuickActionsMenu.tsx` |
| `type` | `chat` | compara, escreve | `src/components/pipeline/DealTimeline.tsx`<br>`src/components/win-loss/DealTimelineExpand.tsx`<br>`src/hooks/useDealTimeline.ts` |
| `type` | `checkpoint` | compara, escreve | `src/hooks/race/useRaceSounds.ts`<br>`supabase/functions/process-race-event/index.ts` |
| `type` | `churn_alert` | escreve, filtra | `src/components/admin/churn/ChurnHistoryChart.tsx`<br>`src/pages/AdminHistoricoAlertasChurn.tsx`<br>`supabase/functions/detect-client-churn-alerts/index.ts` |
| `type` | `client` | compara, escreve | `src/components/molecules/GlobalSearch.tsx`<br>`src/components/sequences/EnrollContactsDialog.tsx`<br>`src/hooks/sequences/useEnrollableContacts.ts`<br>`supabase/functions/_shared/semantic-content.ts` |
| `type` | `clients` | compara | `src/components/dashboard/DashboardEmptyState.tsx` |
| `type` | `closing` | escreve | `src/components/assistant/constants.ts` |
| `type` | `combo_tier` | compara | `src/hooks/race/useRaceSounds.ts` |
| `type` | `commission` | compara, escreve | `src/pages/admin/AdminComercial.tsx` |
| `type` | `comparison` | escreve | `src/components/conversational/intentHelpers.ts` |
| `type` | `competitor` | compara, escreve | `src/components/conversational/LiveIntelligenceFeed.tsx`<br>`src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| `type` | `complaint` | compara | `supabase/functions/_shared/unsubscribe.ts` |
| `type` | `condition` | escreve | `src/pages/WorkflowsPage.tsx` |
| `type` | `context` | escreve | `supabase/functions/wal-health-alert/index.ts`<br>`supabase/functions/webvitals-regression-alert/index.ts` |
| `type` | `conversion` | compara | `src/components/dashboard/DashboardEmptyState.tsx` |
| `type` | `conversion_rate` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `countdown` | compara | `src/hooks/race/useRaceSounds.ts` |
| `type` | `create_call_now_task` | compara | `supabase/functions/execute-workflow/index.ts` |
| `type` | `create_task` | compara, escreve | `src/components/pipeline/QuickActionsMenu.tsx`<br>`supabase/functions/automation-suggestions/index.ts`<br>`supabase/functions/execute-workflow/index.ts` |
| `type` | `csat` | compara | `src/components/customer-success/SurveyTriggerDialog.tsx` |
| `type` | `csp-violation` | escreve | `supabase/functions/_shared/csp-report.ts`<br>`supabase/functions/_shared/csp-report_test.ts` |
| `type` | `currency` | compara | `src/components/reporting/funnelReportHelpers.ts` |
| `type` | `custom_report` | compara, escreve | `src/components/dashboard/CustomizableDashboard.tsx`<br>`src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `date` | escreve | `src/hooks/reporting/reportBuilderHelpers.ts` |
| `type` | `deal` | compara, escreve | `src/components/molecules/GlobalSearch.tsx`<br>`supabase/functions/_shared/semantic-content.ts` |
| `type` | `default` | compara, escreve | `src/lib/workflows/nos.ts`<br>`src/pages/WorkflowsPage.tsx`<br>`supabase/functions/workflow-executor/passos.ts`<br>`supabase/functions/workflow-executor/passos_test.ts` |
| `type` | `deprecation` | escreve | `supabase/functions/_shared/csp-report_test.ts` |
| `type` | `disabled` | escreve | `supabase/functions/_shared/ai-gateway.ts`<br>`supabase/functions/_shared/ai-gateway_test.ts` |
| `type` | `discount` | compara | `src/components/tasks/NextBestAction.tsx` |
| `type` | `drs` | compara | `src/components/race/raceTrackHelpers.ts` |
| `type` | `email` | compara, escreve | `src/components/dashboard/IntegrationStatusPanel.tsx`<br>`src/components/pipeline/QuickActionsMenu.tsx`<br>`src/components/sales/cadence/CadenceAlertConfig.tsx`<br>`src/components/sales/cadence/CadenceOutcomeConfig.tsx`<br>`src/components/sdr/SDRCommandBar.tsx`<br>… +4 |
| `type` | `email_message` | compara | `supabase/functions/_shared/semantic-content.ts` |
| `type` | `enps` | compara, escreve | `src/components/engagement/PulseSurveyWidget.tsx` |
| `type` | `enum` | escreve | `src/hooks/reporting/reportBuilderHelpers.ts` |
| `type` | `eq` | compara, escreve | `supabase/functions/external-db-bridge/entrada_test.ts`<br>`supabase/functions/external-db-bridge/index.ts` |
| `type` | `equals` | escreve | `supabase/functions/external-db-bridge/entrada_test.ts` |
| `type` | `finale` | compara, escreve | `src/components/race/RaceArena.tsx`<br>`src/components/race/raceTrackHelpers.ts` |
| `type` | `follow_up` | compara | `src/components/tasks/NextBestAction.tsx` |
| `type` | `forbidden` | compara, escreve | `supabase/functions/personal-assistant-stream/fallback.ts`<br>`supabase/functions/personal-assistant-stream/fallback_test.ts` |
| `type` | `forecast_summary` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `fps` | compara, escreve | `src/components/performance/PerformanceMonitor.tsx` |
| `type` | `function` | escreve | `supabase/functions/ai-agent-orchestrator/index.ts`<br>`supabase/functions/ai-email-composer/index.ts`<br>`supabase/functions/analyze-pipeline-coverage/index.ts`<br>`supabase/functions/analyze-sentiment-timeline/index.ts`<br>`supabase/functions/analyze-skill-gaps/index.ts`<br>… +23 |
| `type` | `general` | escreve | `src/components/assistant/constants.ts` |
| `type` | `generic` | escreve | `supabase/functions/detect-winloss-at-risk/scoring.ts` |
| `type` | `goal` | compara, escreve | `src/pages/admin/AdminComercial.tsx` |
| `type` | `goal_progress` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `gt` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `gte` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `history` | escreve | `src/lib/revenueForecast/csvExport.ts` |
| `type` | `hour` | compara | `supabase/functions/schedule-optimal-send/index.ts`<br>`supabase/functions/send-time-optimizer/index.ts` |
| `type` | `ilike` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `image_url` | escreve | `supabase/functions/visual-search/index.ts` |
| `type` | `in` | compara, escreve | `supabase/functions/external-db-bridge/entrada_test.ts`<br>`supabase/functions/external-db-bridge/index.ts` |
| `type` | `inactive_client` | escreve | `src/hooks/notifications/useAlerts.ts`<br>`supabase/functions/send-alert-notifications/index.ts` |
| `type` | `inactivity_alert` | escreve | `src/pages/InactivityTriggers.tsx` |
| `type` | `inbound` | compara | `supabase/functions/_shared/webhook-integrity.ts` |
| `type` | `info` | compara, escreve | `src/components/analytics/ABCNeuralInsights.tsx`<br>`src/components/dashboard/AlertsPanel.tsx`<br>`src/components/intelligence/PipelineStrategicReview.tsx`<br>`src/pages/RelatoriosExecutivos.tsx`<br>`supabase/functions/_shared/notification-categories_test.ts` |
| `type` | `input_audio` | escreve | `supabase/functions/transcribe-call-recording/index.ts` |
| `type` | `integer` | escreve | `supabase/functions/analyze-sentiment-timeline/index.ts`<br>`supabase/functions/detect-critical-moments/index.ts`<br>`supabase/functions/predict-deal-velocity/index.ts`<br>`supabase/functions/predict-quota-attainment/index.ts` |
| `type` | `json_object` | escreve | `supabase/functions/behavioral-analysis/index.ts`<br>`supabase/functions/detect-coaching-opportunities/index.ts`<br>`supabase/functions/generate-coaching-actions/index.ts`<br>`supabase/functions/generate-loss-coaching/index.ts`<br>`supabase/functions/qbr-generator/index.ts` |
| `type` | `lead` | compara, escreve | `src/hooks/sequences/useEnrollableContacts.ts`<br>`supabase/functions/_shared/semantic-content.ts` |
| `type` | `lead_handoff` | escreve | `src/components/sdr/MQLQualificationForm.tsx` |
| `type` | `leader` | compara, escreve | `src/components/race/raceTrackHelpers.ts`<br>`src/hooks/race/useRaceDetection.ts` |
| `type` | `leader_takeover` | compara | `src/hooks/race/useRaceSounds.ts` |
| `type` | `levelUp` | compara, escreve | `src/components/gamification/CelebrationOverlayProvider.tsx` |
| `type` | `level_up` | compara | `src/components/gamification/XPToast.tsx` |
| `type` | `lightning` | escreve | `supabase/functions/start-race-season/index.ts` |
| `type` | `like` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `linkedin` | compara, escreve | `src/components/sdr/SDRCommandBar.tsx`<br>`src/components/tasks/NextBestAction.tsx` |
| `type` | `log_activity` | compara, escreve | `src/components/pipeline/QuickActionsMenu.tsx`<br>`supabase/functions/automation-suggestions/index.ts`<br>`supabase/functions/execute-workflow/index.ts` |
| `type` | `loss_factor` | escreve | `supabase/functions/detect-winloss-at-risk/scoring.ts` |
| `type` | `lt` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `lte` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `magiclink` | escreve | `supabase/functions/webauthn/index.ts` |
| `type` | `meeting` | compara, escreve | `src/components/pipeline/QuickActionsMenu.tsx`<br>`src/components/tasks/NextBestAction.tsx` |
| `type` | `milestone` | escreve | `src/components/activities/ArenaPulseFeed.tsx`<br>`src/hooks/useMicroGoals.ts` |
| `type` | `month` | compara | `src/components/revenue-intelligence/forecastHelpers.ts`<br>`supabase/functions/generate-revenue-forecast/index.ts` |
| `type` | `mrkdwn` | escreve | `supabase/functions/wal-health-alert/index.ts`<br>`supabase/functions/webvitals-regression-alert/index.ts` |
| `type` | `neq` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `new_device` | escreve | `supabase/functions/new-device-alert/index.ts` |
| `type` | `note` | compara | `supabase/functions/_shared/semantic-content.ts` |
| `type` | `number` | escreve | `src/hooks/reporting/reportBuilderHelpers.ts`<br>`supabase/functions/ai-agent-orchestrator/index.ts`<br>`supabase/functions/analyze-pipeline-coverage/index.ts`<br>`supabase/functions/analyze-sentiment-timeline/index.ts`<br>`supabase/functions/analyze-skill-gaps/index.ts`<br>… +7 |
| `type` | `object` | escreve | `supabase/functions/ai-agent-orchestrator/index.ts`<br>`supabase/functions/ai-email-composer/index.ts`<br>`supabase/functions/analyze-pipeline-coverage/index.ts`<br>`supabase/functions/analyze-sentiment-timeline/index.ts`<br>`supabase/functions/analyze-skill-gaps/index.ts`<br>… +23 |
| `type` | `objection` | compara, escreve | `src/components/conversational/LiveIntelligenceFeed.tsx`<br>`src/components/conversational/NeuralSentimentTimeline.tsx`<br>`src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| `type` | `objections` | escreve | `src/components/assistant/constants.ts` |
| `type` | `opportunity` | compara, escreve | `src/components/analytics/ABCNeuralInsights.tsx`<br>`src/components/intelligence/PipelineStrategicReview.tsx`<br>`src/hooks/bi/useABCAnalysis.ts` |
| `type` | `order` | compara | `supabase/functions/external-db-bridge/index.ts` |
| `type` | `outcome` | compara, escreve | `src/components/pipeline/DealTimeline.tsx`<br>`src/components/win-loss/DealTimelineExpand.tsx`<br>`src/hooks/useDealTimeline.ts` |
| `type` | `overtake` | compara, escreve | `src/components/race/raceTrackHelpers.ts`<br>`src/hooks/race/useRaceSounds.ts`<br>`src/hooks/useMicroGoals.ts`<br>`supabase/functions/process-race-event/index.ts` |
| `type` | `pct` | compara, escreve | `src/components/reporting/funnelReportHelpers.ts` |
| `type` | `pipeline_funnel` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `pitstop` | compara | `src/hooks/race/useRaceSounds.ts` |
| `type` | `playbook` | compara | `supabase/functions/_shared/semantic-content.ts` |
| `type` | `powerup` | compara | `src/hooks/race/useRaceSounds.ts` |
| `type` | `product` | compara | `supabase/functions/_shared/semantic-content.ts` |
| `type` | `products` | compara, escreve | `src/components/analytics/ABCAnalysis.tsx` |
| `type` | `proposal` | compara, escreve | `src/components/tasks/NextBestAction.tsx`<br>`supabase/functions/_shared/semantic-content.ts`<br>`supabase/functions/send-quote-to-client/index.ts` |
| `type` | `prospects` | compara | `src/components/bi/BIClientList.tsx` |
| `type` | `push` | compara, escreve | `src/components/dashboard/IntegrationStatusPanel.tsx`<br>`src/components/sales/cadence/CadenceAlertConfig.tsx`<br>`src/components/sales/cadence/CadenceOutcomeConfig.tsx`<br>`supabase/functions/send-cadence-alert/alerta_test.ts` |
| `type` | `qbr_scheduled` | escreve | `supabase/functions/qbr-scheduler/index.ts` |
| `type` | `quarter` | compara | `src/components/revenue-intelligence/forecastHelpers.ts` |
| `type` | `quote_expiring` | escreve, filtra | `supabase/functions/check-quote-expiration/index.ts` |
| `type` | `reassign` | escreve | `supabase/functions/territory-optimization/index.ts` |
| `type` | `rebalance` | escreve | `supabase/functions/territory-optimization/index.ts` |
| `type` | `recent_activities` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `record` | escreve | `src/hooks/useMicroGoals.ts` |
| `type` | `recovery` | escreve | `supabase/functions/send-password-reset/index.ts` |
| `type` | `registration` | escreve | `supabase/functions/webauthn/index.ts` |
| `type` | `removed` | compara | `src/hooks/useQueryPerformance.ts` |
| `type` | `renewal_urgent` | filtra | `supabase/functions/renewal-automation/index.ts` |
| `type` | `reply` | escreve | `supabase/functions/whatsapp-inbound-webhook/index.ts` |
| `type` | `revenue` | compara, escreve | `src/components/dashboard/DashboardEmptyState.tsx`<br>`src/types/index.ts` |
| `type` | `revenue_kpi` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `risk` | compara, escreve | `src/components/deal-workspace/SinaisDeRiscoCard.tsx`<br>`src/lib/pipeline/riscoDoDeal.ts` |
| `type` | `sale` | escreve | `src/hooks/useTeamActivityFeed.ts` |
| `type` | `sale_alert` | compara | `src/components/notifications/NotificationCenter.tsx` |
| `type` | `sales` | compara | `src/components/dashboard/DashboardEmptyState.tsx` |
| `type` | `sales_milestone` | escreve | `src/hooks/sales/useSalesEnablement.ts` |
| `type` | `scale` | compara, escreve | `src/components/engagement/PulseSurveyWidget.tsx` |
| `type` | `scoring_rule` | compara, escreve | `src/pages/admin/AdminComercial.tsx` |
| `type` | `season_end` | compara | `src/hooks/race/useRaceSounds.ts` |
| `type` | `section` | escreve | `supabase/functions/wal-health-alert/index.ts`<br>`supabase/functions/webvitals-regression-alert/index.ts` |
| `type` | `sector` | compara, escreve | `src/components/race/raceTrackHelpers.ts`<br>`src/hooks/race/useRaceDetection.ts` |
| `type` | `send_notification` | compara, escreve | `supabase/functions/automation-suggestions/index.ts`<br>`supabase/functions/execute-workflow/index.ts` |
| `type` | `sentiment` | compara, escreve | `src/components/conversational/LiveIntelligenceFeed.tsx`<br>`src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| `type` | `shield` | escreve | `supabase/functions/start-race-season/index.ts` |
| `type` | `spamreport` | compara | `supabase/functions/_shared/webhook-integrity.ts` |
| `type` | `split` | escreve | `supabase/functions/territory-optimization/index.ts` |
| `type` | `spring` | escreve | `src/App.tsx`<br>`src/components/auth/AuthBrandPanel.tsx`<br>`src/components/competitive/BadgesGallery.tsx`<br>`src/components/competitive/LiveScoreboard.tsx`<br>`src/components/dashboard/DashboardEmptyState.tsx`<br>… +44 |
| `type` | `stage_change` | compara, escreve | `src/components/pipeline/DealTimeline.tsx`<br>`src/components/win-loss/DealTimelineExpand.tsx`<br>`src/hooks/useDealTimeline.ts` |
| `type` | `stagnant_deal` | escreve | `src/hooks/notifications/useAlerts.ts`<br>`supabase/functions/send-alert-notifications/index.ts` |
| `type` | `start` | compara, escreve | `src/components/customer-success/CS360Filters.tsx`<br>`src/components/customer-success/CS360FiltersBar.tsx`<br>`src/components/customer-success/cs360HubUtils.ts`<br>`src/hooks/customer-success/useFiltroPeriodoCs360.ts` |
| `type` | `status` | escreve | `supabase/functions/whatsapp-inbound-webhook/index.ts` |
| `type` | `stealth` | compara, escreve | `src/components/activities/ArenaPulseFeed.tsx` |
| `type` | `strategy` | escreve | `src/components/assistant/constants.ts` |
| `type` | `streak` | compara, escreve | `src/components/activities/ArenaPulseFeed.tsx`<br>`src/components/gamification/CelebrationOverlayProvider.tsx`<br>`src/components/gamification/XPToast.tsx`<br>`src/hooks/useMicroGoals.ts` |
| `type` | `streak_14` | escreve | `src/hooks/gamification/useDailyStreakAchievements.ts` |
| `type` | `streak_3` | escreve | `src/hooks/gamification/useDailyStreakAchievements.ts` |
| `type` | `streak_30` | escreve | `src/hooks/gamification/useDailyStreakAchievements.ts` |
| `type` | `streak_7` | escreve | `src/hooks/gamification/useDailyStreakAchievements.ts` |
| `type` | `string` | compara, escreve | `supabase/functions/ai-agent-orchestrator/index.ts`<br>`supabase/functions/ai-email-composer/index.ts`<br>`supabase/functions/analyze-pipeline-coverage/index.ts`<br>`supabase/functions/analyze-sentiment-timeline/index.ts`<br>`supabase/functions/analyze-skill-gaps/index.ts`<br>… +24 |
| `type` | `stuck_stage` | escreve | `supabase/functions/detect-winloss-at-risk/scoring.ts` |
| `type` | `success` | compara, escreve | `src/components/intelligence/ActivityPulse.tsx`<br>`src/components/reports/ExecInsightsBanner.tsx`<br>`src/pages/RelatoriosExecutivos.tsx` |
| `type` | `system` | escreve | `supabase/functions/_shared/notification-categories_test.ts`<br>`supabase/functions/cron-failure-alerter/index.ts`<br>`supabase/functions/error-log-alerter/index.ts` |
| `type` | `task` | compara | `supabase/functions/_shared/semantic-content.ts` |
| `type` | `task_completed` | compara, escreve | `src/components/pipeline/DealTimeline.tsx`<br>`src/components/win-loss/DealTimelineExpand.tsx`<br>`src/hooks/useDealTimeline.ts` |
| `type` | `taunt` | escreve | `src/components/competitive/CompetitiveChat.tsx` |
| `type` | `team_ranking` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `template` | escreve | `supabase/functions/send-multichannel-message/index.ts` |
| `type` | `text` | escreve | `src/hooks/reporting/reportBuilderHelpers.ts`<br>`supabase/functions/send-multichannel-message/index.ts`<br>`supabase/functions/transcribe-call-recording/index.ts`<br>`supabase/functions/visual-search/index.ts` |
| `type` | `top-ticket` | compara | `src/components/bi/BIClientList.tsx` |
| `type` | `top-value` | compara | `src/components/bi/BIClientList.tsx` |
| `type` | `top_deals` | escreve | `src/hooks/dashboard/useDashboardLayout.ts` |
| `type` | `totp` | compara | `src/hooks/useMFA.ts` |
| `type` | `trend` | compara | `src/components/analytics/ABCNeuralInsights.tsx` |
| `type` | `trigger` | compara, escreve | `src/pages/WorkflowsPage.tsx`<br>`supabase/functions/workflow-executor/passos.ts` |
| `type` | `trophy` | compara | `src/pages/MetasAtividades.tsx` |
| `type` | `turbo` | escreve | `src/components/race/PowerUpIcon.tsx`<br>`supabase/functions/start-race-season/index.ts` |
| `type` | `tween` | escreve | `src/components/race/RaceArena.tsx` |
| `type` | `unsubscribe` | compara | `supabase/functions/_shared/unsubscribe.ts` |
| `type` | `update_stage` | compara | `supabase/functions/execute-workflow/index.ts` |
| `type` | `updated` | compara | `src/hooks/useQueryPerformance.ts` |
| `type` | `victory` | compara, escreve | `src/components/activities/ArenaPulseFeed.tsx`<br>`src/components/gamification/CelebrationOverlayProvider.tsx`<br>`src/hooks/race/useRaceSounds.ts`<br>`supabase/functions/process-race-event/index.ts` |
| `type` | `warning` | compara, escreve | `src/components/analytics/ABCNeuralInsights.tsx`<br>`src/components/dashboard/AlertsPanel.tsx`<br>`src/components/intelligence/PipelineStrategicReview.tsx`<br>`src/pages/RelatoriosExecutivos.tsx` |
| `type` | `week` | compara, escreve | `src/components/revenue-intelligence/forecastHelpers.ts`<br>`supabase/functions/generate-revenue-forecast/index.ts` |
| `type` | `weekday` | compara | `supabase/functions/schedule-optimal-send/index.ts`<br>`supabase/functions/send-time-optimizer/index.ts` |
| `type` | `whatsapp` | compara | `src/components/tasks/NextBestAction.tsx` |
| `type` | `whatsapp_message` | compara | `supabase/functions/_shared/semantic-content.ts` |
| `type` | `win_factor` | compara | `src/lib/winloss/riskSeverity.ts`<br>`supabase/functions/detect-winloss-at-risk/action_matrix_combinations_test.ts` |
| `type` | `window` | escreve | `public/sw.js` |
| `type` | `xp` | escreve | `src/components/gamification/XPToast.tsx` |
| `situacao` | `a_frente` | compara | `src/components/activities/ActivityVersusDuel.tsx` |
| `situacao` | `abaixo` | compara | `src/pages/ClosingTimePage.tsx` |
| `situacao` | `aberto` | compara | `src/components/experiments/RegistroDeDecisoesCard.tsx` |
| `situacao` | `acima` | compara, escreve | `src/pages/ClosingTimePage.tsx`<br>`src/pages/cicloDeVendas.ts` |
| `situacao` | `concluida` | compara | `src/hooks/orders/useDevolucao.ts`<br>`src/pages/Devolucoes.tsx` |
| `situacao` | `confirmado` | compara, escreve | `src/components/settings/ColaboradoresDpCard.tsx`<br>`src/hooks/admin/useColaboradoresDp.ts` |
| `situacao` | `desligado_sem_par` | compara | `src/components/settings/ColaboradoresDpCard.tsx` |
| `situacao` | `em_andamento` | compara | `src/hooks/orders/useDevolucao.ts`<br>`src/pages/Devolucoes.tsx` |
| `situacao` | `empatado` | compara | `src/components/activities/ActivityVersusDuel.tsx` |
| `situacao` | `esperando` | compara | `src/components/quotes/QuoteCard.tsx`<br>`src/components/quotes/QuoteDetailDialog.tsx` |
| `situacao` | `falha` | compara | `src/components/admin/saude-operacional/MigracoesTab.tsx` |
| `situacao` | `falhas` | compara | `src/components/admin/saude-operacional/WebhooksTab.tsx` |
| `situacao` | `na_media` | compara | `src/pages/ClosingTimePage.tsx` |
| `situacao` | `ok` | compara | `src/components/admin/saude-operacional/MigracoesTab.tsx` |
| `situacao` | `pedir` | compara | `src/components/quotes/QuoteCard.tsx`<br>`src/components/quotes/QuoteDetailDialog.tsx` |
| `situacao` | `pendente` | compara | `src/hooks/orders/useDevolucao.ts` |
| `situacao` | `publicada` | compara | `src/pages/PoliticaFrete.tsx`<br>`src/pages/PoliticaPrazo.tsx` |
| `situacao` | `rascunho` | compara, escreve | `src/hooks/comercial/useComercialPoliticas.ts`<br>`src/pages/PoliticaFrete.tsx`<br>`src/pages/PoliticaPrazo.tsx` |
| `situacao` | `todas` | compara | `src/components/admin/saude-operacional/WebhooksTab.tsx` |
| `last_status` | `succeeded` | compara | `src/components/admin/AdminSystemStatus.tsx` |
| `status` | `Blocked` | compara | `src/components/purchase-intelligence/DuplicateBlockAudit.tsx` |
| `status` | `CHANNEL_ERROR` | compara | `src/components/lead-scoring/LeadScoringDashboard.tsx` |
| `status` | `CLOSED` | compara | `src/components/lead-scoring/LeadScoringDashboard.tsx` |
| `status` | `Cancelado` | escreve | `src/components/customer-success/cs360HubUtils.ts` |
| `status` | `Pendente` | escreve | `src/components/customer-success/cs360HubUtils.ts` |
| `status` | `Perdido` | filtra | `supabase/functions/dialer-queue-builder/index.ts` |
| `status` | `Proposta` | compara | `src/hooks/useNextBestAction.ts` |
| `status` | `SENT` | escreve | `supabase/functions/_shared/webhook-auth_test.ts` |
| `status` | `SUBSCRIBED` | compara | `src/components/lead-scoring/LeadScoringDashboard.tsx` |
| `status` | `Vendido` | filtra | `supabase/functions/dialer-queue-builder/index.ts` |
| `status` | `abaixo` | compara | `src/pages/admin/AdminPlatformSLOPage.tsx` |
| `status` | `abandoned` | compara | `src/pages/RelatoriosExecutivos.tsx` |
| `status` | `accepted` | compara, escreve | `src/components/conversational/CoachingActionsList.tsx`<br>`src/hooks/conversational/useCoachingActions.ts` |
| `status` | `acknowledged` | compara, escreve | `src/pages/MomentosCriticos.tsx` |
| `status` | `actioned` | compara, escreve | `src/components/conversational/CriticalMomentsList.tsx`<br>`src/pages/MomentosCriticos.tsx` |
| `status` | `active` | compara, escreve, filtra | `src/components/analytics/ClientHealthPanel.tsx`<br>`src/components/cadences/ProspectCadenceControls.tsx`<br>`src/components/cadences/quote/QuoteCadenceCard.tsx`<br>`src/components/clients/ClientKanban.tsx`<br>`src/components/competitive/BattleArena.tsx`<br>… +41 |
| `status` | `aguardando_cliente` | compara | `src/components/orders/AlteracaoPedidoCard.tsx`<br>`src/components/orders/AlteracaoPedidoResumo.tsx` |
| `status` | `aguardando_credito` | compara | `src/components/orders/orderHelpers.ts` |
| `status` | `aguardando_decisao` | compara, escreve | `src/hooks/orders/useCancelamentoPedido.ts` |
| `status` | `aguardando_valor` | compara | `src/hooks/useQuoteApprovalEvidence.ts` |
| `status` | `aguarde` | compara | `src/hooks/useMFA.ts` |
| `status` | `ahead` | compara | `src/components/race/GhostStatusBadge.tsx` |
| `status` | `all` | compara, escreve | `src/components/sdr/RecentProspects.tsx`<br>`src/components/sdr/SDRAdvancedFilters.tsx`<br>`src/hooks/admin/useDataSubjectRequests.ts`<br>`src/hooks/sequences/useSendTimeOptimization.ts`<br>`src/hooks/useCriticalMoments.ts`<br>… +3 |
| `status` | `analyzing` | escreve | `supabase/functions/analyze-call/index.ts` |
| `status` | `aplicado` | escreve | `supabase/functions/_shared/webhook-inbound-log_test.ts`<br>`supabase/functions/receive-credit-decision/condicoes_do_financeiro_test.ts` |
| `status` | `approved` | compara, escreve, filtra | `src/components/security/PasswordResetApproval.tsx`<br>`src/hooks/admin/useApprovalWorkflows.ts`<br>`src/hooks/cadences/useQuoteCadenceComparison.ts`<br>`src/hooks/cadences/useQuoteCadenceConversion.ts`<br>`src/hooks/cadences/useQuoteCadences.ts`<br>… +10 |
| `status` | `aprovado` | compara | `src/components/orders/CancelamentoResumo.tsx`<br>`src/components/orders/orderHelpers.ts` |
| `status` | `aprovar_de_novo` | compara | `src/hooks/useQuoteApprovalEvidence.ts` |
| `status` | `archived` | compara, escreve | `src/components/win-loss/ReplayStatusByIdPanel.tsx`<br>`src/constants/index.ts`<br>`src/hooks/win-loss/useWebhookDeadLetters.ts`<br>`supabase/functions/_shared/sale-statuses.ts` |
| `status` | `at_risk` | compara | `src/pages/AccountBasedSelling.tsx`<br>`src/pages/ClientHealthScore.tsx`<br>`supabase/functions/customer-success-360/index.ts` |
| `status` | `ativo` | escreve | `src/hooks/useProducts.ts` |
| `status` | `attempted` | escreve | `src/pages/FollowUpInteligente.tsx` |
| `status` | `autorizado` | compara | `src/hooks/orders/useEnvioParcial.ts` |
| `status` | `awaiting_approval` | compara | `src/pages/AIAgents.tsx` |
| `status` | `bad` | escreve | `supabase/functions/customer-success-hub/fator-suporte.ts`<br>`supabase/functions/customer-success-hub/fator-suporte_test.ts` |
| `status` | `bad_request` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `behind` | compara | `src/components/race/GhostStatusBadge.tsx` |
| `status` | `breached` | compara | `src/components/pipeline/SLADashboard.tsx`<br>`src/hooks/useDealSLAs.ts` |
| `status` | `busy` | compara | `supabase/functions/twilio-call-status/index.ts` |
| `status` | `canceled` | compara | `supabase/functions/twilio-call-status/index.ts` |
| `status` | `cancelled` | compara, escreve, filtra | `src/components/cadences/ProspectCadenceControls.tsx`<br>`src/components/cadences/quote/QuoteCadenceCard.tsx`<br>`src/components/customer-success/cs360HubUtils.ts`<br>`src/components/orders/orderHelpers.ts`<br>`src/hooks/agents/useApproveAgentRun.ts`<br>… +19 |
| `status` | `churned` | compara | `src/pages/ClientHealthScore.tsx`<br>`supabase/functions/customer-success-360/index.ts` |
| `status` | `closed` | compara | `supabase/migrations/20260105000004_performance_indexes.sql` |
| `status` | `completed` | compara, escreve, filtra | `src/components/assistant/AssistantTodayTasks.tsx`<br>`src/components/cadences/ABTestDialog.tsx`<br>`src/components/cadences/ProspectCadenceControls.tsx`<br>`src/components/cadences/quote/QuoteCadenceCard.tsx`<br>`src/components/cadences/quote/QuoteCadenceDetailDrawer.tsx`<br>… +64 |
| `status` | `confirmed` | compara | `src/components/orders/AlteracaoPedidoCard.tsx`<br>`src/components/orders/orderHelpers.ts` |
| `status` | `correlation_key_required` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `critical` | compara | `src/components/sdr/PredictiveSuccessMap.tsx`<br>`src/pages/AccountBasedSelling.tsx` |
| `status` | `data_required` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `dead` | compara | `src/components/admin/filasTravadas.ts`<br>`src/components/webhooks/FilaDeEventos.tsx`<br>`src/hooks/admin/useCreditAnalysis.ts`<br>`src/hooks/useWebhookOutbox.ts`<br>`src/pages/admin/AdminCreditAnalysisPage.tsx` |
| `status` | `dead_letter` | filtra | `src/components/admin/connections/DeadLetterIngestPanel.tsx` |
| `status` | `dedupe_failed` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `delivered` | compara, escreve, filtra | `src/components/customer-success/cs360HubUtils.ts`<br>`src/components/multichannel/multichannelHelpers.ts`<br>`src/components/orders/orderHelpers.ts`<br>`src/hooks/admin/useCreditAnalysis.ts`<br>`src/hooks/admin/useFilasTravadas.ts`<br>… +9 |
| `status` | `desistido` | compara | `src/components/orders/CancelamentoResumo.tsx` |
| `status` | `dismissed` | compara, escreve | `src/components/conversational/CoachingActionsList.tsx`<br>`src/components/conversational/CriticalMomentsList.tsx`<br>`src/pages/MomentosCriticos.tsx` |
| `status` | `done` | escreve | `src/hooks/dialer/usePowerDialer.ts` |
| `status` | `draft` | compara, escreve, filtra | `src/components/cadences/ABTestDialog.tsx`<br>`src/components/quotes/ExcecaoDePedidoMinimo.tsx`<br>`src/components/quotes/QuoteCard.tsx`<br>`src/components/quotes/QuoteDetailDialog.tsx`<br>`src/hooks/cadences/useABTests.ts`<br>… +8 |
| `status` | `duplicate_ignored` | escreve | `supabase/functions/_shared/webhook-inbound-log.ts`<br>`supabase/functions/_shared/webhook-inbound-log_test.ts`<br>`supabase/functions/receive-credit-decision/index.ts`<br>`supabase/functions/receive-design-sync/index.ts`<br>`supabase/functions/receive-quote-sync/index.ts`<br>… +1 |
| `status` | `em_aprovacao` | compara | `src/components/orders/AlteracaoPedidoCard.tsx`<br>`src/components/orders/AlteracaoPedidoResumo.tsx` |
| `status` | `enviado` | compara, escreve | `src/components/cadences/TodaysCadenceTasks.tsx`<br>`src/hooks/useMFA.ts`<br>`supabase/functions/_shared/contratos-de-entrada_422_contract_test.ts`<br>`supabase/functions/mfa-sms-code/index.ts` |
| `status` | `erro` | compara | `src/components/admin/AdminSystemStatus.tsx` |
| `status` | `error` | compara, escreve | `src/components/admin/BackendAutomationMonitor.tsx`<br>`src/components/admin/QuoteSyncLogsPanel.tsx`<br>`src/components/dashboard/DevKpiDebugPanel.tsx`<br>`src/components/dashboard/IntegrationStatusPanel.tsx`<br>`src/hooks/useQueryPerformance.ts`<br>… +5 |
| `status` | `etapa_inexistente` | escreve | `supabase/functions/_shared/deal-probability-calc_test.ts` |
| `status` | `event_required` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `executing` | escreve | `supabase/functions/ai-agent-orchestrator/index.ts` |
| `status` | `exhausted` | compara | `src/hooks/admin/useV4Callbacks.ts`<br>`src/hooks/email/failedDraftsHelpers.ts` |
| `status` | `exited` | compara | `src/components/sequences/sequenceHelpers.ts` |
| `status` | `expired` | compara, escreve | `src/components/security/PasswordResetApproval.tsx`<br>`src/hooks/admin/useApprovalWorkflows.ts`<br>`supabase/functions/check-quote-expiration/index.ts`<br>`supabase/functions/send-password-reset/index.ts` |
| `status` | `external_quote_id_required` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `fail` | compara, escreve | `src/components/admin/connections/SmokeTestChecklist.tsx`<br>`src/components/admin/connections/smokeTestHelpers.ts` |
| `status` | `failed` | compara, escreve, filtra | `src/components/conversational/TranscribeButton.tsx`<br>`src/components/engagement/SendTime/ScheduledSendsPanel.tsx`<br>`src/components/multichannel/multichannelHelpers.ts`<br>`src/components/reporting/ReportSchedulesPanel.tsx`<br>`src/components/reporting/ScheduledReportRunsDrawer.tsx`<br>… +23 |
| `status` | `finished` | compara, escreve, filtra | `src/components/race/admin/SeasonsManagerTable.tsx`<br>`src/hooks/race/useChampionsHistory.ts`<br>`src/hooks/race/useGhostCar.ts`<br>`src/hooks/race/useMonthlyChampion.ts`<br>`src/hooks/race/useMyCareer.ts`<br>… +2 |
| `status` | `fired` | compara | `src/hooks/win-loss/useWebhookAlertHistory.ts` |
| `status` | `fulfilled` | compara | `supabase/functions/process-call-recording-ingest/index.ts`<br>`supabase/functions/send-push-notification/index.ts` |
| `status` | `generating` | escreve | `supabase/functions/email-composer-bulk/index.ts` |
| `status` | `good` | compara, escreve | `src/components/customer-success/ChurnRiskDetailDialog.tsx`<br>`src/components/customer-success/CustomerSuccessHub.tsx`<br>`src/hooks/useCustomerSuccess.ts`<br>`supabase/functions/customer-success-hub/fator-suporte.ts`<br>`supabase/functions/customer-success-hub/fator-suporte_test.ts`<br>… +1 |
| `status` | `healthy` | compara, escreve | `src/components/atoms/SystemHealthBadge.tsx`<br>`src/components/pipeline-pulse/pulseHelpers.ts`<br>`src/pages/AccountBasedSelling.tsx`<br>`supabase/functions/territory-optimization/index.ts` |
| `status` | `high` | compara | `src/components/dashboard/modules/OverviewModule.tsx`<br>`src/components/sdr/PredictiveSuccessMap.tsx` |
| `status` | `hmac_mismatch` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `hmac_missing` | escreve | `supabase/functions/receive-quote-sync/index.ts` |
| `status` | `hot` | escreve | `supabase/functions/run-retry-tests/contract_test.ts` |
| `status` | `identified` | compara, escreve, filtra | `supabase/functions/customer-success-360/index.ts`<br>`supabase/functions/expansion-detector/index.ts` |
| `status` | `idle` | compara, escreve | `src/components/admin/connections/SmokeTestChecklist.tsx`<br>`src/components/admin/connections/smokeTestHelpers.ts`<br>`src/components/dashboard/DevKpiDebugPanel.tsx` |
| `status` | `ignored` | compara, escreve | `supabase/functions/run-retry-tests/index.ts` |
| `status` | `ignored_event` | escreve | `supabase/functions/_shared/webhook-inbound-log_test.ts` |
| … +243 linhas — lista completa em `context.json` | | | |

### E.4 Enums e listas de valores

| Nome | Valores | Onde |
|---|---|---|
| task_priority | `high`, `medium`, `low`, `urgent` | banco |
| task_status | `pending`, `in_progress`, `completed`, `cancelled` | banco |
| task_type | `call`, `meeting`, `follow_up`, `email`, `proposal`, `other`, `discount` | banco |
| activity_type | `call`, `email`, `meeting`, `linkedin`, `whatsapp`, `other`, `note` | banco |
| activity_outcome | `connected`, `no_answer`, `scheduled`, `voicemail`, `busy`, `callback`, `not_interested`, `qualified` | banco |
| salesperson_role | `sdr`, `closer`, `hybrid` | banco |
| app_role | `admin`, `manager`, `salesperson`, `coordenador_comercial`, `coordenador_financeiro` | banco |
| sales_league | `bronze`, `silver`, `gold`, `diamond` | banco |
| task_difficulty | `easy`, `medium`, `hard`, `epic` | banco |
| task_assignment_status | `pending`, `in_progress`, `submitted`, `approved`, `rejected` | banco |
| integration_kind | `database`, `bitrix24`, `n8n`, `mcp`, `webhook`, `other` | banco |
| integration_source | `db`, `env`, `secret` | banco |
| integration_health_status | `success`, `failure`, `degraded`, `pending` | banco |
| integration_trigger | `manual`, `auto` | banco |
| integration_kind_novo | `database`, `n8n`, `mcp`, `webhook`, `other` | banco |
| SituacaoDoDuelo | atras \| empatado \| a_frente | `src/components/activities/duelo.ts` |
| Severidade | morta \| atrasada \| processando \| na_fila | `src/components/admin/filasTravadas.ts` |
| CredentialsSource | all \| db \| env \| secret | `src/components/admin/connections/CredentialsSourceContext.ts` |
| HealthStatusFilter | all \| healthy \| warning \| failing | `src/components/admin/connections/CredentialsSourceContext.ts` |
| OPCOES_JANELA_HORAS | { valor: '1', rotulo: 'Última hora' }, { valor: '6', rotulo: 'Últimas 6 horas' }, { valor: '24', rotulo: 'Últimas 24 horas' }, { valor: '168', rotulo: 'Últimos 7 dias' }, { valor: '720', rotulo: 'Últimos 30 dias' }, | `src/components/admin/saude-operacional/comum.tsx` |
| TaskDifficulty | easy \| medium \| hard \| epic | `src/components/admin/task-console/taskConsoleHelpers.ts` |
| TaskAssignmentStatus | pending \| in_progress \| submitted \| approved \| rejected | `src/components/admin/task-console/taskConsoleHelpers.ts` |
| RecurrenceRule | daily \| weekly \| monthly | `src/components/admin/task-console/taskConsoleHelpers.ts` |
| AgentType | qualify_lead \| build_proposal \| schedule_followup \| enrich_client \| recover_cold_lead | `src/components/agents/agentHelpers.ts` |
| AgentTargetType | lead \| client \| deal \| activity | `src/components/agents/agentHelpers.ts` |
| PeriodFilter | all \| week \| month \| 3months | `src/components/assistant/constants.ts` |
| SkillKey | discovery \| qualification \| objection_handling \| closing \| prospecting \| negotiation | `src/components/coaching/skills/skillGapHelpers.ts` |
| SkillLevel | beginner \| intermediate \| advanced \| expert | `src/components/coaching/skills/skillGapHelpers.ts` |
| SkillTrend | improving \| stable \| declining | `src/components/coaching/skills/skillGapHelpers.ts` |
| ArenaCategoryId | all \| ranking \| competitions \| profile \| broadcast \| tools | `src/components/competitive/ArenaCategoryHub.tsx` |
| CampoLiga | name \| icon \| tier \| promotion_slots \| demotion_slots | `src/components/competitive/ligaForm.ts` |
| TipoPremio | xp \| power_up \| badge | `src/components/competitive/premioForm.ts` |
| CampoPremio | label \| prize_value \| color \| probability \| is_active | `src/components/competitive/premioForm.ts` |
| ConvSource | call \| email \| meeting \| whatsapp | `src/components/conversation-intelligence/conversationHelpers.ts` |
| CoachingCategory | opening \| discovery \| objection \| closing \| talk_ratio \| pace \| empathy \| other | `src/components/conversational/coachingHelpers.ts` |
| CoachingSeverity | info \| warning \| critical | `src/components/conversational/coachingHelpers.ts` |
| CoachingStatus | pending \| accepted \| dismissed \| practiced | `src/components/conversational/coachingHelpers.ts` |
| MomentType | objection \| buying_signal \| price_mention \| discount_request \| churn_signal \| competitor \| commitment \| next_step | `src/components/conversational/criticalMomentsHelpers.ts` |
| MomentSeverity | low \| medium \| high \| critical | `src/components/conversational/criticalMomentsHelpers.ts` |
| MomentStatus | new \| acknowledged \| actioned \| dismissed | `src/components/conversational/criticalMomentsHelpers.ts` |
| IntentType | buying_signal \| objection \| comparison \| technical \| closing \| followup | `src/components/conversational/intentHelpers.ts` |
| Sentiment | positive \| neutral \| negative \| mixed | `src/components/conversational/meetingSummaryHelpers.ts` |
| TomDoSentimento | positivo \| neutro \| negativo \| sem_dados | `src/components/conversational/resumoSentimento.ts` |
| FaixaDoBenchmark | abaixo_p25 \| p25_p50 \| p50_p75 \| acima_p75 | `src/components/conversational/coaching/coachingConfig.ts` |
| TIPOS_DE_ACAO | { valor: 'battlecard', rotulo: 'Battle card' }, { valor: 'material', rotulo: 'Material de apoio' }, { valor: 'script', rotulo: 'Script / roteiro' }, | `src/components/conversational/coaching/coachingConfig.ts` |
| ScorecardHealth | poor \| fair \| good \| excellent | `src/components/conversational/coaching/coachingHelpers.ts` |
| DIMENSOES_DO_SCORECARD | 'talk', 'questions', 'objections', 'sentiment', 'moments', | `src/components/conversational/coaching/coachingHelpers.ts` |
| ObjectionType | price \| timing \| authority \| need \| competition \| trust \| other | `src/components/conversational/objections/objectionHelpers.ts` |
| QuestionCategory | open \| closed \| discovery \| impact \| leading \| other | `src/components/conversational/questions/questionHelpers.ts` |
| BucketPedido | delivered \| cancelled \| pending | `src/components/customer-success/cs360HubUtils.ts` |
| ORDEM_DO_FUNIL | 'lead', 'pending', 'prospecting', 'qualified', 'proposal', 'negotiation', | `src/components/dashboard/widgets/pipelineFunnel.ts` |
| DMURole | decision_maker \| economic_buyer \| champion \| influencer \| user \| blocker \| unknown | `src/components/deal-intelligence/committeeHelpers.ts` |
| InfluenceLevel | low \| medium \| high | `src/components/deal-intelligence/committeeHelpers.ts` |
| Sentiment | positive \| neutral \| negative | `src/components/deal-intelligence/committeeHelpers.ts` |
| CoverageTier | weak \| partial \| strong \| complete | `src/components/deal-intelligence/committeeHelpers.ts` |
| Severity | low \| medium \| high \| critical | `src/components/deal-intelligence/conversionHelpers.ts` |
| VelocityStatus | ahead \| on_track \| slow \| stalled | `src/components/deal-intelligence/velocityHelpers.ts` |
| ConfidenceTier | low \| medium \| high | `src/components/deal-intelligence/velocityHelpers.ts` |
| StageSeverity | watch \| stuck \| critical | `src/components/deal-intelligence/velocity/velocityHelpers.ts` |
| Severity | info \| opportunity \| risk | `src/components/deal-intelligence/winloss/winLossHelpers.ts` |
| DISPOSITION_OPTIONS | { value: 'connected', label: 'Conectou', icon: Phone, color: 'text-success' }, { value: 'voicemail', label: 'Caixa postal', icon: Voicemail, color: 'text-info' }, { value: 'no_answer', label: 'Não atendeu', icon: PhoneMissed, color: 'text-warning' }, { value: 'busy', label: 'Ocupado', icon: PhoneOff … | `src/components/dialer/dialerHelpers.ts` |
| OUTCOME_OPTIONS | { value: 'meeting_set', label: 'Reunião marcada', icon: CalendarCheck, color: 'text-success', }, { value: 'interested', label: 'Interessado', icon: ThumbsUp, color: 'text-success' }, { value: 'not_interested', label: 'Não interessado', icon: ThumbsDown, color: 'text-destructive', }, { value: 'callba … | `src/components/dialer/dialerHelpers.ts` |
| STRATEGY_OPTIONS | { value: 'hybrid', label: 'Híbrido (recomendado)' }, { value: 'score', label: 'Score de email' }, { value: 'recency', label: 'Recência (esfriando)' }, { value: 'send_time', label: 'Horário ideal' }, | `src/components/dialer/dialerHelpers.ts` |
| ComposeGoal | intro \| follow_up \| meeting \| reactivation \| breakup \| proposal \| thanks | `src/components/email/aiEmailHelpers.ts` |
| ComposeTone | formal \| casual \| consultivo \| direto | `src/components/email/aiEmailHelpers.ts` |
| ComposeLanguage | pt-BR \| en | `src/components/email/aiEmailHelpers.ts` |
| ComposeLength | short \| medium \| long | `src/components/email/aiEmailHelpers.ts` |
| RecipientType | client \| contact \| manual | `src/components/email/aiEmailHelpers.ts` |
| AccountTier | tier1 \| tier2 \| tier3 | `src/components/engagement/Account/accountHelpers.ts` |
| TONE_OPTIONS | { value: 'consultivo', label: 'Consultivo' }, { value: 'direto', label: 'Direto' }, { value: 'casual', label: 'Casual' }, { value: 'formal', label: 'Formal' }, | `src/components/engagement/BulkComposer/bulkComposerHelpers.ts` |
| LANGUAGE_OPTIONS | { value: 'pt-BR', label: 'Português (BR)' }, { value: 'en', label: 'English' }, | `src/components/engagement/BulkComposer/bulkComposerHelpers.ts` |
| EngagementTier | cold \| warm \| hot \| champion | `src/components/engagement/EmailScore/engagementScoreHelpers.ts` |
| ScenarioKey | pessimistic \| realistic \| optimistic | `src/components/forecast/forecastHelpers.ts` |
| MARCOS_DE_STREAK | { dias: 30, titulo: 'Mestre da Consistência', icone: '👑', xp: 1000 }, { dias: 14, titulo: 'Duas Semanas de Fogo', icone: '🌟', xp: 400 }, { dias: 7, titulo: 'Semana Perfeita', icone: '⚡', xp: 150 }, { dias: 3, titulo: 'Iniciante Dedicado', icone: '🔥', xp: 50 }, | `src/components/gamification/decidirCelebracao.ts` |
| ICPMatchOverride | auto \| sim \| nao | `src/components/icp/ICPEditDialog.tsx` |
| ViewMode | sdr \| closer \| gestao | `src/components/layout/sidebar/sidebarMenuData.ts` |
| LeadConnectionStatus | connected \| connecting \| error | `src/components/lead-scoring/scoring-ui.tsx` |
| SUGGESTED_QUESTIONS | 'Quanto vendi em março?', 'Minha taxa de conversão essa semana', 'Top 5 clientes do trimestre', 'Quantas atividades fiz nos últimos 7 dias', 'Receita por categoria este mês', 'Pipeline aberto agora', | `src/components/nlq/nlqHelpers.ts` |
| OrderStatus | pending \| confirmed \| preparing \| shipped \| delivered \| cancelled | `src/components/orders/orderHelpers.ts` |
| CreditStatus | nao_aplicavel \| aguardando_credito \| aprovado \| reprovado | `src/components/orders/orderHelpers.ts` |
| RaceFlag | green \| yellow \| red \| checkered | `src/components/race/RaceControlPanel.tsx` |
| LiveryPattern | solid \| stripes \| flames \| checkers \| dots \| pride-rainbow \| pride-rainbow-diagonal \| pride-trans \| pride-bi | `src/components/race/raceColors.ts` |
| CampoEscuderia | name \| emoji \| color_primary \| color_secondary | `src/components/race/admin/escuderias.ts` |
| FrequenciaDoAgendamento | daily \| weekly \| monthly | `src/components/reporting/reportSchedulePure.ts` |
| FormatoDoAgendamento | csv \| xlsx \| pdf | `src/components/reporting/reportSchedulePure.ts` |
| SituacaoDoLink | ativo \| revogado \| expirado | `src/components/reporting/reportSchedulePure.ts` |
| DIAS_DA_SEMANA | 'Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', | `src/components/reporting/reportSchedulePure.ts` |
| ScheduleFrequency | daily \| weekly \| monthly | `src/components/reporting/scheduledReportHelpers.ts` |
| ScheduleFormat | csv \| json | `src/components/reporting/scheduledReportHelpers.ts` |
| SemanticEntityType | client \| lead \| deal \| activity \| call_recording \| note \| email_message \| whatsapp_message \| proposal \| task \| playbook | `src/components/semantic/semanticSearchHelpers.ts` |
| EmailGoal | intro \| follow_up \| meeting \| reactivation \| breakup | `src/components/sequences/emailComposerHelpers.ts` |
| EmailTone | formal \| casual \| consultivo \| direto | `src/components/sequences/emailComposerHelpers.ts` |
| EmailLanguage | pt-BR \| en | `src/components/sequences/emailComposerHelpers.ts` |
| EmailLength | short \| medium \| long | `src/components/sequences/emailComposerHelpers.ts` |
| AcessoPainelVendedorTipo | ok \| id-invalido \| sem-acesso | `src/components/vendedor/AcessoPainelVendedor.tsx` |
| PeriodFilter | week \| month \| quarter | `src/components/vendedores/PeriodFilter.tsx` |
| SalespersonRole | sdr \| closer \| hybrid | `src/components/vendedores/SalespersonForm.tsx` |
| DeployEnv | production \| preview \| development \| local | `src/config/deployEnv.ts` |
| SaleStatus | pending \| lead \| prospecting \| qualified \| proposal \| negotiation \| completed \| won \| closed \| lost \| cancelled \| archived \| open | `src/constants/index.ts` |
| WON_SALE_STATUSES | 'completed', 'won', 'closed' | `src/constants/index.ts` |
| LOST_SALE_STATUSES | 'lost', 'cancelled' | `src/constants/index.ts` |
| OPEN_SALE_STATUSES | 'lead', 'prospecting', 'qualified', 'proposal', 'negotiation', 'pending', | `src/constants/index.ts` |
| OPEN_SALE_STATUSES_QUERY | ...OPEN_SALE_STATUSES, 'open' | `src/constants/index.ts` |
| PROSPECT_SALE_STATUSES | 'lead', 'pending', 'qualified', 'prospecting', | `src/constants/index.ts` |
| CircuitState | CLOSED \| OPEN \| HALF_OPEN | `src/hooks/circuitBreakerUtils.ts` |
| ConvertQuoteErrorCode | NOT_AUTHENTICATED \| QUOTE_NOT_FOUND \| FORBIDDEN \| INVALID_STATUS \| INVALID_TOTAL \| EMPTY_ITEMS \| TOTAL_MISMATCH \| UNKNOWN | `src/hooks/quoteErrorMessages.ts` |
| BenchmarkPeriod | mom \| qoq \| yoy | `src/hooks/useBenchmarkData.ts` |
| ContactUrgency | critical \| high \| medium \| low | `src/hooks/useClientsNeedingContact.ts` |
| PeriodFilter | week \| month \| quarter | `src/hooks/useCloserMetrics.ts` |
| AwardStatus | pending \| paid \| cancelled | `src/hooks/useCommissionBonusAwards.ts` |
| BonusType | first_sale \| milestone \| ranking \| streak \| other | `src/hooks/useCommissionBonuses.ts` |
| BonusKind | fixed \| percentage | `src/hooks/useCommissionBonuses.ts` |
| CommissionStatus | pending \| approved \| paid \| cancelled | `src/hooks/useCommissions.ts` |
| MomentSeverity | low \| medium \| high \| critical | `src/hooks/useCriticalMoments.ts` |
| MomentStatus | new \| acknowledged \| actioned \| dismissed | `src/hooks/useCriticalMoments.ts` |
| AccentColor | purple \| blue \| green \| orange \| pink \| cyan \| amber \| rose | `src/hooks/useCustomTheme.ts` |
| ThemeMode | light \| dark \| system | `src/hooks/useCustomTheme.ts` |
| QuestionType | general \| analysis \| objections \| closing \| strategy | `src/hooks/useDealChatHistory.ts` |
| ProbabilitySource | servidor \| estimativa | `src/hooks/useDealProbability.ts` |
| TimelineEventType | activity \| stage_change \| task_completed \| outcome \| chat | `src/hooks/useDealTimeline.ts` |
| LeadScoreSource | server \| local \| local-fallback | `src/hooks/useLeadScoring.ts` |
| LeadSource | linkedin \| referral \| inbound \| outbound \| event \| website \| paid_ads \| other | `src/hooks/useLeadSourceAnalysis.ts` |
| Channel | whatsapp \| email \| linkedin \| sms \| phone | `src/hooks/useMultichannel.ts` |
| NotificationCategory | general \| sales \| goals \| gamification \| security \| system \| team \| ai \| approval \| commission | `src/hooks/useNotifications.ts` |
| NotificationPriority | low \| medium \| high \| critical | `src/hooks/useNotifications.ts` |
| PipelineStageId | lead \| qualified \| proposal \| negotiation \| won \| lost \| archived | `src/hooks/usePipeline.ts` |
| CoverageHealth | critical \| weak \| healthy \| strong | `src/hooks/usePipelineCoverage.ts` |
| PricingHealth | excellent \| healthy \| warning \| critical | `src/hooks/usePricingIntelligence.ts` |
| PUSH_CATEGORIES | 'sdr_alerts', 'security', 'milestones', 'streaks', 'urgent_tasks', | `src/hooks/usePushPreferences.ts` |
| CHAVES_QUE_LEEM_DESFECHO | 'deal-timeline', 'competency-data', 'salesperson-coaching', 'bi-closer', 'performance-comparison', 'self-benchmark', 'icp-performance-stats', | `src/hooks/useRegistrarPerda.ts` |
| PeriodFilter | week \| month \| quarter | `src/hooks/useSDRActivityTrend.ts` |
| ViewMode | activity \| comparison | `src/hooks/useSDRActivityTrend.ts` |
| ActivityTypeFilter | all \| call \| email \| meeting \| linkedin \| whatsapp | `src/hooks/useSDRActivityTrend.ts` |
| SDRAlertSoundType | warning \| notification \| gentle \| chime \| none | `src/hooks/useSDRAlertSoundSettings.ts` |
| PeriodFilter | week \| month \| quarter | `src/hooks/useSDRMetrics.ts` |
| SecurityAlertSoundType | alarm \| siren \| beep \| urgent \| none | `src/hooks/useSecurityAlertSoundSettings.ts` |
| SoundType | fanfare \| chime \| bell \| success \| none | `src/hooks/useSoundSettings.ts` |
| SyncStatus | idle \| loading \| syncing \| synced \| offline \| error | `src/hooks/useSyncedSetting.ts` |
| SystemSoundType | ding \| pop \| chime \| swoosh \| none | `src/hooks/useSystemSoundSettings.ts` |
| TerritoryHealth | excellent \| healthy \| warning \| critical | `src/hooks/useTerritoryOptimization.ts` |
| TerritoryStatus | healthy \| underserved \| overloaded \| stagnant \| unowned | `src/hooks/useTerritoryOptimization.ts` |
| RecommendationPriority | high \| medium \| low | `src/hooks/useTerritoryOptimization.ts` |
| AppRole | admin \| manager \| coordenador_comercial \| coordenador_financeiro \| salesperson | `src/hooks/useUserRoles.ts` |
| StatusDoOutbox | pending \| processing \| delivered \| dead | `src/hooks/useWebhookOutbox.ts` |
| TriggerType | deal_stagnant \| stage_change \| task_overdue \| no_activity \| proposal_opened \| price_clicked_repeatedly | `src/hooks/useWorkflowRules.ts` |
| ActionType | create_task \| send_notification \| change_stage \| add_note \| call_now | `src/hooks/useWorkflowRules.ts` |
| AccountTier | strategic \| enterprise \| mid_market \| smb | `src/hooks/abm/useAccounts.ts` |
| BuyingRole | decision_maker \| champion \| influencer \| blocker \| user \| technical | `src/hooks/abm/useAccounts.ts` |
| MetricaDeAlertaSDR | rejection_rate \| no_answer_rate \| low_activity | `src/hooks/activities/sdrAlertConfigsHelpers.ts` |
| ActivityType | call \| email \| meeting \| linkedin \| whatsapp \| note \| other | `src/hooks/activities/useActivities.ts` |
| ActivityOutcome | connected \| no_answer \| scheduled \| voicemail \| busy \| callback \| not_interested \| qualified \| bad_timing \| wrong_person \| unsubscribed | `src/hooks/activities/useActivities.ts` |
| RankingApiMethod | GET \| POST \| PUT | `src/hooks/admin/rankingApiCatalog.ts` |
| CreditOutboxStatus | pending \| processing \| delivered \| dead | `src/hooks/admin/useCreditAnalysis.ts` |
| SOFT_DELETE_TABLES | 'clients', 'activities', 'products', 'suppliers', 'teams', 'sales', | `src/hooks/admin/useDeletedRecords.ts` |
| InviteRole | salesperson \| manager \| admin | `src/hooks/admin/useInviteUser.ts` |
| SituacaoRegistro | apagado \| ativo \| desconhecido | `src/hooks/admin/useSaudeOperacional.ts` |
| CHAVE_SAUDE | 'admin', 'saude-operacional' | `src/hooks/admin/useSaudeOperacional.ts` |
| V4DeadLetterStatus | pending \| exhausted \| resolved | `src/hooks/admin/useV4Callbacks.ts` |
| AssistantMode | briefing \| chat \| proactive_nudge | `src/hooks/assistant/usePersonalAssistantHelpers.ts` |
| ROTAS_ISENTAS_DE_MFA | '/configuracoes', '/auth', '/acesso-negado', '/seguranca', | `src/hooks/auth/useMfaEnforcement.ts` |
| TriggerType | deal_created \| stage_changed \| activity_logged \| scheduled \| manual \| no_activity_days \| proposal_opened \| price_clicked | `src/hooks/automation/useAutomationWorkflows.ts` |
| ActionType | create_task \| send_notification \| update_stage \| log_activity \| assign_owner \| create_call_now_task | `src/hooks/automation/useAutomationWorkflows.ts` |
| PeriodType | today \| yesterday \| last_week \| this_month \| last_month \| last_quarter \| last_semester \| last_year \| this_year \| custom | `src/hooks/bi/useBIFilters.ts` |
| VarianteAb | a \| b | `src/hooks/cadences/abVariante.ts` |
| CADENCE_CHANNEL_TYPES | 'email', 'call', 'linkedin', 'whatsapp', 'meeting', 'other', | `src/hooks/cadences/useCadenceChannelStats.ts` |
| ActionType | email \| call \| linkedin \| whatsapp \| meeting \| task \| other | `src/hooks/cadences/useCadenceQueries.ts` |
| CadenceStatus | active \| paused \| completed \| cancelled | `src/hooks/cadences/useCadenceQueries.ts` |
| CadenceTaskStatus | pending \| completed \| skipped | `src/hooks/cadences/useCadenceQueries.ts` |
| CadenceReportPeriod | weekly \| monthly \| quarterly | `src/hooks/cadences/useCadenceReport.ts` |
| CADENCE_CHANNELS | 'whatsapp', 'call', 'email', 'linkedin', 'meeting', 'other', | `src/hooks/cadences/useCadenceReport.ts` |
| CadenceChangeKind | criacao \| edicao \| duplicacao \| ativacao \| desativacao | `src/hooks/cadences/useCadenceVersions.ts` |
| AgendaEventType | reminder \| follow_up \| meeting \| call \| task | `src/hooks/calendar/useAgendaEvents.ts` |
| AgendaEventStatus | pending \| in_progress \| completed \| cancelled | `src/hooks/calendar/useAgendaEvents.ts` |
| AgendaEventPriority | low \| medium \| high \| urgent | `src/hooks/calendar/useAgendaEvents.ts` |
| CoachingSeverity | low \| medium \| high \| critical | `src/hooks/coaching/useCoachingOpportunities.ts` |
| CoachingSkillFocus | discovery \| qualification \| objection_handling \| closing \| prospecting \| negotiation | `src/hooks/coaching/useCoachingOpportunities.ts` |
| CoachingSessionStatus | scheduled \| completed \| canceled | `src/hooks/coaching/useCoachingSessions.ts` |
| PoliticaTipo | frete \| prazo | `src/hooks/comercial/useComercialPoliticas.ts` |
| OPERADORES | { valor: 'igual', rotulo: 'igual a' }, { valor: 'diferente', rotulo: 'diferente de' }, { valor: 'maior', rotulo: 'maior que' }, { valor: 'maior_igual', rotulo: 'maior ou igual a' }, { valor: 'menor', rotulo: 'menor que' }, { valor: 'menor_igual', rotulo: 'menor ou igual a' }, { valor: 'entre', rotul … | `src/hooks/comercial/useComercialPoliticas.ts` |
| TipoDeExcecao | prazo \| frete \| pedido_minimo | `src/hooks/comercial/usePedirExcecaoComercial.ts` |
| LiveInsightType | battlecard \| objection \| sentiment \| competitor | `src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| TRIGGER_TYPES | 'tier', 'health_score', 'usage_threshold' | `src/hooks/customer-success/useExpansionPlaybooks.ts` |
| OnboardingJourneyStatus | not_started \| in_progress \| completed \| stalled | `src/hooks/customer-success/useOnboardingJourneys.ts` |
| KPIPeriod | week \| current_month \| last_month \| quarter \| year | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| HealthTier | healthy \| watch \| at_risk \| critical | `src/hooks/deal-intelligence/useDealHealth.ts` |
| DeliveryHealth | ok \| lento \| travado \| falhando | `src/hooks/email/campaignDeliveryHelpers.ts` |
| DraftFailureStatus | permanent \| exhausted \| scheduled \| pending | `src/hooks/email/failedDraftsHelpers.ts` |
| EngagementTrendDirection | subiu \| caiu \| estavel | `src/hooks/engagement/useEmailEngagementScore.ts` |
| EngagementTier | cold \| warm \| hot \| on_fire | `src/hooks/engagement/useEngagementScore.ts` |
| ContactType | lead \| client | `src/hooks/engagement/useEngagementScore.ts` |
| EXPERIMENTOS_KEY | 'experiments' | `src/hooks/experiments/useExperiments.ts` |
| SituacaoDaAposta | em_andamento \| ganha_pendente \| vencida_pendente \| resolvida | `src/hooks/gamification/apostasHelpers.ts` |
| MovimentoDeLiga | promovido \| rebaixado \| manteve | `src/hooks/gamification/leagueHistoryHelpers.ts` |
| LeagueTier | bronze \| silver \| gold \| diamond \| legendary | `src/hooks/gamification/useLeagues.ts` |
| ChannelKind | whatsapp \| sms | `src/hooks/multichannel/useChannelCredentials.ts` |
| ProviderKind | twilio \| meta_cloud \| zapi \| messagebird \| evolution | `src/hooks/multichannel/useChannelCredentials.ts` |
| StatusAlteracao | em_aprovacao \| aguardando_cliente \| aplicada \| recusada \| cancelada | `src/hooks/orders/useAlteracaoPedido.ts` |
| AREAS | 'comercial', 'compras', 'financeiro', 'arte_final' | `src/hooks/orders/useAlteracaoPedido.ts` |
| CaminhoDoCancelamento | direto \| gestao \| direcao \| nao_cancela | `src/hooks/orders/useCancelamentoPedido.ts` |
| SituacaoFrente | pendente \| em_andamento \| concluida \| cancelada | `src/hooks/orders/useDevolucao.ts` |
| TipoCaso | devolucao \| troca | `src/hooks/orders/useDevolucao.ts` |
| FRENTES | 'logistica', 'nota', 'reposicao' | `src/hooks/orders/useDevolucao.ts` |
| StatusEnvioParcial | pendente \| autorizado \| recusado \| cancelado | `src/hooks/orders/useEnvioParcial.ts` |
| QuickActionId | recompute-health \| route-pending-leads \| refresh-forecast \| analyze-recent-calls | `src/hooks/pipeline-pulse/useQuickAction.ts` |
| OrigemEstoque | ajuste \| movimentacao | `src/hooks/products/useProductStockLog.ts` |
| CANAIS_DA_RESPOSTA | { value: 'whatsapp', label: 'WhatsApp' }, { value: 'email', label: 'E-mail' }, { value: 'telefone', label: 'Telefone' }, { value: 'reuniao', label: 'Reunião' }, | `src/hooks/quotes/useMudancasPedidas.ts` |
| RaceViewMode | focus \| immersive \| competitive \| analysis | `src/hooks/race/racePreferences.ts` |
| REACTION_EMOJIS | '🔥', '👏', '😱', '🚀' | `src/hooks/race/useRaceReactions.ts` |
| MetricCode | sales_value \| markup_pct \| new_clients_activated \| routine_compliance \| stakeholders_captured \| conversations_initiated \| sales_value_originated | `src/hooks/race/useRaceScoringRules.ts` |
| RoleType | closer \| sdr | `src/hooks/race/useRaceSeasonByRole.ts` |
| RaceSoundType | boost \| overtake \| checkpoint \| victory \| countdown \| pitstop \| powerup \| leader_takeover \| combo_tier \| season_end | `src/hooks/race/useRaceSounds.ts` |
| RaceViewMode | focus \| immersive \| competitive \| analysis | `src/hooks/race/useRaceViewMode.ts` |
| TrackCondition | sunny \| cloudy \| rainy \| storm | `src/hooks/race/useTrackConditions.ts` |
| ReportEntity | sales \| accounts \| activities \| leads \| salespeople \| clients \| cross | `src/hooks/reporting/reportBuilderHelpers.ts` |
| FilterOp | eq \| neq \| gt \| gte \| lt \| lte \| like \| ilike \| in \| is | `src/hooks/reporting/reportBuilderHelpers.ts` |
| VizType | table \| bar \| line \| pie \| funnel \| heatmap \| kpi | `src/hooks/reporting/reportBuilderHelpers.ts` |
| CrossBaseEntity | sales \| activities \| leads | `src/hooks/reporting/reportBuilderHelpers.ts` |
| CrossJoinableEntity | accounts \| salespeople \| clients \| sales | `src/hooks/reporting/reportBuilderHelpers.ts` |
| CohortMetric | orders \| revenue | `src/hooks/reporting/useCohortRetention.ts` |
| ReportPeriod | weekly \| monthly | `src/hooks/reports/salesReportHelpers.ts` |
| MIN_SAMPLE_OPTIONS | 1, 3, 5 | `src/hooks/reports/useMarkupMinSamplePreference.ts` |
| RiskLevel | safe \| on_track \| at_risk \| critical | `src/hooks/revenue/useQuotaAttainment.ts` |
| QuotaRiskLevel | safe \| on_track \| at_risk \| critical | `src/hooks/revenue/useQuotaAttainmentPredictor.ts` |
| QuotaActionType | close_deal \| generate_pipeline \| increase_ticket \| accelerate_stage | `src/hooks/revenue/useQuotaAttainmentPredictor.ts` |
| ForecastCategory | commit \| best_case \| pipeline \| omitted \| closed | `src/hooks/revenue/useRevenueIntelligenceHub.ts` |
| ForecastPeriodType | week \| month \| quarter | `src/hooks/revenue-intelligence/useRevenueForecast.ts` |
| ForecastCategory | commit \| best \| upside \| omitted | `src/hooks/revenue-intelligence/useRevenueForecast.ts` |
| SalespersonRole | sdr \| closer \| hybrid | `src/hooks/sales/useSalespeople.ts` |
| ResponseMode | text \| audio \| both | `src/hooks/sales/useSalespersonPreferences.ts` |
| SEVERITIES | 'critical', 'high', 'medium', 'low' | `src/hooks/security/useSecurityEvents.ts` |
| EntidadeIndexavel | client \| lead \| deal \| activity \| call_recording | `src/hooks/semantic/useMarkEntityForReindex.ts` |
| EnrollableContactType | client \| lead | `src/hooks/sequences/useEnrollableContacts.ts` |
| SupplierOrderStatus | pending \| confirmed \| shipped \| delivered \| cancelled | `src/hooks/suppliers/useSupplierOrders.ts` |
| TaskPriority | low \| medium \| high \| urgent | `src/hooks/tasks/types.ts` |
| TaskType | call \| email \| meeting \| follow_up \| other \| proposal \| discount \| linkedin \| whatsapp | `src/hooks/tasks/types.ts` |
| TaskStatus | pending \| in_progress \| completed \| cancelled | `src/hooks/tasks/types.ts` |
| AtRiskPresetId | all \| low \| medium \| high \| critical | `src/hooks/win-loss/atRiskPresets.ts` |
| ChunkStatus | pending \| running \| succeeded \| failed \| cancelled | `src/hooks/win-loss/useAsyncReplayQueue.ts` |
| RiskSeverity | low \| medium \| high \| critical | `src/hooks/win-loss/useAtRiskFromPatterns.ts` |
| MotivoSemAssinante | no_active_subscriptions \| no_event_match \| desconhecido | `src/hooks/win-loss/useBroadcastSemAssinante.ts` |
| SEM_ASSINANTE_KEY | 'winloss-dispatch-metrics', 'sem-assinante' | `src/hooks/win-loss/useBroadcastSemAssinante.ts` |
| DEFAULT_LAYOUT | 'kpi', 'next-best', 'trend', 'matrix', 'cycle', 'loss-flow', 'cohort', 'win-by-hour', 'salespeople', 'competitors', 'script-ab', 'scenarios', 'icp', 'sentiment', 'season', 'at-risk', // 'insights' nao entra: o painel fica fixo no rodape porque tem ancora // de deep-link (#wl-insights) e animacao de … | `src/hooks/win-loss/useUserDashboardLayout.ts` |
| WebhookAlertKind | consecutive_failures \| high_retry_rate \| attempts_exhausted | `src/hooks/win-loss/useWebhookAlerts.ts` |
| DeadLetterStatus | pending \| replaying \| replayed \| archived | `src/hooks/win-loss/useWebhookDeadLetters.ts` |
| WebhookStatsWindow | 24h \| 7d \| 30d | `src/hooks/win-loss/useWebhookDeliveryStats.ts` |
| TimelineSource | delivery \| dead_letter \| alert | `src/hooks/win-loss/useWebhookTimeline.ts` |
| BandMode | see \| pi95 | `src/hooks/win-loss/useWinLossScenarios.ts` |
| WLGranularity | week \| month | `src/hooks/win-loss/useWinLossViewPrefs.ts` |
| PrioridadeFollowUp | alta \| media \| baixa | `src/lib/cadenciaHorasUteis.ts` |
| CsvDelimiter | , \| ; \| \t | `src/lib/csv.ts` |
| MarkupTier | excellent \| healthy \| critical \| unknown | `src/lib/markupHelpers.ts` |
| EstadoEspectador | carregando \| pronto \| erro \| sem-acesso | `src/lib/raceSpectator.ts` |
| OrigemPremissa | configurado \| padrao | `src/lib/roiPremissas.ts` |
| CHAVES_PREMISSAS_ROI | CHAVE_SALARIO_ROI, CHAVE_LTV_ROI | `src/lib/roiPremissas.ts` |
| AcessoPainelVendedor | ok \| id-invalido \| sem-acesso | `src/lib/vendedorAcesso.ts` |
| XP_CONFIG_KEYS | 'xp.level_thresholds', 'xp.level_info', 'xp.rewards', | `src/lib/xpLevels.ts` |
| FaixaDeSaude | critica \| risco \| estavel \| excelente | `src/lib/customerSuccess/saudeDoClienteV2.ts` |
| DECISOES | 'adotar', 'descartar', 'repetir' | `src/lib/experiments/registroDeDecisao.ts` |
| Severidade | ok \| atencao \| critico | `src/lib/ops/saudeOperacional.ts` |
| SituacaoMigracao | ok \| falha \| pendente | `src/lib/ops/saudeOperacional.ts` |
| OUTCOMES_ENTRADA | 'accepted', 'duplicate', 'rejected', 'error', 'ignored', | `src/lib/ops/saudeOperacional.ts` |
| OUTCOMES_REPLAY | 'replayed', 'skipped_locked', 'not_found_or_not_dead_letter', | `src/lib/ops/saudeOperacional.ts` |
| TABELAS_RESTAURAVEIS | 'clients', 'activities', 'products', 'suppliers', 'teams', | `src/lib/ops/saudeOperacional.ts` |
| REGRAS_CLEANUP_OLD_RECORDS | { tabela: 'audit_log', dias: 90 }, { tabela: 'user_2fa_log', dias: 90 }, { tabela: 'security_events', dias: 180 }, | `src/lib/ops/saudeOperacional.ts` |
| TABELAS_STALE_LOGS | 'access_denied_logs', 'geo_access_logs', 'rate_limit_logs', 'email_tracking_events', 'login_attempts', 'error_logs', 'duplicate_block_logs', 'mfa_verification_attempts', 'page_analytics', | `src/lib/ops/saudeOperacional.ts` |
| StageState | done \| current \| pending \| blocked \| unmonitored | `src/lib/orderTracking/stages.ts` |
| Confianca | low \| medium \| high | `src/lib/pipeline/calibracaoDeProbabilidade.ts` |
| FlagDeCalibracao | overconfident \| underconfident \| aligned | `src/lib/pipeline/calibracaoDeProbabilidade.ts` |
| CoberturaDoComite | vazio \| fraca \| parcial \| forte | `src/lib/pipeline/comiteDeCompra.ts` |
| PAPEIS_DO_COMITE | 'decision_maker', 'economic_buyer', 'champion', 'influencer', 'user', 'blocker', | `src/lib/pipeline/comiteDeCompra.ts` |
| SENTIMENTOS | 'positive', 'neutral', 'negative' | `src/lib/pipeline/comiteDeCompra.ts` |
| CATEGORIAS_DE_FORECAST | 'commit', 'best_case', 'pipeline', 'omitted', 'closed', | `src/lib/pipeline/inspecaoDePipeline.ts` |
| STATUS_DA_QUALIFICACAO | 'pending', 'qualified', 'nurture', 'unqualified', | `src/lib/pipeline/qualificacaoMql.ts` |
| NivelDeRisco | low \| medium \| high | `src/lib/pipeline/riscoDoDeal.ts` |
| TIPOS_DE_SINAL | 'stagnation', 'no_contact', 'engagement_drop', 'price_resistance', 'competitor_mentioned', 'single_threaded', 'overdue_followup', | `src/lib/pipeline/riscoDoDeal.ts` |
| SEVERIDADES | 'low', 'medium', 'high', 'critical' | `src/lib/pipeline/riscoDoDeal.ts` |
| SeveridadeAlerta | abaixo_da_margem \| sem_custo | `src/lib/pricing/regrasDePreco.ts` |
| ClassificacaoSugerida | aprovacao \| recusa \| duvida \| indefinida | `src/lib/quotes/emailDeAprovacao.ts` |
| ErroAprovacaoCodigo | NOT_AUTHENTICATED \| QUOTE_NOT_FOUND \| FORBIDDEN \| ALREADY_APPROVED \| APPROVAL_EVIDENCE_REQUIRED \| APPROVAL_EVIDENCE_MISMATCH \| FREE_EMAIL_NEEDS_OVERRIDE \| PROVA_DE_OUTRA_VERSAO \| JUSTIFICATIVA_OBRIGATORIA \| EVIDENCE_NOT_FOUND \| NOT_FREE_EMAIL \| DUPLICADA \| UNKNOWN | `src/lib/quotes/emailDeAprovacao.ts` |
| EXTENSOES_ACEITAS | '.eml', '.msg', '.pdf' | `src/lib/quotes/emailDeAprovacao.ts` |
| EASE_F1_BRAKE | 0.16, 1, 0.3, 1 | `src/lib/race/easings.ts` |
| TIPOS_DE_PERIODO | 'week', 'month', 'quarter' | `src/lib/reports/coortesDeRetencao.ts` |
| NivelRisco | normal \| atencao \| bloqueado | `src/lib/security/lockoutPolicy.ts` |
| SEVERIDADES_EVENTO | 'low', 'medium', 'high', 'critical' | `src/lib/security/securityEvent.ts` |
| RiskSeverity | low \| medium \| high \| critical | `src/lib/winloss/atRiskFixtures.ts` |
| LSEIntensity | light \| strong \| edge | `src/lib/winloss/atRiskFixtures.ts` |
| RiskSeverity | low \| medium \| high \| critical | `src/lib/winloss/riskSeverity.ts` |
| ActionMatrixKind | matrix \| win-override \| default-fallback | `src/lib/winloss/riskSeverity.ts` |
| TipoDeNo | trigger \| condition \| action | `src/lib/workflows/nos.ts` |
| TIPOS_DE_ACAO | 'create_task', 'log_activity', 'update_stage' | `src/lib/workflows/nos.ts` |
| OPERADORES | { valor: 'eq', rotulo: 'é igual a' }, { valor: 'neq', rotulo: 'é diferente de' }, { valor: 'contains', rotulo: 'contém' }, { valor: 'gt', rotulo: 'é maior que' }, { valor: 'lt', rotulo: 'é menor que' }, | `src/lib/workflows/nos.ts` |
| TIPOS_DE_ATIVIDADE | 'call', 'email', 'meeting', 'whatsapp', 'linkedin', 'note', 'other', | `src/lib/workflows/nos.ts` |
| ClientSortKey | name_asc \| name_desc \| value_desc \| value_asc \| date_desc \| date_asc | `src/services/clientService.ts` |
| SalesSortKey | date_desc \| date_asc \| value_desc \| value_asc \| client_asc \| markup_desc \| markup_asc | `src/services/salesService.ts` |
| TemplateType | whatsapp \| email \| call | `src/types/sales.ts` |
| ReportFormat | csv \| xlsx \| pdf | `src/utils/reportDownload.ts` |
| CampaignAlertType | opt_out_rate \| stalled \| failure_rate | `supabase/functions/_shared/campaign-health.ts` |
| CampaignAlertSeverity | info \| warning \| critical | `supabase/functions/_shared/campaign-health.ts` |
| CircuitState | CLOSED \| OPEN \| HALF_OPEN | `supabase/functions/_shared/circuit-breaker.ts` |
| EstadoDeVersao | atual \| descontinuada | `supabase/functions/_shared/contract-registry.ts` |
| … +55 linhas — lista completa em `context.json` | | |

## F. Validações de entrada

### F.1 Schemas Zod

- **activityEditSchema** (`src/components/activities/ActivityEditDialog.tsx`, z.object):
  ```ts
  { activity_type: z.enum([ 'call', 'email', 'meeting', 'linkedin', 'whatsapp', 'note', 'other', ]), outcome: z.enum([ 'connected', 'no_answer', 'scheduled', 'voicemail', 'busy', 'callback', 'not_interested', 'qualified', 'bad_timing', 'wrong_person', 'unsubscribed', ]), contact_name: z .string() .max(100, 'Nome do contato deve ter no máximo 100 caracteres') .optional(), duration_minutes: z .string() .optional() .refine(val => { if (!val) return true; const num = parseInt(val); return !isNaN(num) && num >= 1 && num <= 480; }, 'Duração deve ser entre 1 e 480 minutos'), notes: z .string() .max(1000, 'Observações devem ter no máximo 1000 caracteres') .optional(), }
  ```
  - Regras cruzadas (refine): “Duração deve ser entre 1 e 480 minutos”
- **activityGoalSchema** (`src/components/activities/ActivityGoalEditDialog.tsx`, z.object):
  ```ts
  { calls_goal: z .string() .refine(val => !isNaN(parseInt(val)), 'Valor inválido') .refine(val => parseInt(val) >= 0, 'Valor deve ser positivo') .refine(val => parseInt(val) <= 200, 'Valor máximo é 200'), emails_goal: z .string() .refine(val => !isNaN(parseInt(val)), 'Valor inválido') .refine(val => parseInt(val) >= 0, 'Valor deve ser positivo') .refine(val => parseInt(val) <= 200, 'Valor máximo é 200'), meetings_goal: z .string() .refine(val => !isNaN(parseInt(val)), 'Valor inválido') .refine(val => parseInt(val) >= 0, 'Valor deve ser positivo') .refine(val => parseInt(val) <= 50, 'Valor máximo é 50'), linkedin_goal: z .string() .refine(val => !isNaN(parseInt(val)), 'Valor inválido') .refine(val => parseInt(val) >= 0, 'Valor deve ser positivo') .refine(val => parseInt(val) <= 200, 'Valor m …
  ```
  - Regras cruzadas (refine): “Valor inválido” · “Valor deve ser positivo” · “Valor máximo é 200” · “Valor inválido” · “Valor deve ser positivo” · “Valor máximo é 200” · “Valor inválido” · “Valor deve ser positivo” · “Valor máximo é 50” · “Valor inválido”
- **activitySchema** (`src/components/activities/ActivityLogForm.tsx`, z.object):
  ```ts
  { activity_type: z.enum([ 'call', 'email', 'meeting', 'linkedin', 'whatsapp', 'note', 'other', ]), outcome: z.enum([ 'connected', 'no_answer', 'scheduled', 'voicemail', 'busy', 'callback', 'not_interested', 'qualified', 'bad_timing', 'wrong_person', 'unsubscribed', ]), salesperson_id: z.string().optional(), client_id: z.string().optional(), contact_name: z .string() .max(100, 'Nome do contato deve ter no máximo 100 caracteres') .optional(), duration_minutes: z .string() .optional() .refine(val => { if (!val) return true; const num = parseInt(val); return !isNaN(num) && num >= 1 && num <= 480; }, 'Duração deve ser entre 1 e 480 minutos'), notes: z .string() .max(1000, 'Observações devem ter no máximo 1000 caracteres') .optional(), // MQL Qualification Fields pain_points: z.string().optional …
  ```
  - Regras cruzadas (refine): “Duração deve ser entre 1 e 480 minutos”
- **stepInputSchema** (`src/components/cadences/CreateCadenceDialog.tsx`, z.object, encadeia refine):
  ```ts
  { day_number: z.number().min(1, 'Dia deve ser pelo menos 1'), action_type: z.enum([ 'email', 'call', 'linkedin', 'whatsapp', 'task', 'meeting', 'other', ]), title: z.string().trim().min(3, 'Título deve ter pelo menos 3 caracteres').max(100), template_content: z.string().optional(), needs_approval: z.boolean().default(false), task_type: z.enum(['manual', 'automatic']).default('manual'), }
  ```
  - Regras cruzadas (refine): “whatsapp”
- **cadenceSchema** (`src/components/cadences/CreateCadenceDialog.tsx`, z.object):
  ```ts
  { name: z .string() .trim() .min(1, 'Nome é obrigatório') .max(100, 'Nome deve ter no máximo 100 caracteres'), description: z .string() .max(500, 'Descrição deve ter no máximo 500 caracteres') .optional(), }
  ```
- **cadenceSchema** (`src/components/cadences/EditCadenceDialog.tsx`, z.object):
  ```ts
  { name: z.string().trim().min(1, 'Nome é obrigatório').max(100), description: z.string().max(500).optional(), }
  ```
- **stepInputSchema** (`src/components/cadences/EditCadenceDialog.tsx`, z.object, encadeia refine):
  ```ts
  { day_number: z.number().min(1, 'Dia deve ser pelo menos 1'), action_type: z.enum([ 'email', 'call', 'linkedin', 'whatsapp', 'task', 'meeting', 'other', ]), title: z.string().trim().min(3, 'Título deve ter pelo menos 3 caracteres').max(100), description: z.string().optional(), needs_approval: z.boolean().default(false), task_type: z.enum(['manual', 'automatic']).default('manual'), }
  ```
  - Regras cruzadas (refine): “whatsapp”
- **clientSchema** (`src/components/clients/CreateClientDialog.tsx`, z.object):
  ```ts
  { name: z .string() .trim() .min(1, 'Nome é obrigatório') .max(100, 'Nome deve ter no máximo 100 caracteres'), email: z .string() .trim() .email('E-mail inválido') .max(255, 'E-mail deve ter no máximo 255 caracteres') .or(z.literal('')), phone: brPhoneField().optional().or(z.literal('')), company: z .string() .trim() .max(100, 'Empresa deve ter no máximo 100 caracteres') .optional() .or(z.literal('')), lead_source: z.string().optional().or(z.literal('')), lat: z.string().optional().or(z.literal('')), lng: z.string().optional().or(z.literal('')), }
  ```
- **editClientSchema** (`src/components/clients/EditClientDialog.tsx`, z.object):
  ```ts
  { name: z .string() .trim() .min(1, 'Nome é obrigatório') .max(100, 'Nome deve ter no máximo 100 caracteres'), email: z .string() .trim() .email('E-mail inválido') .max(255, 'E-mail deve ter no máximo 255 caracteres') .or(z.literal('')), phone: brPhoneField(), company: z.string().trim().max(100, 'Empresa deve ter no máximo 100 caracteres'), total_value: z .string() .refine(val => !val || !isNaN(parseFloat(val)), 'Valor inválido') .refine(val => !val || parseFloat(val) >= 0, 'Valor deve ser positivo'), lead_source: z.string().optional(), lat: z.string().optional(), lng: z.string().optional(), }
  ```
  - Regras cruzadas (refine): “Valor inválido” · “Valor deve ser positivo”
- **composeFormSchema** (`src/components/email/aiEmailHelpers.ts`, z.object):
  ```ts
  { goal: z.enum([ 'intro', 'follow_up', 'meeting', 'reactivation', 'breakup', 'proposal', 'thanks', ]), tone: z.enum(['formal', 'casual', 'consultivo', 'direto']), language: z.enum(['pt-BR', 'en']), length: z.enum(['short', 'medium', 'long']), custom_instructions: z.string().max(500).optional(), }
  ```
- **productSchema** (`src/components/products/CreateProductDialog.tsx`, z.object):
  ```ts
  { name: z .string() .trim() .min(1, 'Nome é obrigatório') .max(100, 'Nome deve ter no máximo 100 caracteres'), sku: z.string().trim().min(1, 'SKU é obrigatório'), category: z.string(), price: z .string() .min(1, 'Preço é obrigatório') .refine(val => { const num = parseFloat(val); return !isNaN(num) && num >= 0; }, 'Preço deve ser um valor válido'), stock_quantity: z.string(), }
  ```
  - Regras cruzadas (refine): “Preço deve ser um valor válido”
- **editProductSchema** (`src/components/products/EditProductDialog.tsx`, z.object):
  ```ts
  { name: z .string() .trim() .min(1, 'Nome é obrigatório') .max(100, 'Nome deve ter no máximo 100 caracteres'), sku: z.string().trim().min(1, 'SKU é obrigatório'), category: z.string(), price: z .string() .min(1, 'Preço é obrigatório') .refine(val => !isNaN(parseFloat(val)), 'Preço inválido') .refine(val => parseFloat(val) >= 0, 'Preço deve ser positivo'), stock_quantity: z.string(), }
  ```
  - Regras cruzadas (refine): “Preço inválido” · “Preço deve ser positivo”
- **saleSchema** (`src/components/sales/CreateSaleDialog.tsx`, z.object):
  ```ts
  { client_id: z.string().optional(), client_name: z.string().trim().min(1, 'Nome do cliente é obrigatório'), product_id: z.string().optional(), product_name: z.string().trim().min(1, 'Produto é obrigatório'), amount: z .string() .min(1, 'Valor é obrigatório') .refine(val => { const num = parseFloat(val); return !isNaN(num) && num > 0; }, 'Valor deve ser maior que zero'), sdr_id: z.string().optional(), closer_id: z.string().optional(), is_first_sale: z.boolean(), source: z.string(), territory_id: z.string().optional(), }
  ```
  - Regras cruzadas (refine): “Valor deve ser maior que zero”
- **ipSchema** (`src/components/security/BlockedIPsPanel.tsx`, z.string):
  ```ts
  
  ```
- **ipSchema** (`src/components/security/IPWhitelistManager.tsx`, z.object):
  ```ts
  { ip_address: z .string() .trim() .min(7, 'IP inválido') .max(45, 'IP muito longo') .regex( /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(?:\/(?:[0-9]|[1-2][0-9]|3[0-2]))?$|^(?:[a-fA-F0-9]{1,4}:){7}[a-fA-F0-9]{1,4}$/, 'Formato de IP inválido. Use IPv4 (ex: 192.168.1.1) ou CIDR (ex: 192.168.1.0/24)' ), description: z.string().trim().max(500, 'Descrição muito longa').optional(), }
  ```
- **taskSchema** (`src/components/tasks/CreateTaskDialog.tsx`, z.object):
  ```ts
  { title: z .string() .trim() .min(1, 'Título é obrigatório') .max(200, 'Título deve ter no máximo 200 caracteres'), description: z .string() .max(1000, 'Descrição deve ter no máximo 1000 caracteres') .optional(), salesperson_id: z.string().optional(), client_id: z.string().optional(), sale_id: z.string().optional(), priority: z.enum(['high', 'medium', 'low']), task_type: z.enum([ 'call', 'meeting', 'follow_up', 'email', 'proposal', 'linkedin', 'whatsapp', 'other', ]), due_date: z.string().min(1, 'Data é obrigatória'), due_time: z.string().optional(), }
  ```
- **teamSchema** (`src/components/teams/CreateTeamDialog.tsx`, z.object):
  ```ts
  { name: z .string() .trim() .min(1, 'Nome é obrigatório') .max(100, 'Nome deve ter no máximo 100 caracteres'), sdr_id: z.string().min(1, 'SDR é obrigatório'), inactivity_days: z.string(), }
  ```
- **editTeamSchema** (`src/components/teams/EditTeamDialog.tsx`, z.object):
  ```ts
  { name: z.string().trim().min(1, 'Nome é obrigatório').max(100), sdr_id: z.string().min(1, 'SDR é obrigatório'), inactivity_days: z.string(), is_active: z.boolean(), }
  ```
- **goalEditSchema** (`src/components/vendedores/GoalEditDialog.tsx`, z.object):
  ```ts
  { goal_amount: z .string() .min(1, 'Meta é obrigatória') .refine(val => !isNaN(parseFloat(val)), 'Valor inválido') .refine(val => parseFloat(val) >= 0, 'Meta deve ser positiva') .refine( val => parseFloat(val) <= 100000000, 'Meta deve ser no máximo R$ 100.000.000' ), }
  ```
  - Regras cruzadas (refine): “Valor inválido” · “Meta deve ser positiva” · “Meta deve ser no máximo R$ 100.000.000”
- **salespersonSchema** (`src/components/vendedores/SalespersonForm.tsx`, z.object):
  ```ts
  { name: z.string().trim().min(1, 'Nome é obrigatório').max(100, 'Nome muito longo'), email: z .string() .trim() .email('Email inválido') .max(255, 'Email muito longo') .or(z.literal('')), goal_amount: z .string() .refine(val => !isNaN(parseFloat(val)), 'Valor inválido') .refine(val => parseFloat(val) >= 0, 'Meta deve ser positiva'), role: z.enum(['sdr', 'closer', 'hybrid']), }
  ```
  - Regras cruzadas (refine): “Valor inválido” · “Meta deve ser positiva”
- **emailSchema** (`src/hooks/auth/useAuthForm.ts`, z.string):
  ```ts
  
  ```
- **passwordSchema** (`src/hooks/auth/useAuthForm.ts`, z.string):
  ```ts
  
  ```
- **passwordSchema** (`src/pages/ResetPassword.tsx`, z.string):
  ```ts
  
  ```
- **ContratoQuoteSyncV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { event: textoObrigatorio(120, "event"), correlation_key: textoObrigatorio(128, "correlation_key"), payload: z.object({ quote_id: z.string().uuid({ message: "payload.quote_id deve ser UUID" }), quote_number: textoOpcional(200), status: textoOpcional(120), client_name: textoOpcional(300), total: z.unknown().transform((v) => typeof v === "number" && Number.isFinite(v) ? v : null ), seller_email: textoOpcional(320), updated_at: textoOpcional(64), }).passthrough(), }
  ```
- **ContratoCatalogSyncV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { event: textoObrigatorio(120, "event"), payload: z.object({ products: z.array( z.object({ sku: textoObrigatorio(120, "sku"), name: z.string().max(500, { message: "name excede 500 caracteres" }).optional().nullable(), sale_price: z.number().min(0, { message: "sale_price deve ser no mínimo 0" }) .optional().nullable(), stock_quantity: z.number().int({ message: "stock_quantity deve ser inteiro" }) .min(0, { message: "stock_quantity deve ser no mínimo 0" }) .optional().nullable(), description: z.string().optional().nullable(), category_name: z.string().optional().nullable(), is_deleted: z.boolean().optional().nullable(), order_count: z.number().optional().nullable(), }).passthrough(), ).max(2000, { message: "payload.products excede o limite de 2000 itens" }), }).passthrough(), }
  ```
- **ContratoPodeFecharV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { evento: textoObrigatorio(80, "evento"), telefone: textoObrigatorio(40, "telefone"), texto: z.string().max(8192, { message: "texto excede 8192 caracteres" }).optional().nullable(), nome: z.string().max(200, { message: "nome excede 200 caracteres" }).optional().nullable(), externalId: z.string().max(200, { message: "externalId excede 200 caracteres" }) .optional().nullable(), }
  ```
- **ContratoWhatsappInboundV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { providerMessageId: textoObrigatorio(200, "data.key.id"), fromPhone: z.string().trim() .min(6, { message: "data.key.remoteJid deve ter pelo menos 6 caracteres" }) .max(40, { message: "data.key.remoteJid excede 40 caracteres" }), text: z.string().max(4096, { message: "data.message excede 4096 caracteres" }).nullable(), messageType: z.string().max(60).optional().nullable(), messageTimestamp: z.number().int().nullable().optional(), pushName: z.string().max(200).optional().nullable(), }
  ```
- **ContratoStatusMultichannelV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { providerMessageId: textoObrigatorio(200, "providerMessageId"), status: textoObrigatorio(60, "status"), }
  ```
- **ContratoTwilioCallStatusV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { CallSid: textoObrigatorio(64, "CallSid"), CallStatus: z.string().max(32).optional().nullable(), CallDuration: z.string().max(16).optional().nullable(), RecordingUrl: z.string().max(1000).optional().nullable(), RecordingSid: z.string().max(64).optional().nullable(), Price: z.string().max(32).optional().nullable(), }
  ```
- **ContratoWebVitalsV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { route: z.string().trim() .min(1, { message: "route é obrigatório" }) .max(200, { message: "route excede 200 caracteres" }) .refine((r) => r.startsWith("/"), { message: "route deve começar com /" }), metric: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB"], { errorMap: () => ({ message: "metric deve ser LCP, INP, CLS, FCP ou TTFB" }), }), value: z.number().finite({ message: "value deve ser número" }) .min(0, { message: "value deve ser no mínimo 0" }) .max(600000, { message: "value deve ser no máximo 600000" }), rating: z.enum(["good", "needs-improvement", "poor"], { errorMap: () => ({ message: "rating deve ser good, needs-improvement ou poor" }), }), navigation_type: z.unknown().transform((v) => typeof v === "string" && ["navigate", "reload", "back-forward", "prerender"].includes(v) ? v : null …
  ```
  - Regras cruzadas (refine): “route deve começar com /”
- **ContratoTwilioTwimlV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { Called: z.string().max(40).optional().nullable(), To: z.string().max(40).optional().nullable(), Caller: z.string().max(40).optional().nullable(), From: z.string().max(40).optional().nullable(), CallSid: z.string().max(64).optional().nullable(), }
  ```
- **ContratoHelpdeskSyncV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { provider: z.enum(["zendesk", "intercom", "freshdesk"], { errorMap: () => ({ message: "provider deve ser zendesk, intercom ou freshdesk" }), }), account_id: z.string().uuid({ message: "account_id deve ser UUID" }).optional(), account_email_domain: z.string().max(253).optional(), }
  ```
- **ContratoExternalDbBridgeV1** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { operation: z.enum(["select", "rpc", "insert", "update"], { errorMap: () => ({ message: "operation deve ser select, rpc, insert ou update" }), }), table: z.string().min(1).max(64).optional(), rpcName: z.string().min(1).max(120).optional(), columns: z.union([z.string(), z.array(z.string())]).optional(), filters: z.array( z.object({ type: z.enum([ "eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "in", "order", ]), column: z.string().min(1).max(64), value: z.unknown(), }).passthrough(), ).optional(), data: z.union([z.record(z.unknown()), z.array(z.record(z.unknown()))]).optional(), limit: z.number().int().min(1).max(1000).optional(), offset: z.number().int().min(0).optional(), countMode: z.enum(["none", "exact", "planned", "estimated"]).optional(), }
  ```
- **ContratoPushSubscribeV1** (`supabase/functions/_shared/contract-registry.ts`, z.discriminatedUnion):
  ```ts
  "action", [ z.object({ action: z.literal("subscribe"), user_id: z.string().uuid({ message: "user_id deve ser UUID" }), subscription: z.object({ endpoint: textoObrigatorio(2000, "subscription.endpoint"), keys: z.object({ p256dh: textoObrigatorio(500, "subscription.keys.p256dh"), auth: textoObrigatorio(500, "subscription.keys.auth"), }), }), }).passthrough(), z.object({ action: z.literal("unsubscribe"), user_id: z.string().uuid({ message: "user_id deve ser UUID" }), }).passthrough(), z.object({ action: z.literal("get-vapid-key") }).passthrough(), ]
  ```
- **CamposCorrelacaoV2** (`supabase/functions/_shared/contract-registry.ts`, z.object):
  ```ts
  { correlacao_id: z.string().uuid({ message: "correlacao_id deve ser UUID (v2)" }), origem: textoObrigatorio(80, "origem"), }
  ```
- **uuid** (`supabase/functions/_shared/entrada-interna.ts`, z.string):
  ```ts
  
  ```
- **idsDeVenda** (`supabase/functions/_shared/entrada-interna.ts`, z.array):
  ```ts
  uuid, { invalid_type_error: "Precisa ser uma lista de UUIDs" }
  ```
- **EntradaAnalyzeStageConversion** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { days: z .number({ invalid_type_error: "Precisa ser número" }) .int("Precisa ser inteiro") .min(7, "Mínimo de 7 dias") .max(365, "Máximo de 365 dias") .optional(), owner_id: uuid.nullish(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaAnalyzeWinLoss** (`supabase/functions/_shared/entrada-interna.ts`, z.object, encadeia refine):
  ```ts
  { mode: z.enum(["explain"], { invalid_type_error: "Modo desconhecido", }).optional(), insight_id: uuid.optional(), title: z.string().max(500, "No máximo 500 caracteres").optional(), description: z.string().max(8192, "No máximo 8192 caracteres").optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
  - Regras cruzadas (refine): “insight_id é obrigatório no modo explain”
- **EntradaAutoEnrollCadence** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { sale_ids: idsDeVenda.optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaCreateStagnantTasks** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { action: z.enum(["create", "analyze"]).optional(), threshold_days: z .number({ invalid_type_error: "Precisa ser número" }) .int("Precisa ser inteiro") .min(1, "Mínimo de 1 dia") .max(365, "Máximo de 365 dias") .optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaDetectWinlossAtRisk** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { threshold: z .number({ invalid_type_error: "Precisa ser número" }) .min(0, "Mínimo 0") .max(100, "Máximo 100") .optional(), limit: z .number({ invalid_type_error: "Precisa ser número" }) .int("Precisa ser inteiro") .min(1, "Mínimo 1") .max(100, "Máximo 100") .optional(), // O front manda force:true no botão "atualizar" // (src/hooks/win-loss/useAtRiskFromPatterns.ts:86); o handler ignora, mas // recusar o campo quebraria a tela. force: z .boolean({ invalid_type_error: "Precisa ser true ou false" }) .optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaEmailEngagementScorer** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { sale_ids: idsDeVenda.optional(), recompute_all: z .boolean({ invalid_type_error: "Precisa ser true ou false" }) .optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaEngagementScoreRecompute** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { ownerId: uuid.nullish(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaGenerateExecutiveBriefing** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { auto: z .boolean({ invalid_type_error: "Precisa ser true ou false" }) .optional(), force: z .boolean({ invalid_type_error: "Precisa ser true ou false" }) .optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaPredictiveIntelligence** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { horizon_days: z .number({ invalid_type_error: "Precisa ser número" }) .int("Precisa ser inteiro") .min(1, "Mínimo de 1 dia") .max(730, "Máximo de 730 dias") .optional(), include_ai: z .boolean({ invalid_type_error: "Precisa ser true ou false" }) .optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaBehavioralAnalysis** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { // Opcional no payload do front (src/hooks/useBehavioralAnalysis.ts:28-34). interactionId: z.string().min(1, "Não pode ser vazio").max(200, "No máximo 200 caracteres").optional(), text: z .string({ required_error: "Obrigatório" }) .min(100, "Precisa de ao menos 100 caracteres") .max(32768, "No máximo 32768 caracteres"), contactName: z.string().max(200, "No máximo 200 caracteres").optional(), channel: z.string().max(60, "No máximo 60 caracteres").optional(), dealId: uuid.optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaBroadcastSaleNotification** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { sale_id: uuid, // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaExtractCoachingActions** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { recording_id: uuid, // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **EntradaSendAlertNotifications** (`supabase/functions/_shared/entrada-interna.ts`, z.object):
  ```ts
  { recipientEmail: z .string() .email("Precisa ser um e-mail válido") .max(320, "No máximo 320 caracteres") .optional(), // envelope do pg_cron; ver envelopeDoCron scheduled_at: envelopeDoCron.scheduled_at, }
  ```
- **notificationCategorySchema** (`supabase/functions/_shared/notification-categories.ts`, z.enum):
  ```ts
  NOTIFICATION_CATEGORIES
  ```
- **notificationPrioritySchema** (`supabase/functions/_shared/notification-categories.ts`, z.enum):
  ```ts
  NOTIFICATION_PRIORITIES
  ```
- **notificationRowSchema** (`supabase/functions/_shared/notification-categories.ts`, z.object):
  ```ts
  { user_id: z.string().uuid(), type: z.string().min(1).max(64), title: z.string().min(1).max(200), category: notificationCategorySchema.optional(), priority: notificationPrioritySchema.optional(), message: z.string().max(2000).nullish(), icon: z.string().max(64).nullish(), action_url: z.string().max(500).nullish(), action_label: z.string().max(100).nullish(), metadata: z.record(z.unknown()).nullish(), expires_at: z.string().nullish(), }
  ```
- **Uuid** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.string):
  ```ts
  
  ```
- **PedidoListarSchema** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.object):
  ```ts
  { acao: z.literal('listar'), responsavel_id: Uuid, desde_seq: z.unknown().transform((v) => (typeof v === 'number' && v >= 0 ? v : 0)), }
  ```
- **PedidoAtualizarSchema** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.object):
  ```ts
  { acao: z.literal('atualizar'), tarefa_id: Uuid, autor_id: Uuid, versao: z.number().int(), patch: z.record(z.unknown()), }
  ```
- **PedidoApiSchema** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.discriminatedUnion):
  ```ts
  'acao', [PedidoListarSchema, PedidoAtualizarSchema]
  ```
- **EnvelopeSchema** (`supabase/functions/_shared/promo-tarefas/eventos.ts`, z.object):
  ```ts
  { evento_id: z.string().min(1).regex(UUID), tipo: z.string().min(1).regex(TIPO), dados: z.unknown() .transform((v) => v ?? {}) .pipe(z.record(z.unknown())), ids: z.unknown() .transform((v) => v ?? {}) .pipe( z.record(z.string()).superRefine((ids, ctx) => { for (const chave of Object.keys(ids)) { if (!NOME_ID.test(chave)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: chave, path: [chave] }); } }), ), ocorrido_em: z.unknown() .transform((v) => v ?? null) .pipe(z.string().refine((s) => !Number.isNaN(Date.parse(s))).nullable()), versao: z.unknown().transform((v) => (typeof v === 'number' ? v : 1)), origem: z.unknown().transform((v) => (typeof v === 'string' ? v : null)), correlacao_id: z.unknown().transform((v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)), }
  ```
- **CampoInvalidoSchema** (`supabase/functions/_shared/promo-tarefas/validacao.ts`, z.object):
  ```ts
  { campo: z.string().min(1), motivo: z.enum(MOTIVOS_DE_CAMPO), mensagem: z.string().min(1), }
  ```
- **ErroDeValidacaoSchema** (`supabase/functions/_shared/promo-tarefas/validacao.ts`, z.object, encadeia refine):
  ```ts
  { erro: z.string().regex(/^[a-z][a-z0-9_]*$/), codigo: z.string().regex(/^[a-z][a-z0-9_]*$/), mensagem: z.string().min(1), campos: z.array(CampoInvalidoSchema), }
  ```
  - Regras cruzadas (refine): “erro_e_codigo_diferentes”
- **ModoFiscal** (`supabase/functions/receive-credit-decision/contract.ts`, z.enum):
  ```ts
  ["remessa_e_venda_apos_entrega", "venda_na_saida"], { errorMap: () => ({ message: "modo_fiscal deve ser 'remessa_e_venda_apos_entrega' ou 'venda_na_saida'" }), }
  ```
- **CreditDecisionPayloadSchema** (`supabase/functions/receive-credit-decision/contract.ts`, z.object):
  ```ts
  { pedido_id: z.string().uuid({ message: "pedido_id deve ser um UUID" }), analise_id: z.string().min(1, { message: "analise_id e obrigatorio" }), decisao: z.enum(["aprovado", "reprovado"], { errorMap: () => ({ message: "decisao deve ser 'aprovado' ou 'reprovado'" }), }), limite_aprovado: z.number().nonnegative().optional().nullable(), parcelas_max: z.number().int().positive().max(60).optional().nullable(), parecer: z.string().max(2000).optional().nullable(), decidido_em: z.string().optional().nullable(), // Definidos pelo Financeiro no pedido. Opcionais: o formato antigo não os traz. sinal_percentual: z.number().min(0).max(100).optional().nullable(), sinal_valor: z.number().nonnegative().optional().nullable(), // Texto livre: valor que o Champions não conhece não para o crédito, fica "a con …
  ```
- **FiscalModePayloadSchema** (`supabase/functions/receive-credit-decision/contract.ts`, z.object):
  ```ts
  { pedido_id: z.string().uuid({ message: "pedido_id deve ser um UUID" }), analise_id: z.string().min(1, { message: "analise_id e obrigatorio" }), modo_fiscal: ModoFiscal, modo_fiscal_versao: z.number().int().positive({ message: "modo_fiscal_versao comeca em 1" }), motivo: z.string().trim().min(1, { message: "motivo e obrigatorio" }).max(2000), }
  ```
- **DesignPayloadSchema** (`supabase/functions/receive-design-sync/mapping.ts`, z.object):
  ```ts
  { design_id: z.string().uuid({ message: "expected_uuid" }), name: z.string().trim().min(1, { message: "required" }).max(300), product_name: optionalText, product_sku: optionalText, thumbnail_url: optionalText, seller_email: optionalText, updated_at: optionalText, }
  ```
- **Corpo** (`supabase/functions/receive-quote-webhook/confirmar-itens.ts`, z.object):
  ```ts
  { action: z.literal(ACAO_CONFIRMAR), source: z.string().max(60).optional(), timestamp: z.string().max(40).optional(), quote_id: z.string().trim().min(1).max(120), event_at: z.string().datetime({ offset: true }), // Fechado: preço ou qualquer outro campo é recusado. Preço novo vem pelo envio completo, e o cliente aprova de novo. itens: z.array( z.object({ gifts_item_id: z.string().trim().min(1).max(120), valor_situacao: z.literal("confirmado") }).strict(), ).min(1).max(500), }
  ```
- **UUID** (`supabase/functions/winloss-webhook-dispatcher/schema.ts`, z.string):
  ```ts
  
  ```
- **DispatcherPayloadSchema** (`supabase/functions/winloss-webhook-dispatcher/schema.ts`, z.object):
  ```ts
  { event: z .string({ required_error: "event required" }) .trim() .min(1, "event required") .max(200, "event too long") // event names should look like "winloss.deal.lost" / "ping" / "deal_won" .regex(/^[a-z0-9][a-z0-9._-]{0,199}$/i, "event must match [a-z0-9._-]"), __target_subscription_id: UUID.optional(), __replay_of: UUID.optional(), __request_id: UUID.optional(), }
  ```
- **idArray** (`supabase/functions/winloss-webhook-replay/schema.ts`, z.array):
  ```ts
  z.string().uuid()
  ```
- **RawBodySchema** (`supabase/functions/winloss-webhook-replay/schema.ts`, z.object):
  ```ts
  { dead_letter_ids: z.array(z.string()).optional(), dead_letter_id: z.string().optional(), delivery_ids: z.array(z.string()).optional(), delivery_id: z.string().optional(), }
  ```
- **idArray** (`supabase/functions/winloss-webhook-replay-batch/schema.ts`, z.array):
  ```ts
  z.string().uuid()
  ```
- **RawBodySchema** (`supabase/functions/winloss-webhook-replay-batch/schema.ts`, z.object):
  ```ts
  { dead_letter_ids: z.array(z.string()).optional(), delivery_ids: z.array(z.string()).optional(), chunk_size: z.number().int().min(1).max(MAX_CHUNK_SIZE).optional(), stop_on_error: z.boolean().optional(), }
  ```
- **InputSchema** (`supabase/functions/winloss-webhook-timeline/index.ts`, z.object, encadeia refine):
  ```ts
  { requestId: z.string().uuid().optional(), subscriptionId: z.string().uuid().optional(), /** ISO timestamp lower bound. Defaults to now-7d when omitted. */ since: z.string().datetime().optional(), /** Hard cap on items returned (default 200, max 500). */ limit: z.number().int().min(1).max(500).optional(), }
  ```
  - Regras cruzadas (refine): “Provide at least one of requestId or subscriptionId.”

### F.2 react-hook-form (register/rules)

_nenhum item encontrado_

### F.3 Restrições em inputs HTML (required/min/max/pattern)

| Campo | Restrições | Arquivo |
|---|---|---|
| `invite-email` | type=email | `src/components/admin/InviteUserDialog.tsx` |
| `pii-email` | type=email | `src/components/admin/JsonbPiiScanPanel.tsx` |
| `id` | type=number | `src/components/admin/saude-operacional/ManutencaoTab.tsx` |
| `pais-codigo` | max | `src/components/admin/seguranca/BloqueioPaisPanel.tsx` |
| `consulta-email` | type=email | `src/components/admin/seguranca/ConsultaEmailCard.tsx` |
| `evento-tipo` | max | `src/components/admin/seguranca/EventoSegurancaPanel.tsx` |
| `evento-descricao` | max | `src/components/admin/seguranca/EventoSegurancaPanel.tsx` |
| `politica-limiar` | type=number, min=1 | `src/components/admin/seguranca/FalhasDeLoginPanel.tsx` |
| `politica-janela` | type=number, min=1, max=1440 | `src/components/admin/seguranca/FalhasDeLoginPanel.tsx` |
| `orcamento-mensal` | type=number, min=0, step=100 | `src/components/analytics/LeadSourceBudgetManager.tsx` |
| `orcamento-cpl` | type=number, min=0, step=10 | `src/components/analytics/LeadSourceBudgetManager.tsx` |
| `manual-forecast-date` | type=date | `src/components/analytics/ManualForecastDialog.tsx` |
| `manual-forecast-quantity` | type=number, min=0, step=1 | `src/components/analytics/ManualForecastDialog.tsx` |
| `email` | type=email | `src/components/auth/AuthFormCard.tsx` |
| `when` | type=datetime-local | `src/components/coaching/sessions/SessionScheduleDialog.tsx` |
| `dur` | type=number, min=15, max=240, step=15 | `src/components/coaching/sessions/SessionScheduleDialog.tsx` |
| `liga-nome` | max | `src/components/competitive/GerenciarLigas.tsx` |
| `liga-icone` | max | `src/components/competitive/GerenciarLigas.tsx` |
| `premio-nome` | max | `src/components/competitive/GerenciarPremios.tsx` |
| `premio-valor` | disabled=lim.min === lim.max | `src/components/competitive/GerenciarPremios.tsx` |
| `avanco-meta` | type=number, min=AVANCO_MINIMO, max=AVANCO_MAXIMO | `src/components/competitive/RegistrarAvancoMetaDialog.tsx` |
| `retencao-data` | type=date | `src/components/customer-success/ChurnRiskDetailDialog.tsx` |
| `pb-min-score` | min, type=number, min | `src/components/customer-success/ExpansionPlaybooksPanel.tsx` |
| `pb-min-adoption` | min, type=number, min | `src/components/customer-success/ExpansionPlaybooksPanel.tsx` |
| `qbr-ultima` | type=date, max=9999-12-31 | `src/components/customer-success/QbrSchedulePanel.tsx` |
| `rn-valor` | type=number, min=0, step=0.01 | `src/components/customer-success/RenewalsPanel.tsx` |
| `rn-data` | type=date, max=9999-12-31 | `src/components/customer-success/RenewalsPanel.tsx` |
| `rn-aviso` | type=number, min=0, step=1 | `src/components/customer-success/RenewalsPanel.tsx` |
| `sh-email` | type=email | `src/components/deal-intelligence/StakeholderFormDialog.tsx` |
| `ai-to` | type=email | `src/components/email/AIEmailComposerDialog.tsx` |
| `pedido-previsao` | type=date | `src/components/fornecedores/SupplierOrdersCard.tsx` |
| `target` | type=number, min=1 | `src/components/gamification/CreateChallengeDialog.tsx` |
| `xp` | type=number, min=1 | `src/components/gamification/CreateChallengeDialog.tsx` |
| `startDate` | type=date | `src/components/gamification/CreateChallengeDialog.tsx` |
| `endDate` | type=date | `src/components/gamification/CreateChallengeDialog.tsx` |
| `min_capital` | min, type=number, min | `src/components/icp/ICPConfigForm.tsx` |
| `min_employees` | min, type=number, min | `src/components/icp/ICPConfigForm.tsx` |
| `capital` | type=number | `src/components/icp/ICPEditDialog.tsx` |
| `colaboradores` | type=number | `src/components/icp/ICPEditDialog.tsx` |
| `regra-prioridade` | type=number, min=0 | `src/components/lead-routing/RoutingRuleDialog.tsx` |
| `alt-prazo` | type=date | `src/components/orders/AlteracaoPedidoCard.tsx` |
| `cancelamento-motivo` | max | `src/components/orders/CancelamentoPedidoCard.tsx` |
| `cancelamento-mensagem` | max | `src/components/orders/CancelamentoPedidoCard.tsx` |
| `setores-data-evento` | type=date, disabled=semEvento | `src/components/orders/DadosDosSetoresForm.tsx` |
| `email-da-direcao` | type=email | `src/components/orders/DirecaoCard.tsx` |
| `ajuste-qtd` | type=number, min=1, step=1 | `src/components/products/ProductStockHistoryDialog.tsx` |
| `prova-arquivo` | accept=.eml,.msg,.pdf,message/rfc822,application/vnd.ms-outlook,application/pdf | `src/components/quotes/RegistrarAprovacaoDialog.tsx` |
| `prova-remetente` | type=email | `src/components/quotes/RegistrarAprovacaoDialog.tsx` |
| `prova-recebido` | type=datetime-local | `src/components/quotes/RegistrarAprovacaoDialog.tsx` |
| `mudanca-texto` | max | `src/components/quotes/RegistrarMudancaDialog.tsx` |
| `car-nick` | max | `src/components/race/CarCustomizer.tsx` |
| `esc-nome` | max | `src/components/race/admin/EscuderiasAdmin.tsx` |
| `esc-emoji` | max | `src/components/race/admin/EscuderiasAdmin.tsx` |
| `cohort-janela` | type=number, min=PERIODOS_MIN, max=PERIODOS_MAX | `src/components/reporting/CohortAnalysesPanel.tsx` |
| `dia-do-mes` | type=number, min=1, max=31 | `src/components/reporting/ReportSchedulesPanel.tsx` |
| `password` | type=password | `src/components/security/ReauthDialog.tsx` |
| `motivo-da-correcao` | max | `src/components/settings/ClientesDeTesteCard.tsx` |
| `spike-threshold` | type=number, min=1, max=100 | `src/components/settings/SecurityAlertSettings.tsx` |
| `time-window` | type=number, min=1, max=48 | `src/components/settings/SecurityAlertSettings.tsx` |
| `cooldown` | type=number, min=1, max=168 | `src/components/settings/SecurityAlertSettings.tsx` |
| `sla-aviso` | type=number, min=1 | `src/components/sla/NovaPoliticaSLADialog.tsx` |
| `sla-limite` | type=number, min=1 | `src/components/sla/NovaPoliticaSLADialog.tsx` |
| `newDate` | type=date | `src/components/tasks/RescheduleDialog.tsx` |
| `webhook-success-threshold` | type=number, min=0, max=100, step=1 | `src/components/win-loss/WebhookHealthPanel.tsx` |
| `acao-prazo` | type=number, min=0 | `src/components/workflows/InspetorDeNo.tsx` |
| `max` | max, type=number, min=1, max=50, max | `src/pages/AdminFilaTarefasAutomaticas.tsx` |
| `filter-from` | type=date | `src/pages/AdminHistoricoAlertasChurn.tsx` |
| `filter-to` | type=date | `src/pages/AdminHistoricoAlertasChurn.tsx` |
| `amount` | type=number, min=0, step=form.bonus_kind ===  | `src/pages/AdminPremiacoes.tsx` |
| `priority` | type=number | `src/pages/AdminPremiacoes.tsx` |
| `dsr-email` | type=email | `src/pages/AdminSolicitacoesTitular.tsx` |
| `optout-email` | type=email | `src/pages/AdminSupressaoEmails.tsx` |
| `ev-when` | type=datetime-local | `src/pages/Agenda.tsx` |
| `edit-signer-email` | type=email | `src/pages/AssinaturaDigital.tsx` |
| `email` | type=email | `src/pages/Notificacoes.tsx` |
| `valor` | type=number | `src/pages/PoliticaFrete.tsx` |
| `frete` | type=number | `src/pages/PoliticaFrete.tsx` |
| `evento` | type=date | `src/pages/PoliticaPrazo.tsx` |
| `password` | type=password | `src/pages/ResetPassword.tsx` |
| `confirm-password` | type=password | `src/pages/ResetPassword.tsx` |
| `feriado-data` | type=date | `src/pages/admin/AdminCalendarioFeriadosPage.tsx` |
| `ranking-api-token` | type=password | `src/pages/admin/AdminRankingApiPlaygroundPage.tsx` |
| `esc-qtd` | type=number, min=1, step=1, min | `src/pages/admin/AdminRegrasDePrecoPage.tsx` |
| `esc-desc` | type=number, min=0, max=100, step=0.5 | `src/pages/admin/AdminRegrasDePrecoPage.tsx` |
| `prot-margem` | type=number, min=0, max=99.99, step=0.5, min | `src/pages/admin/AdminRegrasDePrecoPage.tsx` |
| `percentual` | type=number, min=0, max=100, step=0.5 | `src/pages/admin/AlcadaDesconto.tsx` |
| `inicio` | type=date | `src/pages/admin/AlcadaDesconto.tsx` |
| `fim` | type=date | `src/pages/admin/AlcadaDesconto.tsx` |
| `validade-dias` | type=number, min=1, max=VALIDADE_TETO | `src/pages/admin/RegrasDoOrcamento.tsx` |
| `pedido-minimo` | min, type=number, min=0, step=0.01, min | `src/pages/admin/RegrasDoOrcamento.tsx` |
| `horas-aprovacao` | type=number, min=1, max=HORAS_TETO | `src/pages/admin/RegrasDoOrcamento.tsx` |
| `f.key` | type=number, min=f.min, max=f.max, step=f.step | `src/pages/admin/WebhookAlertSettingsPage.tsx` |

## G. Fórmulas e derivações (como valores são calculados)

### G.1 Colunas calculadas no banco

| Tabela | Coluna | Expressão |
|---|---|---|
| `win_probability_deal_calibrations` | `calibration_delta` | `(calibrated_probability - declared_probability)` |

### G.2 Views (consultas derivadas)

| View | SELECT |
|---|---|
| `v_active_clients` | `SELECT id, name, email, phone, company, total_value, created_at, updated_at, deleted_at, deleted_by, delete_reason, lat, lng, user_id, last_interaction_at, lead_source, email_verified, phone_verified, last_enrichment_id, is_activated, activated_at, ramo_atividade FROM clients WHERE (deleted_at IS NU …` |
| `v_deleted_clients` | `SELECT c.id, c.name, c.email, c.phone, c.company, c.total_value, c.created_at, c.updated_at, c.deleted_at, c.deleted_by, c.delete_reason, c.lat, c.lng, c.user_id, c.last_interaction_at, c.lead_source, c.email_verified, c.phone_verified, c.last_enrichment_id, c.is_activated, c.activated_at, c.ramo_at …` |
| `v_active_deals` | `SELECT * FROM deals WHERE deleted_at IS NULL` |
| `v_deleted_deals` | `SELECT d.*, u.email as deleted_by_email FROM deals d LEFT JOIN auth.users u ON u.id = d.deleted_by WHERE d.deleted_at IS NOT NULL` |
| `v_active_activities` | `SELECT id, sale_id, salesperson_id, activity_type, outcome, notes, duration_minutes, contact_name, created_at, client_id, lead_status, mql_qualified_at, qualification_score, deleted_at, deleted_by, delete_reason FROM activities WHERE (deleted_at IS NULL)` |
| `v_active_products` | `SELECT id, name, category, price, sales_count, rating, status, created_at, updated_at, sku, stock_quantity, min_stock_level, description, default_cost, cost_synced_at, deleted_at, deleted_by, delete_reason FROM products WHERE (deleted_at IS NULL)` |
| `v_active_suppliers` | `SELECT id, name, contact_name, email, phone, address, city, state, country, cnpj, category, payment_terms, lead_time_days, reliability_score, is_active, notes, created_at, updated_at, deleted_at, deleted_by, delete_reason FROM suppliers WHERE (deleted_at IS NULL)` |
| `v_active_teams` | `SELECT id, name, sdr_id, is_active, inactivity_days, created_at, updated_at, deleted_at, deleted_by, delete_reason FROM teams WHERE (deleted_at IS NULL)` |
| `deals_active` | `SELECT * FROM deals WHERE deleted_at IS NULL` |
| `clients_active` | `SELECT id, name, email, phone, company, total_value, created_at, updated_at, deleted_at, deleted_by, delete_reason, lat, lng, user_id, last_interaction_at, lead_source, email_verified, phone_verified, last_enrichment_id, is_activated, activated_at, ramo_atividade FROM clients WHERE (deleted_at IS NU …` |
| `activities_active` | `SELECT id, sale_id, salesperson_id, activity_type, outcome, notes, duration_minutes, contact_name, created_at, client_id, lead_status, mql_qualified_at, qualification_score, deleted_at, deleted_by, delete_reason FROM activities WHERE (deleted_at IS NULL)` |
| `tasks_active` | `SELECT id, title, description, salesperson_id, sale_id, priority, status, task_type, due_date, due_time, completed_at, created_at, updated_at, source_insight_id, client_id, deleted_at FROM tasks WHERE (deleted_at IS NULL)` |
| `salespeople_public` | `SELECT id, name, avatar_url, role, is_active FROM salespeople WHERE (is_active = true)` |
| `sequence_variant_performance` | `SELECT v.step_id, v.id AS variant_id, v.label, (count(e.id))::integer AS sent, (count(e.replied_at))::integer AS replied, CASE WHEN (count(e.id) > 0) THEN round(((100.0 * (count(e.replied_at))::numeric) / (count(e.id))::numeric), 2) ELSE (0)::numeric END AS reply_rate FROM (sequence_step_variants v …` |
| `contact_best_send_window` | `SELECT contact_id, contact_type, hour_of_day, day_of_week, opens, clicks, replies, score, rank FROM ( SELECT p.id, p.contact_id, p.contact_type, p.hour_of_day, p.day_of_week, p.opens, p.clicks, p.replies, p.score, p.updated_at, row_number() OVER (PARTITION BY p.contact_id, p.contact_type ORDER BY p. …` |
| `engagement_score_leaderboard` | `SELECT id, contact_id, contact_type, score, tier, total_opens, total_clicks, total_replies, last_signal_at, updated_at, CASE WHEN (contact_type = 'lead'::text) THEN ( SELECT sales.client_name FROM sales WHERE (sales.id = ces.contact_id)) WHEN (contact_type = 'client'::text) THEN ( SELECT clients.nam …` |
| `call_sentiment_summary` | `SELECT recording_id, count(*) AS segments_count, (avg(score))::numeric(4,3) AS avg_score, (avg(score) FILTER (WHERE (speaker = 'salesperson'::text)))::numeric(4,3) AS avg_score_salesperson, (avg(score) FILTER (WHERE (speaker = 'client'::text)))::numeric(4,3) AS avg_score_client, count(*) FILTER (WHE …` |
| `client_purchase_seasonality` | `SELECT c.id AS client_id, c.name AS client_name, (EXTRACT(month FROM (s.created_at AT TIME ZONE 'America/Sao_Paulo'::text)))::integer AS month_of_year, (EXTRACT(dow FROM (s.created_at AT TIME ZONE 'America/Sao_Paulo'::text)))::integer AS day_of_week, (count(*))::integer AS deal_count, COALESCE(avg(s …` |
| `race_leaderboard_view` | `WITH season_metrics AS ( SELECT rs.id AS season_id, rs.role_type, rs.start_date, rs.end_date, rs.goal_amount, rc.id AS car_id, rc.salesperson_id, sp.name AS salesperson_name, sp.avatar_url, rc.car_number, rc.primary_color, rc.secondary_color, rc.car_style, rc.nickname, COALESCE(sum(s.amount) FILTER …` |
| `v_pipeline_coverage_summary` | `SELECT DISTINCT ON (COALESCE((owner_id)::text, 'global'::text)) COALESCE((owner_id)::text, 'global'::text) AS owner_key, owner_id, period_start, period_end, sum(quota_amount) OVER (PARTITION BY COALESCE((owner_id)::text, 'global'::text), calculated_at) AS total_quota, sum(weighted_pipeline) OVER (PA …` |
| `coaching_impact_metrics` | `WITH base AS ( SELECT cs.id AS session_id, cs.salesperson_id, cs.coach_id, cs.completed_at, cs.focus_skills, cs.outcome_rating FROM coaching_sessions cs WHERE ((cs.status = 'completed'::text) AND (cs.completed_at IS NOT NULL) AND (cs.salesperson_id IS NOT NULL)) ), score_pre AS ( SELECT b_1.session_ …` |
| `revenue_forecast_view` | `WITH open_deals AS ( SELECT s.id, s.salesperson_id, s.amount, s.status, s.forecast_category, s.created_at, s.updated_at, sp.probability AS stage_probability FROM (sales s JOIN stage_probabilities sp ON ((sp.stage = s.status))) WHERE ((sp.probability > (0)::numeric) AND (sp.probability < (1)::numeric …` |
| `conversation_insights_summary` | `SELECT analyzed_by AS user_id, (count(*))::integer AS total_analyses, (count(*) FILTER (WHERE (sentiment = 'positive'::text)))::integer AS positive_count, (count(*) FILTER (WHERE (sentiment = 'negative'::text)))::integer AS negative_count, (count(*) FILTER (WHERE (sentiment = 'neutral'::text)))::int …` |
| `latest_briefing_view` | `SELECT id, briefing_date, pulse_score, headline, narrative, key_wins, key_risks, recommended_actions, generated_by, created_by, created_at FROM executive_briefings ORDER BY briefing_date DESC, created_at DESC LIMIT 1` |
| `race_rivalries_view` | `WITH overtake_pairs AS ( SELECT race_events.season_id, race_events.salesperson_id AS overtaker_id, (COALESCE((race_events.metadata ->> 'overtaken_id'::text), (race_events.metadata ->> 'overtaken'::text)))::uuid AS overtaken_id, race_events.created_at FROM race_events WHERE ((race_events.event_type = …` |
| `race_spectator_view` | `SELECT season_id, car_id, salesperson_id, salesperson_name, avatar_url, car_number, primary_color, secondary_color, car_style, nickname, role_type, total_sales, deals_count, score, progress FROM race_leaderboard_view` |
| `follow_up_audit_view` | `SELECT al.id, al.sale_id, s.client_name AS lead_name, al.user_id, sp.name AS user_name, al.action_type, al.details, al.status, al.retry_count, al.created_at FROM ((follow_up_audit_logs al LEFT JOIN sales s ON ((al.sale_id = s.id))) LEFT JOIN salespeople sp ON ((al.user_id = sp.auth_user_id)))` |
| `competitive_ranking` | `SELECT mv_competitive_ranking.id, mv_competitive_ranking.name, mv_competitive_ranking.avatar_url, mv_competitive_ranking.role, mv_competitive_ranking.total_sales, mv_competitive_ranking.deals_count, mv_competitive_ranking.leads_count, mv_competitive_ranking.rank FROM mv_competitive_ranking WHERE (NO …` |
| `web_vitals_p75_last7d` | `SELECT route, metric, count(*) AS samples, percentile_cont((0.75)::double precision) WITHIN GROUP (ORDER BY value) AS p75, percentile_cont((0.95)::double precision) WITHIN GROUP (ORDER BY value) AS p95, avg(value) AS avg_value, ((sum( CASE WHEN (rating = 'poor'::text) THEN 1 ELSE 0 END))::double pre …` |
| `v_rate_limit_blocked_sellers` | `SELECT identifier, identifier_type, action AS endpoint, request_count, window_start, window_end AS blocked_until, EXTRACT(epoch FROM (window_end - now())) AS seconds_until_unblock, created_at FROM rate_limit_logs WHERE ((action = 'quote-sync-promo-champions'::text) AND (blocked = true) AND (window_e …` |
| `v_quote_to_sale_invariants` | `WITH dup AS ( SELECT count(*) AS n FROM ( SELECT orders.order_number FROM orders WHERE (orders.order_number IS NOT NULL) GROUP BY orders.order_number HAVING (count(*) > 1)) d ), orphans AS ( SELECT count(*) AS n FROM sales s WHERE ((s.source = ANY (ARRAY['quote_conversion'::text, 'gift_store'::text] …` |
| `v_security_definer_exposure` | `SELECT n.nspname AS schema_name, p.proname AS function_name, pg_get_function_identity_arguments(p.oid) AS args, has_function_privilege('anon'::name, p.oid, 'EXECUTE'::text) AS anon_can_execute, has_function_privilege('authenticated'::name, p.oid, 'EXECUTE'::text) AS authenticated_can_execute, has_fu …` |
| `v_platform_wal_health` | `SELECT ( SELECT pg_size_pretty(sum(pg_ls_waldir.size)) AS pg_size_pretty FROM pg_ls_waldir() pg_ls_waldir(name, size, modification)) AS wal_dir_size, ( SELECT pg_size_pretty(pg_database_size(current_database())) AS pg_size_pretty) AS db_size, ( SELECT count(*) AS count FROM pg_replication_slots WHER …` |
| `v_platform_slo` | `WITH days AS ( SELECT (generate_series((((CURRENT_DATE - '29 days'::interval))::date)::timestamp with time zone, (CURRENT_DATE)::timestamp with time zone, '1 day'::interval))::date AS day ), dispatch AS ( SELECT (date_trunc('day'::text, wd.created_at))::date AS day, count(*) FILTER (WHERE (wd.succee …` |
| `v_quote_conversion_history` | `SELECT a.id AS audit_id, a.created_at AS occurred_at, a.quote_id, q.title AS quote_title, q.client_name AS quote_client, a.sale_id, a.order_id, a.order_number, a.previous_status, a.new_status, a.reused_order, a.idempotent, a.success, a.error_code, a.error_message, a.latency_ms, a.request_id, a.actor …` |
| `v_quote_conversion_metrics_daily` | `SELECT (date_trunc('day'::text, created_at))::date AS day, count(*) AS attempts, count(*) FILTER (WHERE success) AS successes, count(*) FILTER (WHERE (NOT success)) AS failures, count(*) FILTER (WHERE idempotent) AS idempotent_hits, count(*) FILTER (WHERE reused_order) AS reused_orders, round((((cou …` |
| `v_web_vitals_p75` | `SELECT (date_trunc('day'::text, created_at))::date AS day, COALESCE(NULLIF(route, ''::text), '/'::text) AS route, CASE WHEN (viewport_width IS NULL) THEN 'unknown'::text WHEN (viewport_width < 768) THEN 'mobile'::text WHEN (viewport_width < 1024) THEN 'tablet'::text ELSE 'desktop'::text END AS devic …` |
| `sales_with_markup` | `SELECT id, client_id, client_name, product_id, product_name, sku, amount, status, salesperson_id, sdr_id, closer_id, created_at, updated_at, markup_pct, cost_source, cost_synced_at, CASE WHEN (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role)) THEN unit_cost ELSE N …` |
| `mv_competitive_ranking` | `WITH monthly_sales AS ( SELECT sales.salesperson_id, sum(sales.amount) AS total_sales, count(*) AS deals_count FROM private.sales_reais sales WHERE ((sales.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])) AND (COALESCE(sales.closed_at, sales.updated_at) >= (date_trunc('month'::t …` |
| `bi_abc_vendas` | `WITH ganhas AS ( SELECT s.amount, s.product_name, COALESCE(s.client_id::text, CASE WHEN s.client_name IS NOT NULL THEN 'name:' \|\| s.client_name ELSE NULL END) AS cliente_key, s.client_name, s.created_at FROM public.sales s WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text]) …` |
| `bi_abc_janelas` | `WITH ganhas AS ( SELECT s.amount, COALESCE(s.client_id::text, CASE WHEN s.client_name IS NOT NULL THEN 'name:' \|\| s.client_name ELSE NULL END) AS cliente_key, s.client_name, s.created_at FROM public.sales s WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text]) ), janelas AS ( …` |
| `evento_fila_saude` | `SELECT d.nome AS destino, d.ativo, count(*) FILTER (WHERE (e.status = 'pendente'::text)) AS pendentes, count(*) FILTER (WHERE ((e.status = ANY (ARRAY['erro'::text, 'enviando'::text])) AND (e.ultimo_erro IS NOT NULL))) AS com_erro, count(*) FILTER (WHERE (e.status = 'morto'::text)) AS mortos, ( SELEC …` |
| `vw_pedidos_reais` | `SELECT id, user_id, order_number, status, subtotal, shipping, total, cancellation_reason, created_at, updated_at, quote_id, client_id, salesperson_id, notes, metadata, credit_status, credit_limit_approved, credit_max_installments, credit_notes, credit_decided_at, prazo_prometido, inicio_contagem, pr …` |
| `evento_fila_motivos` | `SELECT 'sem_destino'::text AS motivo, NULL::text AS destino, count(*) AS quantidade, min(f.criado_em) AS mais_antiga FROM evento_publicacao_falha f WHERE ((f.motivo = 'sem_destino'::text) AND (f.republicado_em IS NULL)) GROUP BY 'sem_destino'::text UNION ALL SELECT 'entrega_morta'::text AS motivo, e …` |
| `evento_rota_saude` | `SELECT d.nome AS destino, d.ativo, CASE WHEN (NOT d.ativo) THEN 'desligado'::text WHEN (t.status IS NULL) THEN 'sem_teste'::text WHEN (t.status = 'entregue'::text) THEN 'ok'::text WHEN ((t.status = ANY (ARRAY['pendente'::text, 'enviando'::text])) AND (t.ultimo_erro IS NULL)) THEN 'aguardando'::text …` |
| `evento_rota_entrada` | `SELECT origem, max(recebido_em) AS ultimo_teste_recebido_em, count(*) AS testes_recebidos FROM evento_inbox i WHERE (tipo = 'kit.rota.teste'::text) GROUP BY origem` |
| `evento_inbox_sem_tratador` | `SELECT tipo, origem, count(*) AS quantidade, min(recebido_em) AS mais_antigo, max(recebido_em) AS mais_recente FROM evento_inbox i WHERE ((processado_em IS NULL) AND ((motivo = 'sem_tratador'::text) OR (EXISTS ( SELECT 1 FROM evento_inbox_erros x WHERE ((x.evento_id = i.evento_id) AND (x.resolvido_e …` |
| `private.sales_visiveis` | `SELECT id, client_name, product_name, amount, status, category, created_at, updated_at, salesperson_id, source, pipeline_id, forecast_category, account_id, broadcast_sent_at, script_variant, client_id, product_id, sku, stock_reduced, enrichment_data, enrichment_status, lost_to_competitor_id, competi …` |
| `private.orders_visiveis` | `SELECT id, user_id, order_number, status, subtotal, shipping, total, cancellation_reason, created_at, updated_at, quote_id, client_id, salesperson_id, notes, metadata, credit_status, credit_limit_approved, credit_max_installments, credit_notes, credit_decided_at, prazo_prometido, inicio_contagem, pr …` |
| `private.quotes_visiveis` | `SELECT id, sale_id, client_name, title, description, total_value, status, external_reference, valid_until, sent_at, approved_at, rejected_at, rejection_reason, created_by, notes, created_at, updated_at, quote_number, subtotal, discount_percent, discount_amount, client_email, client_phone, seller_nam …` |
| `private.prospect_cadences_visiveis` | `SELECT id, sale_id, cadence_id, salesperson_id, status, started_at, current_step, next_action_date, completed_at, created_at, updated_at, enrolled_via_rule_id, enrollment_source, paused_reason, paused_at, quote_id, funnel_stage, prioridade FROM prospect_cadences pc WHERE (( SELECT ve_demonstracao() …` |
| `private.sales_reais` | `SELECT id, client_name, product_name, amount, status, category, created_at, updated_at, salesperson_id, source, pipeline_id, forecast_category, account_id, broadcast_sent_at, script_variant, client_id, product_id, sku, stock_reduced, enrichment_data, enrichment_status, lost_to_competitor_id, competi …` |
| `private.quotes_reais` | `SELECT id, sale_id, client_name, title, description, total_value, status, external_reference, valid_until, sent_at, approved_at, rejected_at, rejection_reason, created_by, notes, created_at, updated_at, quote_number, subtotal, discount_percent, discount_amount, client_email, client_phone, seller_nam …` |
| `vw_chaves_sem_dono` | `select tabela, entidade, coluna, dono, sem_chave, total, case when total = 0 then 0::numeric else round(100.0 * sem_chave / total, 2) end as pct_sem_chave from public.chaves_sem_dono()` |
| `tarefa_inbox_sem_tratador` | `select i.tipo, i.origem, count(*)::bigint as quantidade, min(i.recebido_em) as mais_antigo, max(i.recebido_em) as mais_recente from public.tarefa_inbox i where i.processado_em is null and i.resultado->>'sem_tratador' = 'true' group by i.tipo, i.origem` |

### G.3 Funções de cálculo/decisão no código

- **applyTemplate(text: string)** — `src/components/activities/ActivityLogForm.tsx`
  ```
  const currentNotes = form.getValues('notes'); form.setValue('notes', currentNotes ? `${currentNotes}\n\n${text}` : text); toast.success('Template aplicado!');
  ```
- **validar()** — `src/components/admin/saude-operacional/ManutencaoTab.tsx`
  ```
  const n = Number(dias); const v = validarDias(n, m.logsDiasMin, m.logsDiasMax); if (!v.valido) { toast.error(v.motivo); return null; } return n;
  ```
- **textoValor(v: unknown)** — `src/components/admin/saude-operacional/VersoesTab.tsx`
  ```
  if (v === undefined) return '—'; if (typeof v === 'string') return v === '' ? '(vazio)' : v; return JSON.stringify(v);
  ```
- **aplicar()** — `src/components/admin/seguranca/FalhasDeLoginPanel.tsx`
  ```
  const candidata = { limiar: Number(limiar), janelaMinutos: Number(janela) }; const msg = validarPolitica(candidata); setErroPolitica(msg); if (!msg) setPolitica(candidata);
  ```
- **computeHealthScore(client: { total_value: number; last_purchase_date: string | null; activity_count: number; })** — `src/components/analytics/ClientHealthPanel.tsx`
  ```
  score: number; category: 'healthy' | 'at_risk' | 'critical'; factors: string[]
  ```
- **formatCurrency(value: number)** — `src/components/analytics/PerformanceComparison.tsx`
  ```
  return formatBRL(value);
  ```
- **formatCurrency(value: number)** — `src/components/analytics/performance/PerformanceCharts.tsx`
  ```
  return formatBRL(value);
  ```
- **formatCurrency(value: number)** — `src/components/analytics/performance/SalespersonCard.tsx`
  ```
  return formatBRL(value);
  ```
- **calculateRiskLevel(daysWithoutActivity: number | null, daysInStage: number | null, status: string)** — `src/components/assistant/dealRiskCalculator.ts`
  ```
  const reasons: string[] = []; let riskScore = 0; if (!isOpenSaleStatus(status)) { return { level: 'low', label: 'Concluído', color: 'text-muted-foreground', bgColor: 'bg-muted/50', icon: React.createElement(CheckCircle, { className: 'h-3.5 w-3.5' }), reasons: ['Deal já foi concluído'], action: { text: 'Deal finalizado - nenhuma ação necessária', icon: '✅' }, }; } if (daysWithoutActivity !== null) { if (daysWithoutActivity >= 14) { riskScore += 3; reasons.push(`${daysWithoutActivity} dias sem ati …
  ```
- **calculateChange(current: number, previous: number)** — `src/components/bi/BIMetricCard.tsx`
  ```
  if (previous === 0) return current > 0 ? 100 : 0; return ((current - previous) / previous) * 100;
  ```
- **formatCurrency(value: number)** — `src/components/bi/BIVendedorCharts.tsx`
  ```
  return `${formatBRL(value)}`;
  ```
- **validateSteps()** — `src/components/cadences/CreateCadenceDialog.tsx`
  ```
  const errors: Record<number, string[]> = {}; let isValid = true; steps.forEach((s, index) => { const result = stepInputSchema.safeParse(s); if (!result.success) { errors[index] = result.error.issues.map(err => err.message); isValid = false; } }); let lastDay = 0; steps.forEach((s, index) => { if (s.day_number <= lastDay) { const e = errors[index] || []; e.push(`Dia deve ser maior que ${lastDay}`); errors[index] = e; isValid = false; } lastDay = s.day_number; }); setStepErrors(errors); return isV …
  ```
- **applyOutcomeRules(outcome: string, saleId: string, prospectCadenceId: string, taskId: string)** — `src/components/cadences/TodaysCadenceTasks.tsx`
  ```
  try { const { data: rules } = await supabase .from('cadence_outcome_rules') .select('*') .eq('outcome', outcome); if (rules && rules.length > 0) { const rule = rules[0]; // 1. Atualizar etapa do funil if (rule.to_stage) { await updateStage.mutateAsync({ saleId, stage: rule.to_stage }); } // 2. Ações de Cadência (Próximos Passos) if (rule.next_action === 'pause') { await supabase .from('prospect_cadences') .update({ status: 'paused' }) .eq('id', prospectCadenceId); } else if (rule.next_action === …
  ```
- **formatCurrency(value: number)** — `src/components/clients/Client360ViewHelpers.ts`
  ```
  
  ```
- **computeSegmentDiff(value: number, segmentAverage: number)** — `src/components/clients/Client360ViewHelpers.ts`
  ```
  if (!segmentAverage) return 0; return ((value - segmentAverage) / segmentAverage) * 100;
  ```
- **formatCurrencyFull(value: number | string)** — `src/components/closer/CloserRevenueComparison.tsx`
  ```
  formatBRL(Number(value))
  ```
- **formatCurrency(value: number | string)** — `src/components/closer/CloserRevenueEvolution.tsx`
  ```
  const num = Number(value); if (num >= 1000) { return `R$ ${(num / 1000).toFixed(0)}k`; } return `R$ ${num.toFixed(0)}`;
  ```
- **ScorecardWeightsPanel()** — `src/components/coaching/config/ScorecardWeightsPanel.tsx`
  ```
  const { data, isLoading, isError, error } = useCoachingScorecardConfig(); const salvar = useSalvarScorecardConfig(); const [linhas, setLinhas] = useState<LinhaEditavel[]>([]); useEffect(() => { if (!data) return; setLinhas( DIMENSOES_DO_SCORECARD.map(dim => { const existente = data.find(d => d.dimension_name === dim); return { id: existente?.id, nome: dim, peso: existente?.weight ?? 0, ativo: existente ? existente.is_active !== false : false, }; }) ); }, [data]); const validacao = useMemo(() => …
  ```
- **formatCurrency(v: number)** — `src/components/coaching/impact/impactHelpers.ts`
  ```
  return formatBRL(v || 0);
  ```
- **valorLegivel(valor: unknown)** — `src/components/comercial/HistoricoDaExcecao.tsx`
  ```
  if (valor == null || valor === '') return '—'; if (typeof valor === 'boolean') return valor ? 'sim' : 'não'; return String(valor);
  ```
- **PriceAlertsPanel({ alerts, unreadCount, onMarkAllRead, formatCurrency, }: PriceAlertsPanelProps)** — `src/components/comparador/PriceAlertsPanel.tsx`
  ```
  return ( <Card className="glass border-status-warning/30 bg-status-warning/5"> <CardHeader className="pb-2"> <div className="flex items-center justify-between"> <CardTitle className="text-section-title flex items-center gap-2"> <AlertTriangle className="h-5 w-5 text-status-warning" /> Alertas de Preço </CardTitle> {unreadCount > 0 && ( <Button variant="ghost" size="sm" onClick={onMarkAllRead}> Marcar todos como lidos </Button> )} </div> </CardHeader> <CardContent> {alerts.length > 0 ? ( <div cla …
  ```
- **PriceHistoryTable({ priceHistory, formatCurrency, }: PriceHistoryTableProps)** — `src/components/comparador/PriceHistoryTable.tsx`
  ```
  if (!priceHistory || priceHistory.length === 0) return null; return ( <Card className="glass border-border/40"> <CardHeader> <CardTitle className="text-section-title flex items-center gap-2"> <History className="h-5 w-5" /> Histórico Recente de Preços </CardTitle> <CardDescription>Últimas alterações de preço dos fornecedores</CardDescription> </CardHeader> <CardContent> <Table> <TableHeader> <TableRow> <TableHead>Produto</TableHead> <TableHead>Fornecedor</TableHead> <TableHead className="text-ri …
  ```
- **validarLiga(valores: LigaFormValores, existentes: readonly LigaExistente[], editandoId: string | null)** — `src/components/competitive/ligaForm.ts`
  ```
  const erros: ErrosLiga = {}; const name = valores.name.trim(); if (!name) { erros.name = 'Informe o nome da liga'; } else if (name.length > NOME_MAX) { erros.name = `Use no máximo ${NOME_MAX} caracteres`; } else if ( existentes.some( l => l.id !== editandoId && l.name.trim().toLowerCase() === name.toLowerCase() ) ) { erros.name = 'Já existe uma liga com esse nome'; } const icon = valores.icon.trim(); if (!icon) { erros.icon = 'Informe um ícone (um emoji)'; } else if (Array.from(icon).length > IC …
  ```
- **valorPadraoDoTipo(tipo: TipoPremio)** — `src/components/competitive/premioForm.ts`
  ```
  return String(tipo === 'xp' ? 50 : tipo === 'power_up' ? 2 : 1);
  ```
- **validarPremio(v: PremioFormValores, existentes: readonly PremioExistente[], editandoId: string | null)** — `src/components/competitive/premioForm.ts`
  ```
  const erros: ErrosPremio = {}; const label = v.label.trim(); if (!label) erros.label = 'Informe o nome do prêmio'; else if (label.length > NOME_MAX) erros.label = `Use no máximo ${NOME_MAX} caracteres`; else if ( existentes.some( p => p.id !== editandoId && p.label.trim().toLowerCase() === label.toLowerCase() ) ) { erros.label = 'Já existe um prêmio com esse nome'; } const lim = LIMITES[v.prize_type]; const valor = lerInteiro(v.prize_value); if (valor === null || valor < lim.min || valor > lim.m …
  ```
- **ScorecardDimensionsBar({ talk, questions, objections, sentiment, moments, }: Props)** — `src/components/conversational/coaching/ScorecardDimensionsBar.tsx`
  ```
  const rows = [ { key: 'talk', score: talk }, { key: 'questions', score: questions }, { key: 'objections', score: objections }, { key: 'sentiment', score: sentiment }, { key: 'moments', score: moments }, ]; return ( <div className="space-y-2"> {rows.map(r => { const medido = typeof r.score === 'number' && Number.isFinite(r.score); const pct = medido ? Math.max(0, Math.min(100, r.score as number)) : 0; return ( <div key={r.key} className="flex items-center gap-2"> <span className="text-xs w-28 shr …
  ```
- **ScorecardRadial({ score, health, size = 160 }: Props)** — `src/components/conversational/coaching/ScorecardRadial.tsx`
  ```
  const data = [ { name: 'score', value: Math.max(0, Math.min(100, score)), fill: healthHsl(health) }, ]; return ( <div className="relative" style={{ width: size, height: size }}> <ResponsiveContainer width="100%" height="100%"> <RadialBarChart innerRadius="70%" outerRadius="100%" data={data} startAngle={225} endAngle={-45} > <PolarAngleAxis type="number" domain={[0, 100]} tick={false} /> <RadialBar background={{ fill: 'hsl(var(--muted))' }} dataKey="value" cornerRadius={8} /> </RadialBarChart> </ …
  ```
- **validarPesos(linhas: LinhaDePeso[])** — `src/components/conversational/coaching/coachingConfig.ts`
  ```
  const ativas = linhas.filter(l => l.ativo); if (ativas.length === 0) { return { soma: 0, valido: false, mensagem: 'Ative ao menos uma dimensão.' }; } const invalida = ativas.find( l => !Number.isInteger(l.peso) || l.peso < 0 || l.peso > 100 ); if (invalida) { return { soma: ativas.reduce((acc, l) => acc + (Number.isFinite(l.peso) ? l.peso : 0), 0), valido: false, mensagem: `Peso de "${rotuloDaDimensao(invalida.nome)}" deve ser inteiro de 0 a 100.`, }; } const soma = ativas.reduce((acc, l) => acc …
  ```
- **validarBenchmark(b: BenchmarkEditavel)** — `src/components/conversational/coaching/coachingConfig.ts`
  ```
  const valores = [b.p25, b.p50, b.p75, b.target_min, b.target_max]; if (valores.some(v => typeof v !== 'number' || !Number.isFinite(v))) { return 'Preencha todos os campos com números.'; } if (valores.some(v => v < 0)) return 'Valores não podem ser negativos.'; if (!(b.p25 <= b.p50 && b.p50 <= b.p75)) { return 'Os percentis precisam seguir p25 ≤ p50 ≤ p75.'; } if (b.target_min > b.target_max) return 'Meta mínima não pode passar da meta máxima.'; return null;
  ```
- **validarGatilho(palavra: string, ativoId: string | null)** — `src/components/conversational/coaching/coachingConfig.ts`
  ```
  if (normalizarTexto(palavra).length < 3) { return 'A palavra-chave precisa de ao menos 3 caracteres.'; } if (!ativoId) return 'Escolha o material que deve ser sugerido.'; return null;
  ```
- **RankingRowCard({ row, maxRevenue, index, }: { row: RankingRow; maxRevenue: number; index: number; })** — `src/components/dashboard/FuturisticRanking.tsx`
  ```
  const accent = positionAccent(row.position); const Icon = accent.icon; const pct = maxRevenue > 0 ? (row.revenue / maxRevenue) * 100 : 0; const isTop3 = row.position <= 3; return ( <motion.div layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }} className="relative group" > {isTop3 && ( <div className="absolute inset-0 rounded-xl opacity-30 blur-xl pointer-events-none transition-opacity group-hover:op …
  ```
- **formatCurrencyCompact(v: number)** — `src/components/dashboard/PeriodTrendChart.tsx`
  ```
  
  ```
- **scoreTone(score: number)** — `src/components/executive-briefing/briefingHelpers.ts`
  ```
  if (score >= 75) return { label: 'Excelente', color: 'text-status-success', bg: 'bg-status-success/10', border: 'border-status-success/30', }; if (score >= 50) return { label: 'Saudável', color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30', }; if (score >= 30) return { label: 'Atenção', color: 'text-status-warning', bg: 'bg-status-warning/10', border: 'border-status-warning/30', }; return { label: 'Crítico', color: 'text-destructive', bg: 'bg-destructive/10', border: 'border- …
  ```
- **calculateRevenue()** — `src/components/intelligence/ScenarioSimulator.tsx`
  ```
  return formatBRL(pipeline[0] * conversion[0] * dealSize[0] * 100, { decimals: 2 });
  ```
- **ScoreRing({ score, size = 56 }: { score: number; size?: number })** — `src/components/lead-scoring/scoring-ui.tsx`
  ```
  const radius = (size - 8) / 2; const circumference = 2 * Math.PI * radius; const offset = circumference - (score / 100) * circumference; const color = score >= 80 ? 'stroke-status-error' : score >= 50 ? 'stroke-status-warning' : 'stroke-blue-500'; return ( <div className="relative" style={{ width: size, height: size }}> <svg width={size} height={size} className="-rotate-90"> <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={4} className="text-muted/30" …
  ```
- **aplicar()** — `src/components/pipeline/BulkStageBar.tsx`
  ```
  if (!targetStage) return; onApply(targetStage); setTargetStage(''); onTargetChange?.('');
  ```
- **salvarValor()** — `src/components/pipeline/DealCard.tsx`
  ```
  if (valorDigitado === null) return; if (!valorMudou) { setIsEditing(false); return; } corrigirNegocio( { saleId: deal.id, amount: valorDigitado }, { onSuccess: () => setIsEditing(false), // Erro já vira toast no hook; o Input volta ao valor gravado para o // vendedor não ficar olhando um número que o banco recusou. onError: () => setEditedAmount(deal.amount.toString()), } );
  ```
- **formatCurrency(value: number)** — `src/components/pipeline/DealRow.tsx`
  ```
  formatBRL(value, { decimals: 2 });
  ```
- **generateLocalSummary(deal: { client_name: string; amount: number | null; status: string; created_at: string; updated_at: string; })** — `src/components/pipeline/DealSummaryCard.tsx`
  ```
  summary: string; next_steps: string[]; risks: string[]
  ```
- **calcularConversao(stages: { id: string }[], dealsByStage: Record<string, Deal[]> | undefined, index: number)** — `src/components/pipeline/forecast.ts`
  ```
  const atual = dealsByStage?.[stages[index]?.id ?? '']?.length || 0; const nextStage = stages[index + 1]; const proxima = nextStage ? dealsByStage?.[nextStage.id]?.length || 0 : 0; if (atual === 0) return 0; return Math.round((proxima / (atual + proxima)) * 100);
  ```
- **validarRegistroDePerda(r: RegistroDePerda)** — `src/components/pipeline/motivoDePerda.ts`
  ```
  const erros: Record<string, string> = {}; if (!ehMotivoDePerda(r.motivo)) { erros.motivo = 'Escolha o motivo da perda.'; } return { valido: Object.keys(erros).length === 0, erros };
  ```
- **DiscountOptimizer({ baseWinRate, discountElasticity, avgDealValue, avgMargin, }: Props)** — `src/components/pricing/DiscountOptimizer.tsx`
  ```
  const [discount, setDiscount] = useState([10]); // Parâmetros medidos no histórico (edge pricing-intelligence); sem dados // suficientes exibimos nota em vez de simular com números inventados. const hasData = baseWinRate != null && discountElasticity != null && avgDealValue != null && avgMargin != null && avgDealValue > 0; const wrBase = baseWinRate ?? 0; const elasticity = discountElasticity ?? 0; const dealValue = avgDealValue ?? 0; const marginBase = avgMargin ?? 0; const d = discount[0] / 10 …
  ```
- **PriceElasticityChart({ data, optimalPrice, productName, }: Props)** — `src/components/pricing/PriceElasticityChart.tsx`
  ```
  // Sem fallback sintético: só exibimos pontos medidos no histórico real. const chartData = useMemo(() => data ?? [], [data]); const hasData = chartData.length > 0 && optimalPrice != null; const optPrice = optimalPrice ?? 0; return ( <Card className="glass border-white/5 overflow-hidden shadow-2xl bg-slate-950/40 relative"> {/* Background Decor */} <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_50%_120%,rgba(var(--primary),0.1),transparent)] pointer-events-none …
  ```
- **totalUtilizavel(total: number | null | undefined)** — `src/components/purchase-intelligence/desempenhoDoPedido.ts`
  ```
  if (total === null || total === undefined) return null; const valor = Number(total); return Number.isFinite(valor) ? valor : null;
  ```
- **taxaDeRecompra(vendas: VendaDoResumo[])** — `src/components/purchase-intelligence/resumoFinanceiro.ts`
  ```
  const porCliente = new Map<string, number>(); for (const v of vendas) { const k = chaveDoCliente(v); if (!k) continue; porCliente.set(k, (porCliente.get(k) ?? 0) + 1); } const compradores = porCliente.size; const recorrentes = [...porCliente.values()].filter(n => n >= 2).length; return { compradores, recorrentes, percentual: compradores > 0 ? Math.round((recorrentes / compradores) * 100) : null, };
  ```
- **converter()** — `src/components/quotes/QuoteDetailDialog.tsx`
  ```
  const situacao = await situacaoNoMinimo(quote); if (situacao === 'pedir') setPedindoAutorizacao(true); else if (situacao === 'esperando') toast.info(ESPERANDO_AUTORIZACAO); else { convertToSale.mutate(quote.id, { onSuccess: r => { if (!r.aguardando_autorizacao) onOpenChange(false); }, }); }
  ```
- **ValorEmEspera({ espera }: { espera: AprovacaoEmEspera })** — `src/components/quotes/ValorEmEspera.tsx`
  ```
  return ( <div className="mt-1 space-y-0.5 text-xs text-status-warning"> <p className="font-medium"> Aprovado pelo cliente. O pedido espera a confirmação do valor: </p> <ul className="list-disc pl-4"> {espera.itens.map((i, n) => ( <li key={n}> {i.item ?? 'Item'}: {i.texto ?? MOTIVO[i.motivo] ?? 'valor a confirmar'} </li> ))} </ul> </div> );
  ```
- **rejeicaoValida(status: string, rejectionReason: string | null | undefined)** — `src/components/quotes/rejeicaoDeOrcamento.ts`
  ```
  return status !== 'rejected' || ehMotivoDePerda((rejectionReason ?? '').trim());
  ```
- **RankBadge({ rank, size = 'sm', className }: RankBadgeProps)** — `src/components/race/RankBadge.tsx`
  ```
  const dims = size === 'md' ? 'h-6 w-6 text-xs' : 'h-5 w-5 text-[10px]'; const iconSize = size === 'md' ? 14 : 11; const ariaLabel = RANK_LABELS[rank] ?? `Posição ${rank}`; if (rank === 1) { return ( <span aria-label={ariaLabel} className={cn( 'inline-flex items-center justify-center rounded-full bg-warning/20 ring-1 ring-warning/60', dims, className )} > <Crown className="text-warning" strokeWidth={2.5} width={iconSize} height={iconSize} /> </span> ); } if (rank === 2) { return ( <span aria-labe …
  ```
- **ScoreBreakdownCard({ entry, rules }: Props)** — `src/components/race/ScoreBreakdownCard.tsx`
  ```
  const breakdown = rules.map(r => { const raw = rawValueFor(entry, r.metric_code as MetricCode); const points = raw * Number(r.points_per_unit) * Number(r.weight); return { ...r, raw, points }; }); const totalPoints = breakdown.reduce((s, b) => s + b.points, 0) || 1; return ( <Card className="border-border/60"> <CardHeader className="pb-2"> <CardTitle className="text-section-title text-sm flex items-center gap-2"> Composição do score <TooltipProvider> <Tooltip> <TooltipTrigger asChild> <Info clas …
  ```
- **computeLapInfo(progress: number, totalLaps = 10)** — `src/components/race/raceTrackHelpers.ts`
  ```
  current: number; total: number
  ```
- **applyPreset(preset: 'volume' | 'qualidade' | 'equilibrado')** — `src/components/race/admin/ScoringRulesEditor.tsx`
  ```
  const p = PRESETS[roleType][preset]; setRules( ROLE_METRICS[roleType].map(mc => ({ metric_code: mc, weight: p[mc]?.weight ?? 1, points_per_unit: p[mc]?.points_per_unit ?? 1, label: METRIC_LABELS[mc].label, })) );
  ```
- **validarEscuderia(valores: EscuderiaValores, existentes: readonly { id: string; name: string }[], editandoId: string | null)** — `src/components/race/admin/escuderias.ts`
  ```
  const erros: ErrosEscuderia = {}; const name = valores.name.trim(); if (!name) { erros.name = 'Informe o nome da escuderia'; } else if (name.length > NOME_MAX) { erros.name = `Use no máximo ${NOME_MAX} caracteres`; } else if ( existentes.some( t => t.id !== editandoId && t.name.trim().toLowerCase() === name.toLowerCase() ) ) { erros.name = 'Já existe uma escuderia com esse nome nesta temporada'; } const emoji = valores.emoji.trim(); if (Array.from(emoji).length > EMOJI_MAX) { erros.emoji = `Use …
  ```
- **rankIcon(rank: number)** — `src/components/ranking/RankingPositionBanner.tsx`
  ```
  if (rank === 1) return <Crown className="h-5 w-5" />; if (rank <= 3) return <Trophy className="h-5 w-5" />; return <TrendingUp className="h-5 w-5" />;
  ```
- **rankAccent(rank: number)** — `src/components/ranking/RankingPositionBanner.tsx`
  ```
  if (rank === 1) return 'from-yellow-500/20 to-amber-600/10 border-yellow-500/40 text-yellow-500'; if (rank === 2) return 'from-purple-500/20 to-violet-600/10 border-purple-500/40 text-purple-400'; if (rank === 3) return 'from-amber-500/20 to-orange-600/10 border-amber-500/40 text-amber-500'; return 'from-primary/15 to-primary/5 border-primary/30 text-primary';
  ```
- **RankingPositionBanne(r)** — `src/components/ranking/RankingPositionBanner.tsx`
  ```
  className?: string
  ```
- **RankingTab({ ranking, leader, formatCurrency, }: RankingTabProps)** — `src/components/ranking/RankingTab.tsx`
  ```
  const top3 = ranking.slice(0, 3).map(p => ({ id: p.id, name: p.name, avatar_url: p.avatar_url, totalSales: p.totalSales, completedSales: p.dealsCount, goalProgress: leader ? (p.totalSales / leader.totalSales) * 100 : 100, })); const others = ranking.slice(3); return ( <div className="space-y-8"> {/* Cinematic Podium */} {ranking.length >= 3 && ( <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8" > <RankingPodium top3={top3} /> </motion.div> )} {/* Ranking …
  ```
- **gerar()** — `src/components/reporting/ReportLinksPanel.tsx`
  ```
  if (!reportId) { toast.error('Escolha o relatório.'); return; } const expires = validade === 'nunca' ? null : new Date(Date.now() + Number(validade) * 24 * 60 * 60 * 1000).toISOString(); criar.mutate( { report_id: reportId, expires_at: expires, allowed_domains: normalizarDominios(dominios), }, { onSuccess: token => { setAberto(false); setReportId(''); setDominios(''); void copiar(token); }, } );
  ```
- **generateEmbedToken()** — `src/components/reporting/embedHelpers.ts`
  ```
  const arr = new Uint8Array(24); crypto.getRandomValues(arr); return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
  ```
- **computeStageDeltas(current: FunnelStageBasic[], previous: FunnelStageBasic[])** — `src/components/reporting/funnelReportHelpers.ts`
  ```
  const prevMap = new Map(previous.map(p => [p.stage, p])); return current.map(c => { const p = prevMap.get(c.stage); const prevCount = p?.count ?? 0; const countDelta = c.count - prevCount; const countDeltaPct = prevCount > 0 ? (countDelta / prevCount) * 100 : c.count > 0 ? 100 : 0; return { stage: c.stage, countDelta, countDeltaPct: Math.round(countDeltaPct * 10) / 10, valueDelta: c.value - (p?.value ?? 0), conversionDelta: Math.round((c.conversionRate - (p?.conversionRate ?? 0)) * 10) / 10, }; …
  ```
- **validarAgendamento(f: FormularioDeAgendamento)** — `src/components/reporting/reportSchedulePure.ts`
  ```
  const erros: string[] = []; if (!f.report_id) erros.push('Escolha o relatório.'); if (!lerHorario(f.time_of_day)) erros.push('Informe o horário no formato HH:MM.'); if ( f.frequency === 'weekly' && (f.day_of_week === null || f.day_of_week < 0 || f.day_of_week > 6) ) { erros.push('Escolha o dia da semana.'); } if ( f.frequency === 'monthly' && (f.day_of_month === null || f.day_of_month < 1 || f.day_of_month > 31) ) { erros.push('Informe o dia do mês (1 a 31).'); } if (f.recipients.length === 0) e …
  ```
- **formatCurrency(value: number)** — `src/components/revenue-intelligence/calibration/calibrationHelpers.ts`
  ```
  return formatBRL(value);
  ```
- **formatCurrency(v: number)** — `src/components/revenue-intelligence/quota/quotaPredictorHelpers.ts`
  ```
  return formatBRL(v);
  ```
- **generateEmail()** — `src/components/sales/AIEmailDialog.tsx`
  ```
  setLoading(true); try { const { data, error } = await supabase.functions.invoke('ai-email-composer', { body: { mode: 'single', recipient_id: sale.client_id || sale.fullId, recipient_type: 'client', goal: 'follow_up', tone: 'consultivo', custom_instructions: instructions, }, }); if (error) throw error; setEmail(data); toast.success('E-mail personalizado gerado pela IA!'); } catch (err) { console.error(err); toast.error('Erro ao gerar e-mail com IA'); } finally { setLoading(false); }
  ```
- **generateInsights()** — `src/components/sdr/PerformanceCoaching.tsx`
  ```
  if (!metrics) return { strengths: [], improvements: [] }; const schedulingRate = metrics.current.schedulingRate; const leads = metrics.current.totalLeads; const qualified = metrics.current.qualifiedLeads; const active = metrics.current.activeProspects; const strengths = []; const improvements = []; // Dinamic insights based on real metrics if (schedulingRate > 20) { strengths.push( `Alta taxa de agendamento (${schedulingRate.toFixed(1)}%) - Acima da média do setor` ); } else if (schedulingRate > …
  ```
- **formatarValor(value: string | number, animatedValue: number)** — `src/components/sdr/SDRStatCard.tsx`
  ```
  if (typeof value === 'string') { return value.includes('%') ? `${animatedValue.toFixed(1)}%` : value; } return animatedValue.toLocaleString('pt-BR');
  ```
- **normalizeScore(score: number, max: number)** — `src/components/sequences/sendTimeHelpers.ts`
  ```
  if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0) return 0; const pct = (score / max) * 100; return Math.max(0, Math.min(100, pct));
  ```
- **EligibleBonusesCard({ salespersonId }: Props)** — `src/components/vendedor/EligibleBonusesCard.tsx`
  ```
  const { data, isLoading, isError, refetch } = useEligibleBonuses(salespersonId); const bonuses: EligibleBonusesResult = data ?? SEM_PREMIACOES; const { achieved, inProgress } = useMemo(() => { const a: EligibleBonus[] = []; const p: EligibleBonus[] = []; for (const b of bonuses) (b.achieved ? a : p).push(b); p.sort((x, y) => y.progress - x.progress); return { achieved: a, inProgress: p }; }, [bonuses]); useAutoAwardBonuses(achieved, salespersonId); if (isError) { return ( <Card className="p-4 bo …
  ```
- **RankingGridItem({ id, name, avatar_url, rank, totalSales, goalAmount, goalProgress, completedSales, role, index, }: RankingGridItemProps)** — `src/components/vendedores/RankingGridItem.tsx`
  ```
  const decor = getRankDecor(rank); const remaining = Math.max(goalAmount - totalSales, 0); return ( <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.03, duration: 0.4 }} > <Link to={`/vendedor/${id}`} className={cn( 'flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 hover:scale-[1.02] hover:border-primary/40 group relative overflow-hidden', decor.border, decor.bg )} > {/* Scanline Effect */} <div className …
  ```
- **RankingPodium({ top3 }: RankingPodiumProps)** — `src/components/vendedores/RankingPodium.tsx`
  ```
  if (top3.length < 3) return null; const maxSales = top3[0]?.totalSales || 1; return ( <div className="relative rounded-2xl border border-border/20 overflow-hidden bg-linear-to-b from-background via-background to-background/95 shadow-sm"> <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.08),transparent_60%)]" /> <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,hsl(var(--primary)/0.05),transparent_60%)]" /> <div className="absolute inse …
  ```
- **apply(id: string)** — `src/components/win-loss/ActionableInsightsPanel.tsx`
  ```
  const { error } = await supabase .from('win_loss_insights') .update({ applied_at: new Date().toISOString() }) .eq('id', id); if (error) { toast.error('Erro ao aplicar insight'); return; } toast.success('Insight marcado como aplicado'); qc.invalidateQueries({ queryKey: ['win-loss-insights'] });
  ```
- **scoreLabel(score: number)** — `src/components/win-loss/AtRiskDealsFromPatterns.tsx`
  ```
  
  ```
- **applyPreset(id: string)** — `src/components/win-loss/AtRiskSettingsPopover.tsx`
  ```
  if (!id) return; const preset = getPresetById(id as AtRiskPresetId); if (preset) onUpdate({ threshold: preset.threshold, limit: preset.limit });
  ```
- **parseConvertQuoteError(message: string)** — `src/hooks/quoteErrorMessages.ts`
  ```
  const match = /^\[([A-Z_]+)\]/.exec(message.trim()); const code = match?.[1] as ConvertQuoteErrorCode | undefined; if (code && code in CONVERT_QUOTE_ERROR_MESSAGES) return code; return 'UNKNOWN';
  ```
- **calc(sales: typeof currentSales)** — `src/hooks/useBenchmarkData.ts`
  ```
  const closed = sales.filter(s => isWonSaleStatus(s.status)); const revenue = closed.reduce((sum, s) => sum + (s.amount || 0), 0); const avgTicket = closed.length > 0 ? revenue / closed.length : 0; const convRate = sales.length > 0 ? (closed.length / sales.length) * 100 : 0; return { revenue, deals: closed.length, avgTicket, conversionRate: convRate };
  ```
- **calculateMetrics(rows: AgregadoStatus[])** — `src/hooks/useCloserMetrics.ts`
  ```
  const soma = (r: AgregadoStatus[]) => r.reduce((acc, x) => acc + Number(x.deals), 0); const somaValor = (r: AgregadoStatus[]) => r.reduce((acc, x) => acc + Number(x.valor), 0); const ganhas = rows.filter(r => isWonSaleStatus(r.status)); const totalDeals = soma(rows); const closedDeals = soma(ganhas); const totalValue = somaValor(rows); const closedValue = somaValor(ganhas); const conversionRate = totalDeals > 0 ? (closedDeals / totalDeals) * 100 : 0; const avgDealSize = closedDeals > 0 ? closedV …
  ```
- **somaValor(r: AgregadoStatus[])** — `src/hooks/useCloserMetrics.ts`
  ```
  
  ```
- **calcChange(curr: number, prev: number)** — `src/hooks/useCloserMetrics.ts`
  ```
  
  ```
- **invalidate()** — `src/hooks/useCriticalMoments.ts`
  ```
  
  ```
- **calculateStageScore(status: string, stageProbabilities: Record<string, number>)** — `src/hooks/useDealProbability.ts`
  ```
  return (stageProbabilities[status] ?? 0.2) * 100;
  ```
- **calculateValueScore(value: number)** — `src/hooks/useDealProbability.ts`
  ```
  return Math.min(value / 1000, 100);
  ```
- **calculateTimeScore(createdAt: string)** — `src/hooks/useDealProbability.ts`
  ```
  const days = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24); return Math.max(100 - days * 2, 0);
  ```
- **calculateEngagementScore(activityCount: number)** — `src/hooks/useDealProbability.ts`
  ```
  return Math.min(activityCount * 5, 100);
  ```
- **useEligibleBonuses(salespersonId: string | undefined)** — `src/hooks/useEligibleBonuses.ts`
  ```
  return useQuery({ queryKey: ['eligible-bonuses', salespersonId], enabled: !!salespersonId, staleTime: 60_000, queryFn: async (): Promise<EligibleBonusesResult> => { if (!salespersonId) return []; const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0); const [bonusesRes, salesRes, streakRes, allSalesRes, rankRes] = await Promise.all([ supabase .from('commission_bonuses') .select('*') .eq('is_active', true) .or(`salesperson_id.eq.${salespersonId},salesperson_id.is.nu …
  ```
- **invalidateFlagQueries(queryClient: ReturnType<typeof useQueryClient>)** — `src/hooks/useFeatureFlagsAdmin.ts`
  ```
  FLAG_QUERY_KEYS.forEach(queryKey => queryClient.invalidateQueries({ queryKey: [...queryKey] }) );
  ```
- **invalidateRoutingQueries(queryClient: QueryClient)** — `src/hooks/useLeadRouting.ts`
  ```
  queryClient.invalidateQueries({ queryKey: ['clients'] }); queryClient.invalidateQueries({ queryKey: ['client_portfolio'] }); queryClient.invalidateQueries({ queryKey: ['unassigned_clients'] }); queryClient.invalidateQueries({ queryKey: ['routing_history'] }); queryClient.invalidateQueries({ queryKey: ['salesperson_performance'] });
  ```
- **calculateCompanySizeScore(numColaboradores?: number | null)** — `src/hooks/useLeadScoring.ts`
  ```
  if (!numColaboradores) return 5; if (numColaboradores > 500) return 20; if (numColaboradores > 100) return 15; if (numColaboradores > 20) return 10; return 5;
  ```
- **generateLocalSuggestions(salespersonId: string)** — `src/hooks/useNextBestAction.ts`
  ```
  const { data: sp } = await supabase .from('salespeople') .select('name') .eq('id', salespersonId) .maybeSingle(); const { data: sales } = await supabase .from('sales') .select('id, client_name, amount, status, created_at, updated_at') .eq('salesperson_id', salespersonId) .order('created_at', { ascending: false }) .limit(20); const { data: activities } = await supabase .from('activities') .select('id, activity_type, outcome, created_at') .is('deleted_at', null) .eq('salesperson_id', salespersonId …
  ```
- **canAccess(resource: string, action: 'read' | 'write' | 'delete')** — `src/hooks/usePermissions.ts`
  ```
  return hasPermission(`${resource}:${action}`);
  ```
- **usePriceHistory(productId?: string)** — `src/hooks/usePriceHistory.ts`
  ```
  return useQuery({ queryKey: ['price-history', productId], queryFn: async () => { let query = supabase .from('price_history') .select( ` *, products:product_id (name), suppliers:supplier_id (name) ` ) .order('recorded_at', { ascending: false }) .limit(100); if (productId) { query = query.eq('product_id', productId); } const { data, error } = await query; if (error) throw error; return data as (PriceHistory & { products: { name: string }; suppliers: { name: string }; })[]; }, });
  ```
- **usePriceAlerts()** — `src/hooks/usePriceHistory.ts`
  ```
  const queryClient = useQueryClient(); const { data: alerts = [], isLoading } = useQuery({ queryKey: ['price-alerts'], queryFn: async () => { const { data, error } = await supabase .from('price_alerts') .select( ` *, products:product_id (name), suppliers:supplier_id (name) ` ) .order('created_at', { ascending: false }) .limit(50); if (error) throw error; return data as PriceAlert[]; }, }); const unreadCount = alerts.filter(a => !a.is_read).length; const markAsRead = useMutation({ mutationFn: asyn …
  ```
- **shouldAlert(queryKey: string)** — `src/hooks/useQueryPerformance.ts`
  ```
  if (!alertConfig.enabled) return false; const lastAlerted = alertedQueries.get(queryKey); if (lastAlerted && Date.now() - lastAlerted < ALERT_COOLDOWN_MS) { return false; } return true;
  ```
- **ehDescontoAcimaDaAlcada(err: unknown)** — `src/hooks/useQuotes.ts`
  ```
  const e = err as { code?: string; message?: string } | null | undefined; return e?.code === '42501' && (e.message ?? '').includes('desconto_acima_da_alcada');
  ```
- **calculateBackoffDelay(attemptNumber: number, baseDelay: number, maxDelay: number, multiplier: number, rand: ()** — `src/hooks/useRetryMutation.ts`
  ```
  number = Math.random
  ```
- **computeRunRateProjection(params: { mtdRevenue: number; goal: number; now?: Date; commissionRate?: number; })** — `src/hooks/useRunRateProjection.ts`
  ```
  const now = params.now ?? new Date(); const mtdRevenue = Math.max(0, params.mtdRevenue || 0); const goal = Math.max(0, params.goal || 0); const commissionRate = Math.max(0, params.commissionRate || 0); const monthStart = startOfMonth(now); const monthEnd = endOfMonth(now); const msPerDay = 24 * 60 * 60 * 1000; // Dias corridos: dia 1 do mês => daysElapsed = 1 (não 0), para paceDaily fazer sentido. const daysElapsed = Math.max( 1, Math.floor((now.getTime() - monthStart.getTime()) / msPerDay) + 1 …
  ```
- **calculateMetrics(sales: Array<{ id: string; status: string }>, tasks: Array<{ id: string }>)** — `src/hooks/useSDRMetrics.ts`
  ```
  const totalLeads = sales.length; const qualifiedLeads = sales.filter(s => ['qualified', 'proposal', 'negotiation', ...WON_SALE_STATUSES].includes( s.status ) ).length; const meetingsScheduled = tasks.length; const schedulingRate = totalLeads > 0 ? (meetingsScheduled / totalLeads) * 100 : 0; let coldLeads = 0, warmLeads = 0, hotLeads = 0; sales.forEach(sale => { const score = scoreMap.get(sale.id) || 0; if (score >= 75) hotLeads++; else if (score >= 50) warmLeads++; else coldLeads++; }); const ac …
  ```
- **calcChange(curr: number, prev: number)** — `src/hooks/useSDRMetrics.ts`
  ```
  
  ```
- **apply()** — `src/hooks/useScrollRestoration.ts`
  ```
  window.scrollTo({ top: target, behavior: 'instant' }); lastApplied = window.scrollY;
  ```
- **limiteValido(valor: unknown)** — `src/hooks/activities/sdrAlertConfigsHelpers.ts`
  ```
  const n = typeof valor === 'string' ? Number(valor.replace(',', '.')) : Number(valor); if (!Number.isFinite(n) || n < 0) return null; return n;
  ```
- **calcProgress(current: number, goal: number)** — `src/hooks/activities/useActivityGoals.ts`
  ```
  
  ```
- **callRankingApi(options: { supabaseUrl: string; method: RankingApiRoute['method']; path: string; token: string; route: RankingApiRoute; )** — `src/hooks/admin/rankingApiPlayground.ts`
  ```
  const { supabaseUrl, method, path, token, route, values } = options; const base = supabaseUrl.replace(/\/+$/, ''); const url = buildRequestUrl(base, path); const hasBody = method === 'POST' || method === 'PUT'; const startedAt = performance.now(); const response = await fetch(url, { method, headers: { Authorization: `Bearer ${token.trim()}`, ...(hasBody ? { 'Content-Type': 'application/json' } : {}), }, body: hasBody ? JSON.stringify(buildRequestBody(route, values)) : undefined, }); const raw = …
  ```
- **invalidate()** — `src/hooks/admin/useV4Callbacks.ts`
  ```
  qc.invalidateQueries({ queryKey: ['v4-dead-letters'] }); qc.invalidateQueries({ queryKey: ['v4-callback-kpis'] });
  ```
- **clientTotal(s)** — `src/hooks/bi/useBICloserTransformers.ts`
  ```
  value: number; count: number
  ```
- **invalidate(qc: ReturnType<typeof useQueryClient>)** — `src/hooks/cadences/useBulkQuoteCadenceMutations.ts`
  ```
  qc.invalidateQueries({ queryKey: ['quote-cadences'] }); qc.invalidateQueries({ queryKey: ['quote-cadence-stats'] }); qc.invalidateQueries({ queryKey: ['todays-cadence-tasks'] });
  ```
- **invalidateQuoteCadences(qc: ReturnType<typeof useQueryClient>)** — `src/hooks/cadences/useQuoteCadenceMutations.ts`
  ```
  qc.invalidateQueries({ queryKey: ['quote-cadences'] }); qc.invalidateQueries({ queryKey: ['quote-cadence-stats'] }); qc.invalidateQueries({ queryKey: ['cadence-tasks-by-enrollment'] }); qc.invalidateQueries({ queryKey: ['todays-cadence-tasks'] });
  ```
- **montarFeed(insights: InsightRow[], mencoes: MentionRow[])** — `src/hooks/conversational/useLiveIntelligenceFeed.ts`
  ```
  const feed: LiveInsight[] = []; for (const m of mencoes) { feed.push({ id: `competitor:${m.id}`, type: 'competitor', title: `Concorrente citado: ${m.competitor_name}`, description: m.context_snippet?.trim() || 'Mencao detectada na ligacao. Abra o battlecard do concorrente.', timestamp: m.created_at, priority: 'high', }); } for (const i of insights) { textos(i.objections).forEach((texto, idx) => { feed.push({ id: `objection:${i.id}:${idx}`, type: 'objection', title: 'Objecao registrada', descript …
  ```
- **somaValor(registros: readonly { amount?: number | string | null }[])** — `src/hooks/crm/client360Ganhas.ts`
  ```
  return registros.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  ```
- **applyToClientsCache(old: ClientsCacheData | undefined, patch: (rows: Client[])** — `src/hooks/crm/useClients.ts`
  ```
  Client[]
  ```
- **calculateChange(current: number, previous: number)** — `src/hooks/dashboard/useDashboardKPIs.ts`
  ```
  if (previous === 0) return current > 0 ? 100 : 0; return Number((((current - previous) / previous) * 100).toFixed(1));
  ```
- **computeSalespersonVelocity(sales: VelocitySaleRow[])** — `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts`
  ```
  const map = new Map<string, { durations: number[]; openDeals: number }>(); sales.forEach(s => { if (!s.salesperson_id) return; const entry = map.get(s.salesperson_id) ?? { durations: [], openDeals: 0 }; if (isWonSaleStatus(s.status)) entry.durations.push(wonDealDurationDays(s)); else if (isOpenSaleStatus(s.status)) entry.openDeals += 1; map.set(s.salesperson_id, entry); }); return Array.from(map.entries()) .filter(([, e]) => e.durations.length > 0) .map(([salespersonId, e]) => ({ salespersonId, …
  ```
- **computeScenarioBaseline(rows: ScenarioBaselineRow[], start: Date)** — `src/hooks/forecast/useScenarioBaseline.ts`
  ```
  let wonRevenue = 0; let wonCount = 0; let lostCount = 0; const sellers = new Set<string>(); for (const row of rows) { const refDate = new Date(row.closed_at ?? row.created_at); if (Number.isNaN(refDate.getTime()) || refDate < start) continue; if (isWonSaleStatus(row.status)) { wonRevenue += Number(row.amount) || 0; wonCount += 1; if (row.salesperson_id) sellers.add(row.salesperson_id); } else if (isLostSaleStatus(row.status)) { lostCount += 1; } } const closed = wonCount + lostCount; return { wo …
  ```
- **rank(map: Map<string, { revenue: number; deals: number }>)** — `src/hooks/gamification/useFuturisticRanking.ts`
  ```
  const entries = Array.from(map.entries()).sort((a, b) => b[1].revenue - a[1].revenue); const positions = new Map<string, number>(); entries.forEach(([id], i) => positions.set(id, i + 1)); return positions;
  ```
- **avancoValido(valor: number)** — `src/hooks/gamification/useIncrementGoalProgress.ts`
  ```
  return Number.isInteger(valor) && valor >= AVANCO_MINIMO && valor <= AVANCO_MAXIMO;
  ```
- **invalida(qc: ReturnType<typeof useQueryClient>)** — `src/hooks/orders/useDevolucao.ts`
  ```
  void qc.invalidateQueries({ queryKey: CHAVE }); void qc.invalidateQueries({ queryKey: ['order'] });
  ```
- **saldoPorItem(itens: readonly { id: string; quantity: number }[], envios: readonly Pick<EnvioParcial, 'status' | 'itens'>[])** — `src/hooks/orders/useEnvioParcial.ts`
  ```
  const saldo = Object.fromEntries(itens.map(i => [i.id, i.quantity])); for (const e of envios) { if (e.status !== 'autorizado') continue; for (const i of e.itens) { const atual = saldo[i.item_id]; if (atual !== undefined) saldo[i.item_id] = atual - i.quantidade; } } return saldo;
  ```
- **nomeValido(valor: string)** — `src/hooks/profile/useUpdateOwnProfile.ts`
  ```
  const limpo = valor.trim(); return limpo.length >= 2 && limpo.length <= 120;
  ```
- **calcularSequencia(datas: string[], hoje: string)** — `src/hooks/race/checkinStreak.ts`
  ```
  const dias = new Set(datas); const hojeFeito = dias.has(hoje); let cursor = hojeFeito ? hoje : somarDias(hoje, -1); let streak = 0; while (dias.has(cursor)) { streak += 1; cursor = somarDias(cursor, -1); } return { streak, hojeFeito, viva: streak > 0 };
  ```
- **aplicarPreferenciasLocais(storage: Armazenamento, prefs: RacePrefs)** — `src/hooks/race/racePreferences.ts`
  ```
  chave: string; valor: string
  ```
- **rivalidadePorVendedor(pares: ParDeRivalidade[])** — `src/hooks/race/rivalidades.ts`
  ```
  const porVendedor = new Map<string, RivalidadeDoVendedor>(); const considerar = (dono: string, rivalId: string, par: ParDeRivalidade) => { const swapCount = par.swap_count ?? 0; if (swapCount <= 0) return; const atual = porVendedor.get(dono); if (atual && !maisAcirrada(swapCount, par.last_swap_at, atual)) return; porVendedor.set(dono, { rivalId, swapCount, lastSwapAt: par.last_swap_at ?? null }); }; for (const par of pares) { const a = par.rival_a; const b = par.rival_b; if (!a || !b || a === b) …
  ```
- **maisAcirrada(swapCount: number, lastSwapAt: string | null, atual: RivalidadeDoVendedor)** — `src/hooks/race/rivalidades.ts`
  ```
  if (swapCount !== atual.swapCount) return swapCount > atual.swapCount; const nova = lastSwapAt ? Date.parse(lastSwapAt) : 0; const velha = atual.lastSwapAt ? Date.parse(atual.lastSwapAt) : 0; return nova > velha;
  ```
- **computeStreak(saleDates: string[])** — `src/hooks/race/useRaceStreak.ts`
  ```
  if (saleDates.length === 0) return 0; const days = new Set(saleDates.map(toDayKey)); let streak = 0; const cursor = new Date(); // Allow grace: if no sale today, start from yesterday let startKey = getLocalISODate(cursor); if (!days.has(startKey)) { cursor.setDate(cursor.getDate() - 1); startKey = getLocalISODate(cursor); if (!days.has(startKey)) return 0; } while (days.has(getLocalISODate(cursor))) { streak += 1; cursor.setDate(cursor.getDate() - 1); } return streak;
  ```
- **calcDelta(current: number, previous: number)** — `src/hooks/reports/salesReportHelpers.ts`
  ```
  if (previous === 0) return current > 0 ? 100 : 0; return Math.round(((current - previous) / previous) * 100);
  ```
- **calcAvgTicket(rows: AgregadoCliente[])** — `src/hooks/sales/useSalesInsights.ts`
  ```
  const compras = rows.reduce((acc, r) => acc + r.compras, 0); const total = rows.reduce((acc, r) => acc + r.valor, 0); return compras > 0 ? total / compras : 0;
  ```
- **taxaDeRecompra(rows: AgregadoCliente[])** — `src/hooks/sales/useSalesInsights.ts`
  ```
  
  ```
- **textoValido(valor: string)** — `src/hooks/sales/useUpdateOwnSale.ts`
  ```
  const limpo = valor.trim(); return limpo.length >= 2 && limpo.length <= 200;
  ```
- **valorEmReais(entrada: string)** — `src/hooks/sales/useUpdateOwnSale.ts`
  ```
  const limpo = entrada.replace(/[R$\s\u00a0]/gi, ''); if (!limpo) return null; if (!/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+([.,]\d+)?$/.test(limpo)) return null; const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo.replace(/\.(?=\d{3}(\D|$))/g, ''); const numero = Number(normalizado); if (!Number.isFinite(numero) || numero <= 0) return null; return Math.round(numero * 100) / 100;
  ```
- **totalDoPedido(items: NovoItemDePedido[])** — `src/hooks/suppliers/useSupplierOrders.ts`
  ```
  return emCentavos( items.reduce((soma, item) => soma + emCentavos(item.quantity * item.unit_price), 0) );
  ```
- **invalidarPaineis()** — `src/hooks/suppliers/useSupplierOrders.ts`
  ```
  queryClient.invalidateQueries({ queryKey: ['supplier-orders'] }); // bi_compras_por_fornecedor e prazo_pontualidade_painel agregam estas // mesmas linhas: sem invalidar, o painel segue mostrando o total antigo. queryClient.invalidateQueries({ queryKey: ['bi-top-clients'] }); queryClient.invalidateQueries({ queryKey: ['prazo-pontualidade'] });
  ```
- **validarPadrao(bruto: string)** — `src/hooks/webhooks/useWebhookAllowedDomains.ts`
  ```
  const padrao = normalizarPadrao(bruto); if (!padrao) return 'Informe o domínio.'; if (/[\s/:@]/.test(padrao)) { return 'Informe só o domínio, sem https://, porta ou caminho.'; } if (!HOST_EXATO.test(padrao) && !SUFIXO_UM_NIVEL.test(padrao)) { return 'Use um domínio como api.cliente.com ou *.cliente.com.'; } return null;
  ```
- **computeKpiDelta(current: WLKpis, previous: WLKpis)** — `src/hooks/win-loss/usePreviousPeriodKpis.ts`
  ```
  const pct = (cur: number, prev: number): number => { if (!prev) return cur ? 100 : 0; return ((cur - prev) / Math.abs(prev)) * 100; }; return { winRate: pct(current.winRate, previous.winRate), total: pct(current.total, previous.total), avgCycleWon: -pct(current.avgCycleWon, previous.avgCycleWon), // menor é melhor avgAmountWon: pct(current.avgAmountWon, previous.avgAmountWon), };
  ```
- **computeStats(rows: WLAnalysisRow[], label: string)** — `src/hooks/win-loss/useSeasonComparison.ts`
  ```
  const total = rows.length; const wins = rows.filter(r => r.outcome === 'won').length; const totalAmount = rows.reduce((acc, r) => acc + (Number(r.amount) || 0), 0); const cycles = rows.map(r => Number(r.cycle_days) || 0).filter(v => v > 0); const avgCycle = cycles.length ? cycles.reduce((a, b) => a + b, 0) / cycles.length : 0; return { label, total, wins, winRate: total ? (wins / total) * 100 : 0, totalAmount, avgCycle, };
  ```
- **validateReplayIds(ids: readonly string[])** — `src/hooks/win-loss/validateReplayIds.ts`
  ```
  const deduped = Array.from(new Set(ids ?? [])); if (deduped.length === 0) { return { ok: false, message: 'Selecione ao menos 1 entrega para reenviar.' }; } if (deduped.length > MAX_REPLAY_IDS) { return { ok: false, message: `Máximo de ${MAX_REPLAY_IDS} por reenvio (selecionado: ${deduped.length}).`, }; } const invalid = deduped.filter(id => typeof id !== 'string' || !UUID_RE.test(id)); if (invalid.length > 0) { const sample = invalid .slice(0, 3) .map(id => (id.length > 8 ? `${id.slice(0, 8)}…` …
  ```
- **totalizarComissoes(lista: readonly ComissaoParaTotal[])** — `src/lib/comissoesTotais.ts`
  ```
  const t: TotaisComissao = { pending: 0, approved: 0, paid: 0, all: 0 }; for (const c of lista) { const valor = Number(c.commission_amount); if (!Number.isFinite(valor)) continue; if (c.status === 'cancelled') continue; t.all += valor; if (c.status === 'pending') t.pending += valor; else if (c.status === 'approved') t.approved += valor; else if (c.status === 'paid') t.paid += valor; } return t;
  ```
- **validateImportRecord(record: Record<string, string | null | undefined>)** — `src/lib/csvImportParser.ts`
  ```
  const errors: string[] = []; const email = (record.email ?? '').trim(); if (email && !isValidImportEmail(email)) errors.push(`email invalido: ${email}`); const phone = (record.phone ?? '').trim(); if (phone && !isValidImportPhone(phone)) errors.push(`telefone invalido: ${phone}`); return errors;
  ```
- **generateCurrentMonthReport()** — `src/lib/generateMonthlyReport.ts`
  ```
  const now = new Date(); const currentStart = startOfMonth(now); const currentEnd = endOfMonth(now); const prevStart = startOfMonth(subMonths(now, 1)); const prevEnd = endOfMonth(subMonths(now, 1)); const cs = format(currentStart, 'yyyy-MM-dd'); const ce = format(currentEnd, 'yyyy-MM-dd'); const ps = format(prevStart, 'yyyy-MM-dd'); const pe = format(prevEnd, 'yyyy-MM-dd'); const [curSales, prevSales, curMetrics, prevMetrics, topDeals, spData, goals] = await Promise.all([ supabase .from('sales') …
  ```
- **calcChange(c: number, p: number)** — `src/lib/generateMonthlyReport.ts`
  ```
  
  ```
- **computeMarkupPct(amount: number | null | undefined, totalCost: number | null | undefined)** — `src/lib/markupHelpers.ts`
  ```
  if (amount === null || amount === undefined) return null; if (totalCost === null || totalCost === undefined) return null; if (totalCost <= 0) return null; const raw = ((amount - totalCost) / totalCost) * 100; return Math.round(raw * 100) / 100;
  ```
- **computeMarginAmount(amount: number | null | undefined, totalCost: number | null | undefined)** — `src/lib/markupHelpers.ts`
  ```
  if (amount === null || amount === undefined) return null; if (totalCost === null || totalCost === undefined) return null; return Math.round((amount - totalCost) * 100) / 100;
  ```
- **applyMergeTags(template: string, ctx: MergeTagContext)** — `src/lib/mergeTags.ts`
  ```
  if (!template) return ''; return template.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, key) => resolveTag(key, ctx) );
  ```
- **generateQuotePDF(quote: Quote, items: QuoteItem[])** — `src/lib/quotePdfExporter.ts`
  ```
  const { default: jsPDF } = await import('jspdf'); const { default: autoTable } = await import('jspdf-autotable'); const doc = new jsPDF(); const pageWidth = doc.internal.pageSize.getWidth(); // Header doc.setFontSize(18); doc.setFont('helvetica', 'bold'); doc.text(quote.quote_number ? `Orçamento ${quote.quote_number}` : quote.title, 14, 22); doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(100); doc.text( `Criado em ${format(new Date(quote.created_at), "dd 'de' MMMM 'de' …
  ```
- **generateSalesReport(data: ReportData)** — `src/lib/salesReportPdf.ts`
  ```
  try { const { default: jsPDF } = await import('jspdf'); const { default: autoTable } = await import('jspdf-autotable'); const doc = new jsPDF(); // Page 1 addHeader(doc, 'Relatório de Performance', data.period); let y = addKPISection(doc, data, 38); y = addTopDeals(doc, autoTable, data.topDeals, y + 4); // Check if team ranking fits, otherwise new page if (y > 220) { addFooter(doc, 1); doc.addPage(); addHeader(doc, 'Relatório de Performance', data.period); y = 38; } addTeamRanking(doc, autoTable …
  ```
- **mascararValor(valor: unknown, profundidade = 0)** — `src/lib/sentryPrivacidade.ts`
  ```
  if (typeof valor === 'string') return mascararTexto(valor); if (valor === null || typeof valor !== 'object') return valor; if (profundidade >= PROFUNDIDADE_MAXIMA) return '[cortado]'; if (Array.isArray(valor)) return valor.map(item => mascararValor(item, profundidade + 1)); const saida: Record<string, unknown> = {}; for (const [chave, item] of Object.entries(valor as Record<string, unknown>)) { saida[chave] = CHAVE_DE_SEGREDO.test(chave) ? '[oculto]' : mascararValor(item, profundidade + 1); } re …
  ```
- **calculateLevelFromXP(totalXP: number)** — `src/lib/xpLevels.ts`
  ```
  level: number; xpInLevel: number; xpToNext: number; progress: number;
  ```
- **applyLevelThresholds(value: unknown)** — `src/lib/xpLevels.ts`
  ```
  if (!Array.isArray(value)) return; const thresholds = value.filter( (v): v is number => typeof v === 'number' && Number.isFinite(v) ); if (thresholds.length > 0) { LEVEL_THRESHOLDS.splice(0, LEVEL_THRESHOLDS.length, ...thresholds); }
  ```
- **applyLevelInfo(value: unknown)** — `src/lib/xpLevels.ts`
  ```
  if (!isPlainObject(value)) return; const entries = value as Record< string, { title?: string; color?: string; emoji?: string } >; for (const [lvl, info] of Object.entries(entries)) { const n = Number(lvl); if (!Number.isInteger(n) || n < 1 || !info || typeof info !== 'object') continue; LEVEL_INFO[n] = { title: info.title ?? LEVEL_INFO[n]?.title ?? '', color: info.color ?? LEVEL_INFO[n]?.color ?? '', emoji: info.emoji ?? LEVEL_INFO[n]?.emoji ?? '', }; }
  ```
- **applyXpRewards(value: unknown)** — `src/lib/xpLevels.ts`
  ```
  if (!isPlainObject(value)) return; Object.assign(XP_REWARDS, value);
  ```
- **applyXpConfig(rows: AppConfigRow[])** — `src/lib/xpLevels.ts`
  ```
  for (const row of rows) { XP_CONFIG_APPLIERS[row.key as (typeof XP_CONFIG_KEYS)[number]]?.(row.value); }
  ```
- **generateDossierPDF(clientData: unknown, comparisonData: unknown, trendsData: unknown, seasonalityData: unknown, expertData: unknown, client)** — `src/lib/bi/dossierPdfGenerator.ts`
  ```
  // Casts locais tipados para os dados dinâmicos vindos do BI. const client = clientData as DossierClientData; const comparison = comparisonData as DossierComparisonItem[]; const seasonality = seasonalityData as DossierSeasonalityData; const expert = expertData as DossierExpertItem[]; void trendsData; const doc = new jsPDF(); const timestamp = format(new Date(), 'yyyy-MM-dd'); const clientSlug = (clientName || 'cliente').toLowerCase().replace(/\s+/g, '-'); const primaryColor = [76, 29, 149]; // D …
  ```
- **pesoValido(v: VarianteExperimento)** — `src/lib/experiments/atribuicao.ts`
  ```
  
  ```
- **arredondar1(v: number)** — `src/lib/experiments/atribuicao.ts`
  ```
  Math.round(v * 10) / 10;
  ```
- **validarNovoTeste(t: { title: string; hypothesis: string; })** — `src/lib/experiments/registroDeDecisao.ts`
  ```
  if (t.title.trim().length < 3) return 'Informe um título com pelo menos 3 caracteres.'; if (t.hypothesis.trim().length < 10) return 'Descreva a hipótese (mín. 10 caracteres).'; return null;
  ```
- **validarDecisao(d: { decision: string; learnings: string; })** — `src/lib/experiments/registroDeDecisao.ts`
  ```
  if (!(DECISOES as readonly string[]).includes(d.decision)) return 'Escolha a decisão.'; if (d.learnings.trim().length < MIN_APRENDIZADO) return `Registre o aprendizado (mín. ${MIN_APRENDIZADO} caracteres).`; return null;
  ```
- **arredondar(n: number, casas = 2)** — `src/lib/ops/saudeOperacional.ts`
  ```
  const f = 10 ** casas; return Math.round(n * f) / f;
  ```
- **calcularSerieTransacoes(snapshots: SnapshotTransacoes[])** — `src/lib/ops/saudeOperacional.ts`
  ```
  const ordenados = [...snapshots].sort((a, b) => a.captured_at < b.captured_at ? -1 : a.captured_at > b.captured_at ? 1 : 0 ); const pontos: PontoTransacoes[] = []; for (let i = 1; i < ordenados.length; i++) { const ant = ordenados[i - 1]; const atual = ordenados[i]; if (!ant || !atual) continue; const intervaloSeg = (new Date(atual.captured_at).getTime() - new Date(ant.captured_at).getTime()) / 1000; const reiniciado = atual.xact_commit < ant.xact_commit || atual.xact_rollback < ant.xact_rollbac …
  ```
- **classificarTaxa(total: number, falhas: number, lim: { falhaPctAtencao: number; falhaPctCritico: number; amostraMinima: number })** — `src/lib/ops/saudeOperacional.ts`
  ```
  const falhaPct = total > 0 ? arredondar((falhas * 100) / total, 1) : 0; let severidade: Severidade = 'ok'; if (total >= lim.amostraMinima) { if (falhaPct >= lim.falhaPctCritico) severidade = 'critico'; else if (falhaPct >= lim.falhaPctAtencao) severidade = 'atencao'; } return { total, falhas, falhaPct, severidade };
  ```
- **validarNomeFuncaoEdge(entrada: string)** — `src/lib/ops/saudeOperacional.ts`
  ```
  valido: true; nome: string
  ```
- **validarDias(valor: number, min: number, max: number)** — `src/lib/ops/saudeOperacional.ts`
  ```
  valido: true
  ```
- **arredondar(n: number)** — `src/lib/pipeline/calibracaoDeProbabilidade.ts`
  ```
  Math.round(n * 100) / 100;
  ```
- **calcularCalibracao(fechadas: VendaFechada[], abertas: VendaAberta[], probabilidadesPorEtapa: Record<string, number>)** — `src/lib/pipeline/calibracaoDeProbabilidade.ts`
  ```
  const segmentos = [ SEGMENTO_GERAL, ...new Set(fechadas.map(v => v.segmento).filter((s): s is string => !!s)), ]; const faixas: FaixaCalibrada[] = []; const taxa = new Map<string, { taxa: number; amostra: number }>(); for (const segmento of segmentos) { const contagens = contar(fechadas, segmento === SEGMENTO_GERAL ? null : segmento); for (const [etapa, c] of contagens) { const amostra = c.ganhas + c.perdidas; const declaradaFracao = probabilidadesPorEtapa[etapa]; // Etapa sem probabilidade cada …
  ```
- **validarMembro(entrada: EntradaDeMembro)** — `src/lib/pipeline/comiteDeCompra.ts`
  ```
  const erros: string[] = []; if (entrada.contact_name.trim().length < 2) { erros.push('Informe o nome do contato (mínimo 2 caracteres).'); } if (!PAPEIS_DO_COMITE.includes(entrada.role as PapelDoComite)) { erros.push('Escolha o papel do contato no comitê.'); } if (!SENTIMENTOS.includes(entrada.sentiment as SentimentoDoMembro)) { erros.push('Escolha o sentimento do contato.'); } if ( !Number.isInteger(entrada.influence_level) || entrada.influence_level < INFLUENCIA_MIN || entrada.influence_level > …
  ```
- **validarInspecao(entrada: EntradaDeInspecao)** — `src/lib/pipeline/inspecaoDePipeline.ts`
  ```
  if (entrada.notes.trim() === '' && passosDeTexto(entrada.next_steps).length === 0) { return ['Escreva uma observação ou ao menos um próximo passo acordado.']; } return [];
  ```
- **transicaoValida(origem: string | null, destino: string, transicoes: TransicaoDeStatus[])** — `src/lib/pipeline/moverEmMassa.ts`
  ```
  if (origem === null || origem === destino) return true; const doOrigem = transicoes.filter(t => t.status_origem === origem); if (doOrigem.length === 0) return true; return doOrigem.some(t => t.status_destino === destino);
  ```
- **validarQualificacao(entrada: EntradaDeQualificacao)** — `src/lib/pipeline/qualificacaoMql.ts`
  ```
  const erros: string[] = []; const bant = pontuarBant(entrada); if (entrada.qualification_status === 'qualified' && bant.pontos < 3) { erros.push('Para marcar como qualificado, responda ao menos 3 das 4 dimensões BANT.'); } if ( entrada.qualification_status === 'unqualified' && !preenchido(entrada.unqualified_reason) ) { erros.push('Informe o motivo da desqualificação.'); } if (entrada.qualification_status === 'nurture' && !preenchido(entrada.nurture_reason)) { erros.push('Informe o motivo de man …
  ```
- **sinaisParaPersistir(saleId: string, resultado: ResultadoDoRisco, abertos: Pick<SinalDeRisco, 'signal_type' | 'resolved_at'>[])** — `src/lib/pipeline/riscoDoDeal.ts`
  ```
  const tiposAbertos = new Set( abertos.filter(s => s.resolved_at === null).map(s => s.signal_type) ); const novos: NovoSinal[] = []; for (const sinal of resultado.signals) { if (sinal.type !== 'risk') continue; const tipo = tipoDoSinalCalculado(sinal.message); if (!tipo || tiposAbertos.has(tipo)) continue; tiposAbertos.add(tipo); novos.push({ sale_id: saleId, signal_type: tipo, severity: severidadePorImpacto(sinal.impact), description: sinal.message, metadata: { origem: 'calculate_deal_risk_score …
  ```
- **arredondar(v: number)** — `src/lib/pricing/regrasDePreco.ts`
  ```
  Math.round((v + Number.EPSILON) * 100) / 100;
  ```
- **calcularMargemPct(preco: number, custo: number)** — `src/lib/pricing/regrasDePreco.ts`
  ```
  if (!(preco > 0)) return null; return arredondar(((preco - custo) / preco) * 100);
  ```
- **precoPisoPorMargem(custo: number, margemMinimaPct: number)** — `src/lib/pricing/regrasDePreco.ts`
  ```
  if (margemMinimaPct >= 100) return null; return arredondar(custo / (1 - margemMinimaPct / 100));
  ```
- **maisExigente(grupo: RegraProtecaoMargem[])** — `src/lib/pricing/regrasDePreco.ts`
  ```
  
  ```
- **descontoMaximoDaLinha(linha: LinhaOrcamento, subtotal: number, protecao: RegraProtecaoMargem)** — `src/lib/pricing/regrasDePreco.ts`
  ```
  const custo = linha.custoUnitario; if (custo == null || !Number.isFinite(custo)) return null; const piso = precoPisoPorMargem(custo, protecao.margemMinimaPct); if (piso === null) return 0; return Math.max(0, arredondar(subtotal - piso * linha.quantidade));
  ```
- **avaliarDescontoDoOrcamento(entrada: { linhas: readonly LinhaOrcamento[]; regrasEscalonamento: readonly RegraEscalonamento[]; regrasProtecao: readon)** — `src/lib/pricing/regrasDePreco.ts`
  ```
  const { linhas, regrasEscalonamento, regrasProtecao } = entrada; const solicitado = Math.max(0, finito(entrada.descontoManual)); const base = linhas.map(l => { const quantidade = Math.max(0, finito(l.quantidade)); const preco = Math.max(0, finito(l.precoUnitario)); const subtotal = arredondar(quantidade * preco); const regra = escolherEscalonamento(regrasEscalonamento, l.produtoId, quantidade); const descontoEscalonadoPct = regra?.descontoPct ?? 0; const protecao = escolherProtecao(regrasProteca …
  ```
- **validarArquivoDeProva(arquivo: { name: string; size: number; })** — `src/lib/quotes/emailDeAprovacao.ts`
  ```
  const ext = extensaoDoArquivo(arquivo.name); if (!ext || !(EXTENSOES_ACEITAS as readonly string[]).includes(ext)) { return 'Anexe o e-mail do cliente em .eml, .msg ou PDF.'; } if (arquivo.size <= 0) return 'O arquivo está vazio.'; if (arquivo.size > TAMANHO_MAXIMO_PROVA) return 'O arquivo passa de 25 MB.'; return null;
  ```
- **emailValido(email: string)** — `src/lib/quotes/emailDeAprovacao.ts`
  ```
  return EMAIL_REGEX.test(email.trim());
  ```
- **validarAnalise(entrada: EntradaDeAnalise)** — `src/lib/reports/coortesDeRetencao.ts`
  ```
  const erros: string[] = []; if (entrada.name.trim().length < 3) erros.push('Dê um nome à análise (mínimo 3 caracteres).'); if (!TIPOS_DE_PERIODO.includes(entrada.period_type)) erros.push('Escolha o tipo de período.'); if ( !Number.isInteger(entrada.periods) || entrada.periods < PERIODOS_MIN || entrada.periods > PERIODOS_MAX ) { erros.push(`Janela de ${PERIODOS_MIN} a ${PERIODOS_MAX} períodos.`); } return erros;
  ```
- **totalizarSerie(pontos: PontoMensal[])** — `src/lib/reports/serieMensalDeVendas.ts`
  ```
  const receita = pontos.reduce((s, p) => s + p.receita, 0); const ganhos = pontos.reduce((s, p) => s + p.ganhos, 0); const perdidos = pontos.reduce((s, p) => s + p.perdidos, 0); const decididos = ganhos + perdidos; return { receita, ganhos, perdidos, taxaDeGanho: decididos === 0 ? null : Math.round((ganhos / decididos) * 1000) / 10, };
  ```
- **computeRevenueForecast(history: HistoricalPoint[], opts: EnsembleOptions = {})** — `src/lib/revenueForecast/forecastEngine.ts`
  ```
  const horizon = Math.max(1, Math.min(24, opts.horizon ?? 3)); const sims = Math.max(50, Math.min(5000, opts.simulations ?? 1000)); const rng = opts.rng ?? Math.random; const values = history.map(h => h.revenue); const hw = holtWintersForecast(values, horizon); const lin = linearForecast(values, horizon); const mc = monteCarloForecast(values, horizon, sims, rng); const mapeHw = mape(values, hw.fit); const mapeLin = mape(values, lin.fit); const mapeMc = mape(values, mc.fit); // Peso ∝ 1 / (MAPE + …
  ```
- **applyWhatIf(base: ForecastResult, inputs: WhatIfInputs)** — `src/lib/revenueForecast/forecastEngine.ts`
  ```
  const wr = 1 + (inputs.winRateDelta ?? 0); const at = 1 + (inputs.avgTicketDelta ?? 0); const vel = 1 + (inputs.velocityDelta ?? 0); const multiplier = Math.max(0, wr * at * vel); const forecast = base.forecast.map(f => ({ ...f, p10: f.p10 * multiplier, p50: f.p50 * multiplier, p90: f.p90 * multiplier, })); const horizonTotalP50 = forecast.reduce((s, f) => s + f.p50, 0); const horizonTotalP10 = forecast.reduce((s, f) => s + f.p10, 0); const horizonTotalP90 = forecast.reduce((s, f) => s + f.p90, …
  ```
- **validarPolitica(politica: PoliticaBloqueio)** — `src/lib/security/lockoutPolicy.ts`
  ```
  if (!Number.isInteger(politica.limiar) || politica.limiar < 1) { return 'O limiar de tentativas deve ser um número inteiro maior ou igual a 1.'; } if (!Number.isInteger(politica.janelaMinutos) || politica.janelaMinutos < 1) { return 'A janela deve ser um número inteiro de minutos maior ou igual a 1.'; } if (politica.janelaMinutos > 24 * 60) { return 'A janela não pode passar de 24 horas (1440 minutos).'; } return null;
  ```
- **validarEventoManual(entrada: EventoManual)** — `src/lib/security/securityEvent.ts`
  ```
  const tipo = entrada.tipo.trim(); const descricao = entrada.descricao.trim(); const erros: Partial<Record<keyof EventoManual, string>> = {}; if (tipo.length < 1) erros.tipo = 'Informe o tipo do evento.'; else if (tipo.length > LIMITE_TIPO_EVENTO) erros.tipo = `O tipo aceita até ${LIMITE_TIPO_EVENTO} caracteres.`; if (!(SEVERIDADES_EVENTO as readonly string[]).includes(entrada.severidade)) erros.severidade = 'Escolha a severidade.'; if (descricao.length < 1) erros.descricao = 'Descreva o evento.' …
  ```
- **calculateCheckDigit(digits: string, weights: number[])** — `src/lib/validators/brDocuments.ts`
  ```
  const sum = digits .split('') .reduce((acc, digit, index) => acc + Number(digit) * weights[index], 0); const remainder = sum % 11; return remainder < 2 ? 0 : 11 - remainder;
  ```
- **calculateCnpjCheckDigit(values: number[], weights: number[])** — `src/lib/validators/brDocuments.ts`
  ```
  const sum = values.reduce((acc, v, i) => acc + v * Number(weights[i]), 0); const remainder = sum % 11; return remainder < 2 ? 0 : 11 - remainder;
  ```
- **valorDoParametroDoGatilho(tipo: TriggerType, config: Record<string, unknown> | null | undefined)** — `src/pages/AutomationBuilder.tsx`
  ```
  const meta = PARAMETRO_DO_GATILHO[tipo]; if (!meta) return ''; const bruto = config?.[meta.chave]; if (bruto === undefined || bruto === null || bruto === '') return meta.padrao; return String(bruto);
  ```
- **TotalValueDisplay({ value }: { value: number })** — `src/pages/Clientes.tsx`
  ```
  const animated = useCountUp(value, { duration: 1200 }); return ( <span className="font-display font-black text-xl text-primary tracking-tighter"> {formatBRLCompact(animated)} </span> );
  ```
- **Comissoes()** — `src/pages/Comissoes.tsx`
  ```
  const { data: commissions = [], isLoading, isError, error, refetch, } = useMyCommissions(); const totals = useMemo(() => totalizarComissoes(commissions), [commissions]); const renderList = (filter?: CommissionStatus) => { const list = filter ? commissions.filter(c => c.status === filter) : commissions; if (isLoading) { return ( <div className="space-y-3"> {Array.from({ length: 4 }).map((_, i) => ( <Skeleton key={i} className="h-20 rounded-lg" /> ))} </div> ); } if (isError) { return <QueryErrorS …
  ```
- **calculateStreak(dates: string[], grouped: Record<string, DailyChallengeWithProgress[]>)** — `src/pages/HistoricoDesafiosDiarios.tsx`
  ```
  let streak = 0; for (const date of dates) { const d = grouped[date]; if (d.every(c => c.progress?.completed_at) && d.length > 0) streak++; else break; } return streak;
  ```
- **ScoreSelector({ value, onChange, }: { value: number | null; onChange: (v: number)** — `src/pages/NPSDashboard.tsx`
  ```
  void;
  ```
- **formIsBaseline(f: Record<string, unknown>)** — `src/pages/Orcamentos.tsx`
  ```
  
  ```
- **canManage(queue: DialerQueue)** — `src/pages/PowerDialer.tsx`
  ```
  isAdmin || queue.owner_id === user?.id;
  ```
- **PriceEvolution()** — `src/pages/PriceEvolution.tsx`
  ```
  const [selectedProduct, setSelectedProduct] = useState<string>(''); const { data: products, isLoading: _productsLoading } = useProducts(); const { data: history, isLoading: historyLoading } = usePriceHistory( selectedProduct || undefined ); const { alerts, unreadCount, markAsRead, markAllAsRead } = usePriceAlerts(); const chartData = React.useMemo(() => { if (!history?.length) return []; const grouped = new Map< string, { date: string; [supplier: string]: number | string } >(); history.forEach(h …
  ```
- **RankingCompetitivo()** — `src/pages/RankingCompetitivo.tsx`
  ```
  const { data: ranking, isLoading } = useCompetitiveRanking(); const { data: xpData } = useAllSalespeopleXP(); const { data: monthlyHistory } = useQuery({ queryKey: ['ranking-monthly-history'], queryFn: async () => { const monthRanges: { date: Date; start: Date; end: Date }[] = []; for (let i = 5; i >= 0; i--) { const date = subMonths(new Date(), i); monthRanges.push({ date, start: startOfMonth(date), end: endOfMonth(date), }); } const firstMonth = monthRanges[0]; const lastMonth = monthRanges[mo …
  ```
- **generateSecret()** — `src/pages/WebhooksPage.tsx`
  ```
  const arr = new Uint8Array(24); crypto.getRandomValues(arr); const secret = Array.from(arr) .map(b => b.toString(16).padStart(2, '0')) .join(''); setForm(p => ({ ...p, secret }));
  ```
- **RankingApiPlaygroundContent()** — `src/pages/admin/AdminRankingApiPlaygroundPage.tsx`
  ```
  const [token, setToken] = useState(''); const [routeIndex, setRouteIndex] = useState(0); const [values, setValues] = useState<Record<string, string>>(() => valuesForRoute(FIRST_ROUTE, {}) ); const [result, setResult] = useState<RankingApiCallResult | null>(null); const [error, setError] = useState<string | null>(null); const [sending, setSending] = useState(false); const route = RANKING_API_ROUTES[routeIndex] ?? FIRST_ROUTE; const path = resolveRoutePath(route, values); const url = buildRequestU …
  ```
- **apply(e: React.FormEvent)** — `src/pages/admin/WebhookTimelinePage.tsx`
  ```
  e.preventDefault(); const next = new URLSearchParams(); if (requestIdInput.trim()) next.set('requestId', requestIdInput.trim()); if (subIdInput.trim()) next.set('subscriptionId', subIdInput.trim()); setSearchParams(next, { replace: true });
  ```
- **canAccessPath(path: string, access: RouteAccess)** — `src/routes/routeAccess.ts`
  ```
  const required = requiredRoleFor(path); if (required === 'admin') return access.isAdmin; if (required === 'manager') return access.isAdmin || access.isManager; return true;
  ```
- **computePipelineHealth(pipelineDeals: SaleRecord[], now: Date)** — `src/utils/bi-helpers.ts`
  ```
  const totalPipelineValue = pipelineDeals.reduce((sum, d) => sum + Number(d.amount), 0); const atRiskDeals = pipelineDeals.filter( d => differenceInDays(now, parseISO(d.created_at)) > 14 ).length; const avgDaysInPipeline = pipelineDeals.length > 0 ? pipelineDeals.reduce( (sum, d) => sum + differenceInDays(now, parseISO(d.created_at)), 0 ) / pipelineDeals.length : 0; const dealsByStage = contagemPorEtapa(pipelineDeals); return { totalPipelineValue, atRiskDeals, avgDaysInPipeline, dealsByStage };
  ```
- **computeForecast(pipelineDeals: SaleRecord[], totalTeamRevenue: number, totalTeamGoal: number, daysRemaining: number, daysPassed: number,)** — `src/utils/bi-helpers.ts`
  ```
  const weightedForecast = pipelineDeals.reduce( (sum, d) => sum + Number(d.amount) * (stageProbabilities[d.status] ?? 0.1), 0 ); const dailyAvg = daysPassed > 0 ? totalTeamRevenue / daysPassed : 0; const projectedRevenue = totalTeamRevenue + dailyAvg * daysRemaining; const goalRatio = totalTeamGoal > 0 ? totalTeamRevenue / totalTeamGoal : 0; const confidenceLevel = Math.min(100, goalRatio * 100 + 20); return { weightedForecast, projectedRevenue, confidenceLevel };
  ```
- **computeRanking(rankingData: Array<{ salesperson_id?: string | null; amount: number }>, salespersonId: string, totalSalespeople: number)** — `src/utils/bi-helpers.ts`
  ```
  const salesBySp: Record<string, number> = {}; rankingData.forEach(sale => { if (sale.salesperson_id) { salesBySp[sale.salesperson_id] = (salesBySp[sale.salesperson_id] || 0) + Number(sale.amount); } }); const rankings = Object.entries(salesBySp) .sort((a, b) => b[1] - a[1]) .map(([id], index) => ({ id, rank: index + 1 })); return rankings.find(r => r.id === salespersonId)?.rank || totalSalespeople;
  ```
- **computeDailyRequired(goal: number, revenue: number, daysRemaining: number)** — `src/utils/bi-helpers.ts`
  ```
  if (goal <= 0 || daysRemaining <= 0) return 0; return Math.max(0, (goal - revenue) / daysRemaining);
  ```
- **computeActivityGoals(goals: { calls_goal: number; emails_goal: number; meetings_goal: number; linkedin_goal: number; whatsapp_goal: number; })** — `src/utils/bi-helpers.ts`
  ```
  if (!goals) return { totalGoalToday: 0 }; const totalGoalToday = goals.calls_goal + goals.emails_goal + goals.meetings_goal + goals.linkedin_goal + goals.whatsapp_goal; return { totalGoalToday };
  ```
- **computeActivitiesByType(activities: ActivityRecord[])** — `src/utils/bi-helpers.ts`
  ```
  const counts: Record<string, number> = {}; activities.forEach(a => { counts[a.activity_type] = (counts[a.activity_type] || 0) + 1; }); return Object.entries(counts).map(([type, count]) => ({ type, count }));
  ```
- **computeStreak(achievementDates: string[], now: Date)** — `src/utils/bi-helpers.ts`
  ```
  currentStreak: number; bestStreak: number
  ```
- **computePipelineByStage(pipelineDeals: SaleRecord[], now: Date)** — `src/utils/bi-helpers.ts`
  ```
  const pipelineValue = pipelineDeals.reduce((sum, s) => sum + Number(s.amount), 0); const dealsByStage = contagemPorEtapa(pipelineDeals); const avgDaysInPipeline = pipelineDeals.length > 0 ? pipelineDeals.reduce( (sum, d) => sum + differenceInDays(now, parseISO(d.created_at)), 0 ) / pipelineDeals.length : 0; return { pipelineValue, dealsByStage, avgDaysInPipeline };
  ```
- **formatCurrencyForExport(value: number)** — `src/utils/csvExport.ts`
  ```
  return formatBRL(value, { decimals: 2 });
  ```
- **valorEm(payload: Record<string, unknown>, caminho: string)** — `supabase/functions/_shared/contratos-de-entrada_422_contract_test.ts`
  ```
  const partes = caminho.split("."); return (navegar(payload, partes.slice(0, -1)) as Record<string, unknown>)[ partes[partes.length - 1] ];
  ```
- **valorVazio(atual: unknown)** — `supabase/functions/_shared/contratos-de-entrada_422_contract_test.ts`
  ```
  if (typeof atual === "string") return ""; if (Array.isArray(atual)) return []; if (atual !== null && typeof atual === "object") return {}; return null;
  ```
- **generateMalformedData(schema: z.ZodObject<z.ZodRawShape>)** — `supabase/functions/_shared/fuzz_test.ts`
  ```
  const base: Record<string, unknown> = {}; // Start empty const malformed: unknown[] = [ null, undefined, {}, 'not-an-object', 12345, true, { extra_unknown_field: 'should be stripped or ignored depending on zod config' }, ]; // For each key in schema, try missing it, wrong type, or empty const shape = schema.shape; for (const key in shape) { // Missing field const missing = { ...base }; delete missing[key]; malformed.push(missing); // Wrong types malformed.push({ ...base, [key]: 123 }); malformed …
  ```
- **validationErrorEnvelope(fields: ValidationFieldError[], opts: ValidationEnvelopeOptions,)** — `supabase/functions/_shared/http-envelope.ts`
  ```
  const message = opts.message ?? (opts.contractVersion ? `Payload não atende ao contrato v${opts.contractVersion}` : "Payload não atende ao contrato"); const body = JSON.stringify({ ok: false, error: { code: "VALIDATION_ERROR", message, fields, }, ...(opts.contractVersion !== undefined ? { contract_version: opts.contractVersion } : {}), // Espelho da forma anterior (`createValidationErrorResponse`): quem já lia // `details` continua lendo. Novos consumidores devem usar `error.fields`. details: fi …
  ```
- **validateNotificationBatch(rows: unknown[])** — `supabase/functions/_shared/notification-categories.ts`
  ```
  const validated: NotificationRow[] = []; const errors: string[] = []; for (let i = 0; i < rows.length; i++) { const parsed = notificationRowSchema.safeParse(rows[i]); if (!parsed.success) errors.push(describe(i, parsed.error)); else validated.push(parsed.data); } if (errors.length > 0) { throw new Error(`Invalid notification rows:\n${errors.join("\n")}`); } return validated;
  ```
- **defaultIsRetryable(err: unknown)** — `supabase/functions/_shared/retry.ts`
  ```
  if (err instanceof Response) { return err.status === 429 || err.status >= 500; } if (err && typeof err === "object" && "status" in err) { const s = Number((err as { status: unknown }).status); if (Number.isFinite(s)) return s === 429 || s >= 500; } // AbortError (timeout), TypeError (fetch failed), network — retry const name = (err as { name?: string })?.name ?? ""; if (name === "AbortError" || name === "TypeError") return true; return true; // conservador: retry por padrão em erros desconhecido …
  ```
- **computeDelay(attempt: number, base: number, max: number)** — `supabase/functions/_shared/retry.ts`
  ```
  const expo = Math.min(max, base * Math.pow(2, attempt)); // Full jitter (AWS Architecture Blog): uniform(0, expo) return Math.floor(Math.random() * expo);
  ```
- **computeDelayMs(config: ThrottleConfig, sentInWindow: number, windowStart: number, now: number,)** — `supabase/functions/_shared/send-pacer.ts`
  ```
  if (sentInWindow < config.maxPerMinute) { // Dentro da cota: só pausa a cada lote, e nunca mais que o resto da janela. if (sentInWindow === 0 || sentInWindow % config.batchSize !== 0) return 0; } const elapsed = now - windowStart; if (elapsed >= 60_000) return 0; const remaining = 60_000 - elapsed; if (sentInWindow >= config.maxPerMinute) return remaining; // Pausa proporcional entre lotes para distribuir os envios na janela. const perBatchMs = Math.ceil((60_000 * config.batchSize) / config.maxP …
  ```
- **validateString(value: unknown, field: string, opts?: { required?: boolean; maxLength?: number; minLength?: number })** — `supabase/functions/_shared/validation.ts`
  ```
  const { required = false, maxLength = 10000, minLength = 0 } = opts ?? {}; if (value === undefined || value === null || value === "") { return required ? { field, message: `${field} é obrigatório` } : null; } if (typeof value !== "string") { return { field, message: `${field} deve ser uma string` }; } if (value.length < minLength) { return { field, message: `${field} deve ter pelo menos ${minLength} caracteres` }; } if (value.length > maxLength) { return { field, message: `${field} excede o limi …
  ```
- **validateUUID(value: unknown, field: string, required = false)** — `supabase/functions/_shared/validation.ts`
  ```
  if (!value) return required ? { field, message: `${field} é obrigatório` } : null; if (typeof value !== "string") return { field, message: `${field} deve ser uma string` }; const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i; return uuidRegex.test(value) ? null : { field, message: `${field} não é um UUID válido` };
  ```
- **validateArray(value: unknown, field: string, opts?: { required?: boolean; maxLength?: number })** — `supabase/functions/_shared/validation.ts`
  ```
  const { required = false, maxLength = 100 } = opts ?? {}; if (!value) return required ? { field, message: `${field} é obrigatório` } : null; if (!Array.isArray(value)) return { field, message: `${field} deve ser um array` }; if (value.length > maxLength) return { field, message: `${field} excede o limite de ${maxLength} itens` }; return null;
  ```
- **validateNumber(value: unknown, field: string, opts?: { required?: boolean; min?: number; max?: number; integer?: boolean })** — `supabase/functions/_shared/validation.ts`
  ```
  const { required = false, min, max, integer = false } = opts ?? {}; if (value === undefined || value === null) { return required ? { field, message: `${field} é obrigatório` } : null; } if (typeof value !== "number" || !Number.isFinite(value)) { return { field, message: `${field} deve ser um número` }; } if (integer && !Number.isInteger(value)) { return { field, message: `${field} deve ser um número inteiro` }; } if (min !== undefined && value < min) { return { field, message: `${field} deve ser …
  ```
- **validateEnum(value: unknown, field: string, allowed: string[], required = false)** — `supabase/functions/_shared/validation.ts`
  ```
  if (!value) return required ? { field, message: `${field} é obrigatório` } : null; if (typeof value !== "string") return { field, message: `${field} deve ser uma string` }; return allowed.includes(value) ? null : { field, message: `${field} deve ser: ${allowed.join(", ")}` };
  ```
- **validationErrorResponse(errors: ValidationError[], corsHeaders: Record<string, string>)** — `supabase/functions/_shared/validation.ts`
  ```
  return new Response( JSON.stringify({ error: "Dados inválidos", details: errors }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } } );
  ```
- **canAdvanceMessageStatus(current: string | null | undefined, next: NormalizedMessageStatus,)** — `supabase/functions/_shared/webhook-integrity.ts`
  ```
  return current !== null && current !== undefined && PREVIOUS_STATUSES[next].includes(current as PersistedMessageStatus);
  ```
- **shouldMatchAndPauseEnrollment(eventType: InboundEventType,)** — `supabase/functions/_shared/webhook-integrity.ts`
  ```
  return ENROLLMENT_AFFECTING.has(eventType);
  ```
- **createValidationErrorResponse(error: string, details: WebhookValidationError[], contractVersion: string, corsHeaders: Record<string, string>, requestI)** — `supabase/functions/_shared/webhook-validator.ts`
  ```
  return validationErrorEnvelope( details.map((d) => ({ field: d.field, message: d.message, code: d.code ?? "invalid" })), { requestId: requestId ?? crypto.randomUUID(), contractVersion, message: error, extraHeaders: corsHeaders, } );
  ```
- **validationFailureResponse(result: WebhookValidationResult<unknown>, opts: { requestId: string; corsHeaders?: Record<string, string> })** — `supabase/functions/_shared/webhook-validator.ts`
  ```
  if (result.statusCode === 500) { return errorEnvelope("INTERNAL_ERROR", result.error ?? "validation_error", { requestId: opts.requestId, }); } const fields = (result.details ?? []).map((d) => ({ field: d.field, message: d.message, code: d.code ?? "invalid", })); // Sem detalhe por campo (corpo não é objeto): o campo reprovado é a raiz. const campos = fields.length > 0 ? fields : [{ field: "_root", message: result.error ?? "Payload inválido", code: "invalid_body", }]; return validationErrorEnvelo …
  ```
- **iguaisEmTempoConstante(a: string, b: string)** — `supabase/functions/_shared/promo-tarefas/assinatura.ts`
  ```
  if (a.length !== b.length) return false; let diferenca = 0; for (let i = 0; i < a.length; i++) diferenca |= a.charCodeAt(i) ^ b.charCodeAt(i); return diferenca === 0;
  ```
- **validarContrato(tipo: string, versao: number, payload: unknown)** — `supabase/functions/_shared/promo-tarefas/contrato.ts`
  ```
  const esquema = ESQUEMAS[chaveDoContrato(tipo, versao)] as Esquema | undefined; if (!esquema) throw new Error(`contrato_nao_registrado: ${tipo} v${versao}`); const c: Coletor = { erros: [], falhas: [] }; conferir(esquema, payload, 'payload', c); return { ok: c.erros.length === 0, erros: c.erros, falhas: c.falhas };
  ```
- **valorNoCaminho(entrada: unknown, caminho: ReadonlyArray<string | number>)** — `supabase/functions/_shared/promo-tarefas/validacao.ts`
  ```
  let atual = entrada; for (const passo of caminho) { if (atual === null || typeof atual !== 'object') return undefined; atual = (atual as Record<string | number, unknown>)[passo]; } return atual;
  ```
- **calcProgress(current: number, goal: number)** — `supabase/functions/activity-goal-alerts/index.ts`
  ```
  
  ```
- **skillScore(s)** — `supabase/functions/analyze-skill-gaps/index.ts`
  ```
  skill: string; score: number; gaps90: number; current_level: string;
  ```
- **recalcularEmLote(admin: SupabaseClient)** — `supabase/functions/calculate-committee-coverage/index.ts`
  ```
  const comites = new Map<string, Stakeholder[]>(); for ( const s of await lerTudo<Stakeholder & { sale_id: string }>( admin, "deal_stakeholders", "sale_id, dmu_role, influence_level, sentiment", ) ) { comites.set(s.sale_id, [...(comites.get(s.sale_id) ?? []), s]); } for (const c of await lerTudo<{ sale_id: string }>(admin, "deal_committee_coverage", "sale_id")) { if (!comites.has(c.sale_id)) comites.set(c.sale_id, []); } const vendas = await chunkedIn<{ id: string; salesperson_id: string | null } …
  ```
- **aiScore(ctx: DealContext)** — `supabase/functions/calculate-deal-health/index.ts`
  ```
  score: number; factors: HealthFactor[]; recommended_actions: RecommendedAction[]; recommendation: string;
  ```
- **computeLevel(daysSince: number, expectedInterval: number | null)** — `supabase/functions/detect-client-churn-alerts/index.ts`
  ```
  if (!expectedInterval || expectedInterval <= 0) { if (daysSince >= ABSOLUTE_THRESHOLDS.critical) return 'critical'; if (daysSince >= ABSOLUTE_THRESHOLDS.high) return 'high'; if (daysSince >= ABSOLUTE_THRESHOLDS.medium) return 'medium'; return 'low'; } const ratio = daysSince / expectedInterval; if (ratio >= RATIO_THRESHOLDS.critical) return 'critical'; if (ratio >= RATIO_THRESHOLDS.high) return 'high'; if (ratio >= RATIO_THRESHOLDS.medium) return 'medium'; return 'low';
  ```
- **gravarScores(metodo: string, url: URL, token: string, corpo: string)** — `supabase/functions/detect-stuck-deals/cron-e-botoes-auth_test.ts`
  ```
  if (token === "jwt-comum") return json({ code: "42501", message: "row-level security" }, 403); const scores = (tabelas.forecast_confidence_scores ??= []); // Toda linha do PostgREST tem `id`: o handler lê o id para atualizar a mais // recente da origem (owner_id nulo não conflita no UNIQUE) em vez de inserir. let proximo = scores.length; for (const l of scores) if (l.id === undefined) l.id = `id-${proximo++}`; if (metodo === "DELETE") { const apagadas = new Set(filtrar(scores, url)); scores.spli …
  ```
- **scoreAntigo(owner_id: string | null, source: string)** — `supabase/functions/detect-stuck-deals/cron-e-botoes-auth_test.ts`
  ```
  owner_id, source, confidence_score: 99, computed_at: "2026-01-01T00:00:00.000Z",
  ```
- **gravarScores(metodo: string, url: URL, token: string, corpo: string)** — `supabase/functions/detect-stuck-deals/cron_e_botoes_auth_test.ts`
  ```
  if (token === "jwt-comum") return json({ code: "42501", message: "row-level security" }, 403); const scores = tabelas.forecast_confidence_scores ??= []; assert(metodo !== "DELETE", "pontuação de previsão não é apagada"); if (metodo === "PATCH") { for (const linha of filtrar(scores, url)) Object.assign(linha, JSON.parse(corpo)); return json([]); } for (const nova of [JSON.parse(corpo)].flat() as Linha[]) { nova.id ??= `novo-${scores.length}`; const i = scores.findIndex((l) => nova.owner_id !== nu …
  ```
- **scoreAntigo(owner_id: string | null, source: string, id = `${owner_id}-${source}`)** — `supabase/functions/detect-stuck-deals/cron_e_botoes_auth_test.ts`
  ```
  id, owner_id, source, confidence_score: 99, computed_at: "2026-01-01T00:00:00.000Z",
  ```
- **validateGroup(family: DealHistoryFamily, group: ScenarioGroup)** — `supabase/functions/detect-winloss-at-risk/history_catalog_test.ts`
  ```
  return group.cases.map(c => buildCaseReport(family, group, c));
  ```
- **stagnationScore(daysStagnant: number, avgLossCycleDays: number | null)** — `supabase/functions/detect-winloss-at-risk/scoring.ts`
  ```
  if (!avgLossCycleDays || avgLossCycleDays <= 0) { // Fallback: 30 days = 50 pts. return Math.min(50, Math.round((daysStagnant / 30) * 50)); } const ratio = daysStagnant / avgLossCycleDays; return Math.min(50, Math.round(ratio * 50));
  ```
- **computeDealRisk(deal: OpenDeal, patterns: LossPattern[], now: Date, threshold = DEAL_RISK_THRESHOLD,)** — `supabase/functions/detect-winloss-at-risk/scoring.ts`
  ```
  const dealAmount = Number(deal.amount) || 0; const days = daysBetween(deal.updated_at ?? deal.created_at, now); const lossPatterns = patterns.filter(p => p.outcome === "lost" || p.pattern_type === "loss_factor"); const stuckPatterns = patterns.filter(p => p.pattern_type === "stuck_stage"); const competitorPatterns = patterns.filter(p => p.pattern_type === "competitor"); // Pick the loss pattern whose avg_amount is closest to deal amount (best signal). let bestLoss: LossPattern | null = null; if …
  ```
- **computeAtRiskDeals(deals: OpenDeal[], patterns: LossPattern[], now: Date, opts: { threshold?: number; limit?: number } = {},)** — `supabase/functions/detect-winloss-at-risk/scoring.ts`
  ```
  const { threshold = DEAL_RISK_THRESHOLD, limit = 20 } = opts; const results: RiskResult[] = []; for (const d of deals) { const r = computeDealRisk(d, patterns, now, threshold); if (r) results.push(r); } results.sort((a, b) => b.risk_score - a.risk_score); return results.slice(0, limit);
  ```
- **computeStats(turns: Turn[])** — `supabase/functions/diarize-call-recording/index.ts`
  ```
  const sellerSec = turns .filter(t => t.speaker === 'seller') .reduce((a, t) => a + t.duration_estimate, 0); const clientSec = turns .filter(t => t.speaker === 'client') .reduce((a, t) => a + t.duration_estimate, 0); const total = sellerSec + clientSec || 1; let longestSeller = 0; for (const t of turns) { if (t.speaker === 'seller' && t.duration_estimate > longestSeller) { longestSeller = t.duration_estimate; } } let interruptions = 0; for (let i = 1; i < turns.length; i++) { const prev = turns[i …
  ```
- **generateOne(ctx: EmailContext, prompt: string, tone: string, language: string)** — `supabase/functions/email-composer-bulk/index.ts`
  ```
  const toneHint = TONE_HINT[tone] ?? TONE_HINT.consultivo; const sys = `Você é um copywriter B2B de elite. Gere um e-mail individual e personalizado em ${language}, com tom ${toneHint}. NUNCA use placeholders genéricos como {{nome}} — sempre escreva o nome real do destinatário. Sempre retorne JSON válido.`; const userPrompt = `Briefing do remetente:\n${prompt}\n\nContexto do destinatário:\n${JSON.stringify(ctx, null, 2)}\n\nTarefa: gere um e-mail único, com gancho específico baseado no contexto a …
  ```
- **validarFiltros(filters: unknown, operation: string)** — `supabase/functions/external-db-bridge/index.ts`
  ```
  if (!filters) return []; if (!Array.isArray(filters)) return [{ field: 'filters', message: 'filters deve ser uma lista' }]; const tipos = operation === 'select' ? TIPOS_DE_FILTRO : ['eq']; return filters.flatMap((f, i) => { if (!tipos.includes(f?.type)) { return [{ field: `filters.${i}.type`, message: `type deve ser um de: ${tipos.join(', ')}` }]; } if (typeof f.column !== 'string' || !f.column) { return [{ field: `filters.${i}.column`, message: 'column é obrigatório' }]; } if (f.type === 'in' & …
  ```
- **computeUrgency(daysSince: number, avgInterval: number)** — `supabase/functions/generate-urgent-client-tasks/index.ts`
  ```
  urgency: Urgency; risk: number
  ```
- **score(s)** — `supabase/functions/lead-scoring/index.ts`
  ```
  score: number; factors: ScoringFactors; labels: Record<string, string>
  ```
- **generateInsights(patterns: Array<Record<string, unknown>>, totalRows: number,)** — `supabase/functions/mine-win-loss-patterns/index.ts`
  ```
  if (!LOVABLE_API_KEY) return { insights: [], motivo: "sem_chave_de_ia" }; if (patterns.length === 0) return { insights: [], motivo: "sem_padroes" }; try { const top = patterns .slice() .sort((a, b) => (b.frequency as number) - (a.frequency as number)) .slice(0, 20); const resp = await fetchWithTimeout( LOVABLE_AI_CHAT_COMPLETIONS_URL, { method: "POST", headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json", }, body: JSON.stringify({ ...AI_CHAT_DEFAULTS, message …
  ```
- **generateEmailHTML(data: NewDeviceAlertRequest)** — `supabase/functions/new-device-alert/index.ts`
  ```
  `
  ```
- **generateAdvancedActions(supabase: SupabaseClient, params: { forecastId: string; salespersonName: string; quota: number; p50: number; prob: numbe)** — `supabase/functions/predict-quota-attainment/index.ts`
  ```
  const apiKey = Deno.env.get('DEEPSEEK_API_KEY'); if (!apiKey) return; const gap = Math.max(0, params.quota - params.p50); const sys = "Você é um head of sales experiente. Gere de 1 a 3 ações táticas e específicas para o vendedor atingir a meta. Responda em pt-BR."; const usr = `Vendedor: ${params.salespersonName}\nMeta: R$ ${params.quota.toFixed(0)}\nProjeção P50: R$ ${params.p50.toFixed(0)}\nGap: R$ ${gap.toFixed(0)}\nProbabilidade: ${(params.prob * 100).toFixed(0)}%\nRisco: ${params.risk}`; tr …
  ```
- **generateNarrative(score: number, baseline: number, topDrivers: Driver[], recommendations: Recommendation[])** — `supabase/functions/predictive-scoring-explain/index.ts`
  ```
  const apiKey = Deno.env.get('DEEPSEEK_API_KEY'); const fallback = `Score ${score} (${score >= baseline ? '+' : ''}${(score - baseline).toFixed(0)} pts vs média da carteira de ${baseline.toFixed(0)}). Principal alavanca: ${topDrivers[0]?.label ?? 'n/d'}. Próximo passo: ${recommendations[0]?.action ?? 'manter cadência'}.`; if (!apiKey) return fallback; try { const prompt = `Score do deal: ${score}/100. Baseline da carteira: ${baseline.toFixed(0)}. Top drivers: ${topDrivers.map(d => `${d.label} (${ …
  ```
- **horaValida(hora: string | null | undefined)** — `supabase/functions/process-cadence-tasks/agendamento.ts`
  ```
  const m = /^(\d{2}):(\d{2})/.exec(String(hora ?? "").trim()); if (!m) return "10:00"; const h = Math.min(Math.max(Number(m[1]), 0), 23); const mi = Math.min(Math.max(Number(m[2]), 0), 59); return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
  ```
- **calcularAgenda(passos: PassoSemAgenda[], calendario: Calendario)** — `supabase/functions/process-cadence-tasks/agendamento.ts`
  ```
  const agenda: Agenda[] = []; const ocupados = new Set<string>(); const fecho = new Map<string, string | null>(); const chave = (dia: string, lote: string) => `${lote}|${dia}`; const push = (passo: PassoSemAgenda, dia: string, hora: string) => { ocupados.add(chave(dia, passo.lote)); agenda.push({ id: passo.id, scheduled_at: instanteDoToque(dia, hora).toISOString(), scheduled_date: dia, }); }; const ordenados = [...passos].sort((a, b) => { if (a.lote !== b.lote) return a.lote < b.lote ? -1 : 1; re …
  ```
- **scoreFor(rules: ScoringRule[] | null, m: ScoreMetrics)** — `supabase/functions/process-race-event/index.ts`
  ```
  
  ```
- **validateToken(token: string)** — `supabase/functions/ranking-api/index.ts`
  ```
  const supabase = createClient( Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")! ); const { data, error } = await supabase.rpc("validate_api_token", { p_token: token }); if (error || !data || data.length === 0) return null; return data[0];
  ```
- **aplicarCadenciaEscolhida(supabase: SupabaseClient, quoteId: string, escolhida: string,)** — `supabase/functions/receive-quote-webhook/cadencia-escolhida.ts`
  ```
  const campo = "quote.champions_cadencia_id"; const falhou = (erro: { message: string }) => { console.warn(`[receive-quote-webhook] cadência escolhida não aplicada (quote ${quoteId}): ${erro.message}`); return `${campo} não foi aplicada`; }; if (!UUID.test(escolhida)) return `${campo} ignorada: não é um id de cadência`; const { data: cadencia, error: cadErr } = await supabase .from("cadences").select("id, cadence_type") .eq("id", escolhida).eq("is_active", true).is("arquivada_em", null) .maybeSin …
  ```
- **destinatariosValidos(recipients: unknown)** — `supabase/functions/scheduled-reports-runner/entrega.ts`
  ```
  if (!Array.isArray(recipients)) return []; const vistos = new Set<string>(); for (const bruto of recipients) { if (typeof bruto !== 'string') continue; const e = bruto.trim().toLowerCase(); // Checagem mínima de forma: algo@algo.algo, sem espaço. if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) continue; vistos.add(e); } return [...vistos];
  ```
- **generateEmbedding(text: string, apiKey: string)** — `supabase/functions/semantic-index-entity/index.ts`
  ```
  const payload = JSON.stringify({ model: AI_EMBEDDING_MODEL, input: text.slice(0, 8000), dimensions: AI_EMBEDDING_DIMENSIONS, }); let res: Response | null = null; for (let attempt = 0; attempt < 3; attempt++) { res = await fetchWithTimeout(LOVABLE_AI_EMBEDDINGS_URL, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: payload, }); // 429/5xx em reindexação em lote é transitório (limite de taxa do provider). if (res.ok || (res.status !== 429 & …
  ```
- **generateEmbedding(text: string, apiKey: string)** — `supabase/functions/semantic-search-universal/index.ts`
  ```
  const res = await fetchWithTimeout(LOVABLE_AI_EMBEDDINGS_URL, { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: AI_EMBEDDING_MODEL, input: text.slice(0, 4000), dimensions: AI_EMBEDDING_DIMENSIONS, }), }); if (!res.ok) { if (res.status === 429) throw new Error("RATE_LIMIT"); if (res.status === 402) throw new Error("CREDITS_EXHAUSTED"); throw new Error(`Embedding error ${res.status}`); } const json = await res.json() …
  ```
- **generateAnswer(query: string, results: Array<{ entity_type: string; content: string }>, apiKey: string)** — `supabase/functions/semantic-search-universal/index.ts`
  ```
  if (!results.length) return null; const ctx = results.slice(0, 5).map((r, i) => `[${i + 1}] (${r.entity_type}) ${r.content.slice(0, 400)}`).join("\n"); try { const res = await fetchWithTimeout(LOVABLE_AI_CHAT_COMPLETIONS_URL, { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ ...AI_CHAT_DEFAULTS, messages: [ { role: "system", content: "Você é um assistente de CRM. Responda em português, citando as fontes [N] que embasam ca …
  ```
- **generateAlerts(supabase: SupabaseClient, pref: NotificationPreference)** — `supabase/functions/send-alert-notifications/index.ts`
  ```
  const alerts: Alert[] = []; const now = new Date(); // Check for stagnant deals if (pref.notify_stagnant_deals) { const { data: pendingDeals } = await supabase .from('sales') .select('updated_at, client_name, product_name, amount') .in('status', [...OPEN_SALE_STATUSES]) .eq('eh_teste', false) .limit(500); pendingDeals?.forEach( (deal: { updated_at: string; client_name: string; product_name: string; amount: number | string; }) => { const updatedAt = new Date(deal.updated_at); const daysSinceUpdat …
  ```
- **podeEnviarAlertas({ frequencia, horarioPreferido, ultimoEnvio, agora, }: JanelaDeEnvio)** — `supabase/functions/send-alert-notifications/janela-de-envio.ts`
  ```
  if (frequencia === 'realtime') { return ( !ultimoEnvio || agora.getTime() - Date.parse(ultimoEnvio) >= INTERVALO_MINIMO_TEMPO_REAL_MS ); } const preferido = Math.min(emMinutos(horarioPreferido), ULTIMO_MINUTO_ALCANCAVEL); if (emMinutos(HORA_FMT.format(agora)) < preferido) return false; if (!ultimoEnvio) return true; // Conta dias de calendário, não horas: 7 x 24h escorregaria um disparo por semana. const dias = (Date.parse(toBusinessDate(agora)) - Date.parse(toBusinessDate(ultimoEnvio))) / 86_40 …
  ```

### G.4 Percentuais e multiplicadores no código

| Trecho | Arquivo |
|---|---|
| `// Medido em 2026-09-28 com vitest v5 (all: false): lines 3.59%, branches 3.07%,` | `vitest.config.ts` |
| `// functions 2.65%, statements 3.53%. Vitest v5 instrumenta branches de forma` | `vitest.config.ts` |
| `// ~99% sobre <1% do código e circulava como se fosse a cobertura do sistema.` | `vitest.config.ts` |
| `* Falha de LEITURA era 100% silenciosa: o `onError` global abaixo é de` | `src/App.tsx` |
| `85%` | `src/components/activities/AchievementBadgeDisplay.tsx` |
| `// Falha de leitura NAO pode virar 0,0% em toda a coluna: o gestor avaliaria` | `src/components/activities/ActivityEffectiveness.tsx` |
| `A leitura falhou agora. As taxas não são 0% — não foram lidas.` | `src/components/activities/ActivityEffectiveness.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/activities/ActivityLeaderboard.tsx` |
| `fillOpacity={1 - index * 0.15}` | `src/components/activities/ActivityStatsCharts.tsx` |
| `transition={{ duration: 0.8 + Math.random() * 0.4, ease: 'easeOut' }}` | `src/components/activities/EmojiParticles.tsx` |
| `// que o alerta está valendo 40% quando pode ter salvo outro valor.` | `src/components/activities/SDRAlertSettings.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/analytics/ABCActionableAutomations.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/analytics/ABCNeuralInsights.tsx` |
| `// Antes daqui existiam tres frases com numero literal ("15% acima da` | `src/components/analytics/AIPerformanceInsights.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/analytics/AIPerformanceInsights.tsx` |
| `delay: weekIndex * 0.005 + dayIndex * 0.01,` | `src/components/analytics/ActivityHeatmap.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/analytics/BenchmarkPanel.tsx` |
| `transition={{ delay: i * 0.03 }}` | `src/components/analytics/ChurnPrediction.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/analytics/ChurnPredictionPanel.tsx` |
| `// do PostgREST — sem paginar, a contagem por cliente saia 55% menor.` | `src/components/analytics/ClientHealthPanel.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/analytics/ClientHealthPanel.tsx` |
| `* 0% → muted, 100% → primary.` | `src/components/analytics/CohortRetentionHeatmap.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/analytics/CompetencyRadar.tsx` |
| `const thresholdHigh = maxLTV * 0.6;` | `src/components/analytics/LTVBySegment.tsx` |
| `const thresholdMed = maxLTV * 0.25;` | `src/components/analytics/LTVBySegment.tsx` |
| `A leitura falhou agora. O SLA não é 100% — ele não foi lido.` | `src/components/analytics/LeadSLAMonitor.tsx` |
| `// Combined forecast (60% linear + 40% pipeline)` | `src/components/analytics/RevenueForecast.tsx` |
| `Math.max(20, (daysPassed / totalDays) * 50 + Math.min(50, paceScore * 0.5))` | `src/components/analytics/RevenueForecast.tsx` |
| `linearProjection * 0.6 + (currentRevenue + weightedPipeline) * 0.4;` | `src/components/analytics/RevenueForecast.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/analytics/WeeklyPerformanceComparison.tsx` |
| `* Antes a tela de Email Analytics mostrava 100% / 24.5% / 3.2% escritos no` | `src/components/analytics/emailEngagementFunnel.ts` |
| `* JSX (e uma barra de 13.1% que nem batia com o 3.2% exibido). Nenhum desses` | `src/components/analytics/emailEngagementFunnel.ts` |
| `* 12% e os 45% eram constantes no código — e "projeção" e "MQL" não existem em` | `src/components/analytics/insightsDeDesempenho.ts` |
| `* Só o `formatBRL(totalRevenue)` da primeira frase vinha do banco. Os 15%, os` | `src/components/analytics/insightsDeDesempenho.ts` |
| `* «A taxa de conversão de Leads -> MQL subiu para 45%.»` | `src/components/analytics/insightsDeDesempenho.ts` |
| `* «O ciclo médio de fechamento aumentou 12% nos últimos 7 dias.»` | `src/components/analytics/insightsDeDesempenho.ts` |
| `* «O faturamento total de R$ X está 15% acima da projeção.»` | `src/components/analytics/insightsDeDesempenho.ts` |
| `/** Nivel do vendedor: uma faixa a cada 10% de progresso das metas. */` | `src/components/arena/progressoDaArena.ts` |
| `} else if (daysInStage >= threshold * 0.7) {` | `src/components/assistant/dealRiskCalculator.ts` |
| `reducedMotion ? { duration: 0 } : { delay: 0.8 + i * 0.1, type: 'spring' }` | `src/components/auth/AuthBrandPanel.tsx` |
| `transition={reducedMotion ? { duration: 0 } : { delay: 0.5 + i * 0.1 }}` | `src/components/auth/AuthBrandPanel.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/bi/BIClientList.tsx` |
| `<p>Nenhum vendedor atingiu 100% da meta</p>` | `src/components/bi/BIGestorTeamSection.tsx` |
| `transition={{ duration: 0.4, delay: delay * 0.1 }}` | `src/components/bi/BIMetricCard.tsx` |
| `transition={{ delay: idx * 0.04 }}` | `src/components/bi/BISalesInsights.tsx` |
| `transition={{ delay: idx * 0.04 }}` | `src/components/bi/BITopClientsSection.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/bi/ClientOverview360.tsx` |
| `transition={{ duration: 1, delay: i * 0.1 }}` | `src/components/bi/ClientVsIndustryComparison.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/bi/EmpiricalRecommendations.tsx` |
| `transition={{ delay: idx * 0.04 }}` | `src/components/bi/TopSellersRankList.tsx` |
| `transition={{ delay: idx * 0.03 }}` | `src/components/cadences/quote/QuoteCadenceDetailDrawer.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/clients/OrdersTimeline.tsx` |
| `transition={{ duration: 1.5, ease: 'easeOut', delay: index * 0.1 }}` | `src/components/closer/CloserPipeline.tsx` |
| `transition={{ duration: 0.25, delay: index * 0.04 }}` | `src/components/coaching/impact/ImpactSessionCard.tsx` |
| `transition={{ duration: 0.2, delay: i * 0.03 }}` | `src/components/coaching/impact/SkillImpactHeatmap.tsx` |
| `* grava em `coaching_skill_benchmarks`: média, top 25% e tamanho da amostra por` | `src/components/coaching/opportunities/CoachingTeamBenchmarksCard.tsx` |
| `Média e top 25% da equipe, calculados na última detecção de oportunidades.` | `src/components/coaching/opportunities/CoachingTeamBenchmarksCard.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/coaching/sessions/CoachingSessionPlanner.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/collaboration/TeamActivityFeed.tsx` |
| `variam mais de 5%.` | `src/components/comparador/PriceAlertsPanel.tsx` |
| `transition={{ delay: (di * 12 + hi) * 0.005 }}` | `src/components/competitive/ActivityHeatmap.tsx` |
| `transition={{ delay: idx * 0.05, duration: 0.35 }}` | `src/components/competitive/ArenaCategoryHub.tsx` |
| `transition={{ delay: Math.min(i * 0.03, 0.4) }}` | `src/components/competitive/BadgesGallery.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/BattleCardItem.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/Benchmarking.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/CompetitiveTVDashboard.tsx` |
| `transition={{ delay: i * 0.15 }}` | `src/components/competitive/CompetitiveTVDashboard.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/DailyMissions.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/competitive/EnhancedTVMode.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/EnhancedTVMode.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/competitive/GamifiedProfile.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/HeadToHead.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/competitive/ImprovementPlan.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/competitive/LeagueSystem.tsx` |
| `delay: i * 0.1 + 0.3,` | `src/components/competitive/LiveScoreboard.tsx` |
| `transition={{ delay: i * 0.1, type: 'spring', stiffness: 200 }}` | `src/components/competitive/LiveScoreboard.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/competitive/PerformanceBets.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/ProgressiveGoals.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/competitive/RankNotifications.tsx` |
| `// Antes a barra animava sempre para 65%, fixo. Agora o percentual vem das` | `src/components/competitive/SeasonAndPowerUps.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/SeasonAndPowerUps.tsx` |
| `transition={{ delay: i * 0.08 }}` | `src/components/competitive/StreakTracker.tsx` |
| `const isContested = challenger && challenger.revenue > currentOwner.revenue * 0.7;` | `src/components/competitive/TerritoryWars.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/competitive/TerritoryWars.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/TerritoryWars.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/competitive/VictoryFeed.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/competitive/WallOfFame.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/competitive/WeeklyRanking.tsx` |
| `* Antes a barra de progresso animava sempre para 65%, fixo, sem nenhuma relacao` | `src/components/competitive/temporada.ts` |
| `Prob. Sucesso: 88%` | `src/components/conversational/ConversationalIntelligenceHub.tsx` |
| `transition={{ delay: idx * 0.1 }}` | `src/components/conversational/LiveIntelligenceFeed.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/conversational/NeuralSentimentTimeline.tsx` |
| `duration: 0.5 + Math.random() * 0.5,` | `src/components/conversational/NeuralSoundwave.tsx` |
| `Ideal: 40–55%` | `src/components/conversational/TalkRatioBar.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/customer-success/CustomerSuccessHub.tsx` |
| `transition={{ duration: 1, delay: i * 0.1 }}` | `src/components/customer-success/CustomerSuccessHub.tsx` |
| `transition={{ duration: 0.3, delay: idx * 0.1 }}` | `src/components/dashboard/AlertsPanel.tsx` |
| `transition={{ duration: 2, repeat: Infinity, delay: idx * 0.5 }}` | `src/components/dashboard/AlertsPanel.tsx` |
| `100%` | `src/components/dashboard/DailyMissionsPanel.tsx` |
| `delay: 0.15 + state.staggerIndex * 0.08,` | `src/components/dashboard/DashboardEmptyState.tsx` |
| `delay: state.staggerIndex * 0.08,` | `src/components/dashboard/DashboardEmptyState.tsx` |
| `delay: state.staggerIndex * 0.5,` | `src/components/dashboard/DashboardEmptyState.tsx` |
| `delay: 0.2 + index * 0.04,` | `src/components/dashboard/FuturisticRanking.tsx` |
| `transition={{ duration: 0.4, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}` | `src/components/dashboard/FuturisticRanking.tsx` |
| `transition={{ duration: 1, delay: idx * 0.1 }}` | `src/components/dashboard/FuturisticSpeedometerDashboard.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/dashboard/KPIGrid.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/dashboard/MiniLeaderboard.tsx` |
| `transition={{ delay: idx * 0.1 }}` | `src/components/dashboard/RecentDeals.tsx` |
| `94% CONFIDENCE` | `src/components/dashboard/StatCard.tsx` |
| `delay: 0.3 + index * 0.1,` | `src/components/dashboard/TopProducts.tsx` |
| `delay: index * 0.5,` | `src/components/dashboard/TopProducts.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/dashboard/TopProducts.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/dashboard/modules/IntelligenceAlerts.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/dashboard/modules/IntelligenceZones.tsx` |
| `transition={{ duration: 1, delay: i * 0.1 }}` | `src/components/dashboard/modules/IntelligenceZones.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/dashboard/widgets/MicroGoalsWidget.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/deal-intelligence/NextBestActionPanel.tsx` |
| `delay: i * 0.1,` | `src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx` |
| `transition={{ delay: 0.2 + i * 0.1 }}` | `src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx` |
| `transition={{ duration: 0.3, delay: i * 0.05 }}` | `src/components/deal-intelligence/health/HealthKpiCards.tsx` |
| `* porque 40-50% de claro compoe sobre quase-preto. O modo claro nao` | `src/components/effects/CyberArenaBackground.tsx` |
| `speedY: -(Math.random() * 0.5 + 0.2),` | `src/components/effects/CyberArenaBackground.tsx` |
| `{/* Antes desta troca a aba inteira era ficticia: 88%, R$ 4.2M,` | `src/components/enablement/SalesEnablementHub.tsx` |
| `transition={{ delay: index * 0.03 }}` | `src/components/follow-up/FollowUpLeadCard.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/follow-up/FollowUpStatsGrid.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/forecast/ForecastNarrativeCard.tsx` |
| `transition={{ duration: 0.5, delay: index * 0.1 }}` | `src/components/forecast/ScenarioCard.tsx` |
| `transition={{ delay: index * 0.08 }}` | `src/components/gamification/DailyChallengesCard.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/gamification/LeagueCard.tsx` |
| `delay: i * 0.12,` | `src/components/gamification/StreakWidget.tsx` |
| `transition={{ delay: groupIndex * 0.05 }}` | `src/components/gamification/XPHistoryTimeline.tsx` |
| `transition={{ delay: groupIndex * 0.05 + itemIndex * 0.02 }}` | `src/components/gamification/XPTimelineItem.tsx` |
| `delay: 0.1 + i * 0.05,` | `src/components/gamification/XPToast.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/goals/CommissionCalculator.tsx` |
| `// Calculate trend: if projection is 10% higher than goal, it's strong` | `src/components/goals/SalespersonGoalCard.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/intelligence/ActivityPulse.tsx` |
| `12.4% drop in SQL quality` | `src/components/intelligence/ScenarioSimulator.tsx` |
| `CONFIDENCE: 84%` | `src/components/intelligence/ScenarioSimulator.tsx` |
| `Increasing conversion by 20%+ without scaling SDR capacity will lead to a{' '}` | `src/components/intelligence/ScenarioSimulator.tsx` |
| `MAX: 100%` | `src/components/intelligence/ScenarioSimulator.tsx` |
| `setConversion([Math.round(conversion[0] * 0.9)]); // volume reduces quality slightly` | `src/components/intelligence/ScenarioSimulator.tsx` |
| `setPipeline([Math.round(pipeline[0] * 0.95)]);` | `src/components/intelligence/ScenarioSimulator.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/intelligence/StrategicRecommendations.tsx` |
| `Confidence: 98.4%` | `src/components/lead-scoring/LeadNeuralDossier.tsx` |
| `Projected Lift: +14%` | `src/components/lead-scoring/LeadNeuralDossier.tsx` |
| `border-radius: 50%;` | `src/components/map/ClientsMap.tsx` |
| `delay: index * 0.03,` | `src/components/navigation/Breadcrumbs.tsx` |
| `transition={{ delay: index * 0.04 }}` | `src/components/order-tracking/OrderTrackingCard.tsx` |
| `transition={{ delay: idx * 0.07 }}` | `src/components/orders/OrderStatusTimeline.tsx` |
| `(renderTime * 0.9 + frameDuration * 0.1).toFixed(2)` | `src/components/performance/PerformanceMonitor.tsx` |
| `transition={{ delay: i * 0.03 }}` | `src/components/pipeline-pulse/CriticalAlertsFeed.tsx` |
| `transition={{ delay: index * 0.05, duration: 0.3 }}` | `src/components/pipeline-pulse/PulseKpiGrid.tsx` |
| `transition={{ delay: 0.1 + idx * 0.08, duration: 0.35 }}` | `src/components/playbooks/PlaybookEmptyState.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/playbooks/PlaybooksManager.tsx` |
| `/** Win-rate medido na faixa de ~0% de desconto (0-1). */` | `src/components/pricing/DiscountOptimizer.tsx` |
| `// (varre 0-40% em passos de 1 ponto percentual).` | `src/components/pricing/DiscountOptimizer.tsx` |
| `x={optPrice * 0.9}` | `src/components/pricing/PriceElasticityChart.tsx` |
| `competitorLost={data.leakage_segments?.competitor ?? k.revenue_lost * 0.3}` | `src/components/pricing/PricingIntelligenceHub.tsx` |
| `discountLost={data.leakage_segments?.discount ?? k.revenue_lost * 0.55}` | `src/components/pricing/PricingIntelligenceHub.tsx` |
| `marginErosion={data.leakage_segments?.erosion ?? k.revenue_lost * 0.15}` | `src/components/pricing/PricingIntelligenceHub.tsx` |
| `delay: i * 0.2,` | `src/components/pricing/RevenueLeakageCard.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/pricing/RevenueLeakageCard.tsx` |
| `transition={{ delay: 0.2 + i * 0.1 }}` | `src/components/purchase-intelligence/EmptyStateGuide.tsx` |
| `if (cell.totalRevenue < avgMonthly * 0.3 && avgMonthly > 1000) cell.anomaly = 'low';` | `src/components/purchase-intelligence/PurchaseHeatmapGrid.tsx` |
| `transition={{ delay: idx * 0.02 }}` | `src/components/purchase-intelligence/PurchaseHeatmapGrid.tsx` |
| `* codigo (88.4 / 92% / +4.2% / Jan a Jun). Agora saem das vendas ganhas; sem` | `src/components/purchase-intelligence/PurchaseIntelligenceHub.tsx` |
| `{cell && cell.revenue > matrix.max * 0.7 && (` | `src/components/purchase-intelligence/SeasonalityHeatmap.tsx` |
| `const alpha = 0.15 + ratio * 0.8;` | `src/components/purchase-intelligence/purchaseIntelligenceHelpers.ts` |
| `const flameLen = w * 0.55;` | `src/components/race/CarLiveryOverlay.tsx` |
| `const gap = w * 0.18;` | `src/components/race/CarLiveryOverlay.tsx` |
| `const py = y + (i % 2 === 0 ? h * 0.15 : h * 0.45);` | `src/components/race/CarLiveryOverlay.tsx` |
| `const py = y + h - (i % 2 === 0 ? h * 0.15 : h * 0.45);` | `src/components/race/CarLiveryOverlay.tsx` |
| `points.push(`${x + flameLen},${y + h * 0.5}`);` | `src/components/race/CarLiveryOverlay.tsx` |
| `points={`${x},${y + h * 0.3} ${x + flameLen * 0.6},${y + h * 0.4} ${x + flameLen * 0.4},${y + h * 0.5} ${x + flameLen * 0.6},${y + h * 0.6} ${x},${y + h * 0.7}` …` | `src/components/race/CarLiveryOverlay.tsx` |
| `x={x - w * 0.5 + i * period}` | `src/components/race/CarLiveryOverlay.tsx` |
| `y={y - h * 0.5}` | `src/components/race/CarLiveryOverlay.tsx` |
| `transition={{ delay: Math.min(i * 0.04, 0.4) }}` | `src/components/race/CareerTimeline.tsx` |
| `delay={prefersReduced ? 0 : Math.min(i * 0.05, 0.4)}` | `src/components/race/ChampionsHistoryPanel.tsx` |
| `animationDelay: `${idx * 0.4}s`,` | `src/components/race/DRSZoneOverlay.tsx` |
| `const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;` | `src/components/race/Fireworks.tsx` |
| `* Conversão arbitrária consistente com SpeedHUD: 1% de progresso ≈ 0.45s` | `src/components/race/LeaderGapIndicator.tsx` |
| `/** Limite máximo (em fração) para exibir o badge — padrão 5%. */` | `src/components/race/LeaderGapIndicator.tsx` |
| `delay: i * 0.12,` | `src/components/race/PitLane.tsx` |
| `const smooth = prev.smoothDelta * 0.85 + delta * 0.15;` | `src/components/race/RaceArena.tsx` |
| `setLeaderSpeed(s => (s > 1 ? s * 0.92 : 0));` | `src/components/race/RaceArena.tsx` |
| `setLeaderSpeed(s => s * 0.7 + Math.min(360, kmh) * 0.3);` | `src/components/race/RaceArena.tsx` |
| `const angle = (i - 2) * 0.35;` | `src/components/race/RaceCar.tsx` |
| `const barW = bodyW * 0.7;` | `src/components/race/RaceCar.tsx` |
| `delay: i * 0.04,` | `src/components/race/RaceCar.tsx` |
| `delay: i * 0.05,` | `src/components/race/RaceCar.tsx` |
| `delay: i * 0.12,` | `src/components/race/RaceCar.tsx` |
| `delay: i * 0.25,` | `src/components/race/RaceCar.tsx` |
| `duration: 0.5 + i * 0.05,` | `src/components/race/RaceCar.tsx` |
| `r={2.2 + (i % 2) * 0.6}` | `src/components/race/RaceCar.tsx` |
| `rx={bodyW * 0.55}` | `src/components/race/RaceCar.tsx` |
| `rx={bodyW * 0.75}` | `src/components/race/RaceCar.tsx` |
| `transition={{ duration: 0.35, repeat: Infinity, delay: i * 0.08 }}` | `src/components/race/RaceCar.tsx` |
| `/** Quando true, mostra fogos de artifício (ex: 100% da season). */` | `src/components/race/RaceEasterEggs.tsx` |
| `delay: i * 0.6,` | `src/components/race/RaceEmptyState.tsx` |
| `strokeDasharray={`${4 * (1 - t * 0.5)} ${3 * (1 - t * 0.5)}`}` | `src/components/race/RaceEmptyState.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/race/RaceHighlightsTimeline.tsx` |
| `* Some quando 100% completo OU usuário dispensa explicitamente.` | `src/components/race/RaceOnboardingChecklist.tsx` |
| `* cena ampliada (800x1333) para ocupar ~75% da área visível, com grama nas bordas.` | `src/components/race/RaceTrack.tsx` |
| `r={3 + i * 0.5}` | `src/components/race/RaceTrackEffects.tsx` |
| `transition={{ duration: 1.1, ease: 'easeOut', delay: i * 0.04 }}` | `src/components/race/RaceTrackEffects.tsx` |
| `return Number(entry.total_sales ?? 0) * 0.3;` | `src/components/race/ScoreBreakdownCard.tsx` |
| `/** Distância máxima em progresso para mostrar slipstream — padrão 3%. */` | `src/components/race/SlipstreamLines.tsx` |
| `animationDelay: `${i * 0.08 + 0.04}s`,` | `src/components/race/SlipstreamLines.tsx` |
| `animationDelay: `${i * 0.08}s`,` | `src/components/race/SlipstreamLines.tsx` |
| `transition={{ delay: i * 0.04 }}` | `src/components/race/TeamLeaderboard.tsx` |
| `delay: Math.random() * 0.5,` | `src/components/race/VictoryLapOverlay.tsx` |
| `// DRS zone vai começar em breve se está dentro de ~5% antes do início de uma DRS_ZONE` | `src/components/race/raceTrackHelpers.ts` |
| `// para reduzir visualmente a pista em ~25% e dar espaço a paddock/pit lane externos.` | `src/components/race/raceTrackHelpers.ts` |
| `const speed = 0.25 + Math.random() * 0.55;` | `src/components/race/track/TrackDustParticles.tsx` |
| `life: LIFE_MS * (0.7 + Math.random() * 0.6),` | `src/components/race/track/TrackDustParticles.tsx` |
| `* para a pista (600x1000 centralizada) ocupar ~75% e ter grama ao redor.` | `src/components/race/track/TrackGrass.tsx` |
| `ry={r * 0.55}` | `src/components/race/track/TrackGrass.tsx` |
| `ry={r * 0.6}` | `src/components/race/track/TrackGrass.tsx` |
| `// ~25% dos torcedores levantam plaquinhas (sign)` | `src/components/race/track/TrackScenery.tsx` |
| `animation: `race-bird-flap ${0.35 + i * 0.05}s ease-in-out infinite`,` | `src/components/race/track/TrackScenery.tsx` |
| `animationDelay: `${i * 0.18}s`,` | `src/components/race/track/TrackScenery.tsx` |
| `y1={doorW * 0.33}` | `src/components/race/track/TrackScenery.tsx` |
| `y1={doorW * 0.66}` | `src/components/race/track/TrackScenery.tsx` |
| `y2={doorW * 0.33}` | `src/components/race/track/TrackScenery.tsx` |
| `y2={doorW * 0.66}` | `src/components/race/track/TrackScenery.tsx` |
| `transition={{ delay: idx * 0.05 }}` | `src/components/ranking/RankingTab.tsx` |
| `delay: rIdx * 0.03,` | `src/components/reporting/CohortHeatmap.tsx` |
| `delay: i * 0.08 + 0.1,` | `src/components/reporting/FunnelReportView.tsx` |
| `transition={{ delay: i * 0.08, duration: 0.4, ease: 'easeOut' }}` | `src/components/reporting/FunnelReportView.tsx` |
| `const isPositiveQuarter = metrics.totalRevenue > metrics.pipelineValue * 0.3; // Simplistic logic` | `src/components/reports/QBRStoryGenerator.tsx` |
| `etapa de Proposta Técnica. Se tivéssemos convertido 10% desses deals` | `src/components/reports/QBRStoryGenerator.tsx` |
| `metrics.lostCount * 0.1) /` | `src/components/reports/QBRStoryGenerator.tsx` |
| `{/* Limiares de rentabilidade: 20% (crítico) e 40% (excelente) */}` | `src/components/reports/sales/SalesMarkupTrendChart.tsx` |
| `transition={{ delay: index * 0.07, duration: 0.35 }}` | `src/components/reports/sales/SalesReportKpis.tsx` |
| `// Reduz o bundle inicial da rota /revenue-intelligence em ~70%.` | `src/components/revenue-intelligence/RevenueIntelligenceHub.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/roi/ROIRankingList.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/sales/cadence/CadenceFunnel.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/sales/cadence/CadenceReportPanel.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/sdr/LeadScoreBreakdown.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/sdr/PerformanceCoaching.tsx` |
| `transition={{ delay: index * 0.05 }}` | `src/components/sdr/PredictiveSuccessMap.tsx` |
| `transition={{ delay: index * 0.1 }}` | `src/components/sdr/SDRIntelligenceHighlights.tsx` |
| `transition={{ delay: i * 0.1 }}` | `src/components/sdr/SDRSequenceOrchestrator.tsx` |
| `const currentConv = 12; // 12%` | `src/components/sdr/TargetSimulator.tsx` |
| `90% confiança).` | `src/components/sequences/ABTestPanel.tsx` |
| `* Threshold: 90% confidence, min 30 sends per variant.` | `src/components/sequences/abTestHelpers.ts` |
| `transition={{ delay: i * 0.03 }}` | `src/components/settings/ApiIntegrationSettings.tsx` |
| `transition={{ delay: i * 0.05 }}` | `src/components/settings/ApiIntegrationSettings.tsx` |
| `transition={{ delay: i * 0.04 }}` | `src/components/settings/CustomFieldsManager.tsx` |
| `Escolha o som e volume que toca quando um vendedor atinge 100% da meta` | `src/components/settings/SoundSettings.tsx` |
| `transition={{ duration: durationSec * 0.6, ease: 'easeOut' }}` | `src/components/skeletons/SkeletonTransition.tsx` |
| `y: { duration: durationSec * 0.8 },` | `src/components/skeletons/SkeletonTransition.tsx` |
| `transition={{ delay: idx * 0.04 }}` | `src/components/territory-optimization/TerritoryOptimizationHub.tsx` |
| `const outT = { duration: duration * 0.7, ease };` | `src/components/transitions/PageTransition.tsx` |
| `x: d > 0 ? -distance * 0.6 : distance * 0.6,` | `src/components/transitions/PageTransition.tsx` |
| `x: d > 0 ? distance * 0.6 : -distance * 0.6,` | `src/components/transitions/PageTransition.tsx` |
| `transition={{ duration: 1, delay: i * 0.1, repeat: 2 }}` | `src/components/ui/gamified-toast.tsx` |
| `delay: (index % 8) * 0.03, // Tighter stagger for faster feel` | `src/components/ui/virtualized-list.tsx` |
| `transition={{ delay: index * 0.03, duration: 0.4 }}` | `src/components/vendedores/RankingGridItem.tsx` |
| `transition={{ delay: config.delay + 1 + i * 0.1, type: 'spring' }}` | `src/components/vendedores/podium/PodiumCard.tsx` |
| `transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }}` | `src/components/vendedores/podium/PodiumCard.tsx` |
| `transition={{ duration: 0.25, delay: idx * 0.04 }}` | `src/components/win-loss/CompetitorBattleCard.tsx` |
| `90% = banda mais estreita · 95% = padrão · 99% = mais ampla. O` | `src/components/win-loss/ScenarioForecastChart.tsx` |
| `Multiplicador z aplicado à largura da banda SEE. 1.96 ≈ 95% de` | `src/components/win-loss/ScenarioForecastChart.tsx` |
| `PI 95%` | `src/components/win-loss/ScenarioForecastChart.tsx` |
| `~68% de confiança, abre com horizonte.` | `src/components/win-loss/ScenarioForecastChart.tsx` |
| `<span>0%</span>` | `src/components/win-loss/WinByHourHeatmap.tsx` |
| `<span>100%</span>` | `src/components/win-loss/WinByHourHeatmap.tsx` |
| `Verde ≥50% · Âmbar 30-49% · Rosa &lt;30% — clique para drill-down.` | `src/components/win-loss/WinLossCohortHeatmap.tsx` |
| `transition={{ duration: 0.3, delay: idx * 0.05 }}` | `src/components/win-loss/WinLossKpiBanner.tsx` |
| `? `hsl(var(--destructive) / ${0.1 + intensity * 0.6})`` | `src/components/win-loss/WinLossReasonMatrix.tsx` |
| `particleCount: Math.floor(count * 0.1),` | `src/hooks/salesRealtimeUtils.ts` |
| `particleCount: Math.floor(count * 0.2),` | `src/hooks/salesRealtimeUtils.ts` |
| `particleCount: Math.floor(count * 0.25),` | `src/hooks/salesRealtimeUtils.ts` |
| `particleCount: Math.floor(count * 0.35),` | `src/hooks/salesRealtimeUtils.ts` |
| `particleCount: Math.floor(count * 0.1),` | `src/hooks/useCelebration.ts` |
| `particleCount: Math.floor(count * 0.2),` | `src/hooks/useCelebration.ts` |
| `particleCount: Math.floor(count * 0.25),` | `src/hooks/useCelebration.ts` |
| `particleCount: Math.floor(count * 0.35),` | `src/hooks/useCelebration.ts` |
| `* (prazo zero faria o painel marcar 150% de uso em qualquer negocio). Sem` | `src/hooks/useDealSLAs.ts` |
| `if (gap > 0 && gap < mySales * 0.5) {` | `src/hooks/useMicroGoals.ts` |
| `const worstCase = deals.reduce((s, d) => s + d.amount * d.probability * 0.6, 0);` | `src/hooks/useWeightedForecast.ts` |
| `* de 50% da receita ganha, metade do faturamento depende de poucos clientes e o` | `src/hooks/bi/useABCAnalysis.ts` |
| `const leadGoal = totalActivityGoal * 0.15;` | `src/hooks/bi/useBISDRTransformers.ts` |
| `* le e chama as RPCs — a regra (padrao 10%, excecao por vendedor, trava do` | `src/hooks/comercial/useAlcadaDesconto.ts` |
| `* R$ 4.793.044,40 quando o correto era 505 pedidos e R$ 2.666.269,84 (80% de` | `src/hooks/crm/client360Ganhas.ts` |
| `confidence: Math.min(dates.length * 0.2, 0.95),` | `src/hooks/crm/useClientPredictions.ts` |
| `// Fora do mapa = nenhuma regra ativa casa com o vendedor. Nao e 0%:` | `src/hooks/dashboard/useROIDashboard.ts` |
| `// Sem `isError` a tela lia summary zerado (linhas 168-177) como ROI 0%,` | `src/hooks/dashboard/useROIDashboard.ts` |
| `// entra com o padrao de 4% e a tela avisa.` | `src/hooks/dashboard/useROIDashboard.ts` |
| `* 0%.` | `src/hooks/dashboard/velocidadeDoFunil.ts` |
| `drift: (Math.random() - 0.5) * 0.5,` | `src/hooks/gamification/useLevelUpCelebration.ts` |
| `origin: { x: 0.3 + Math.random() * 0.4, y: 0.9 },` | `src/hooks/gamification/useLevelUpCelebration.ts` |
| `origin: { x: 0.3 + i * 0.2, y: 0.5 },` | `src/hooks/gamification/useLevelUpCelebration.ts` |
| `commit: agg.total_pipeline * 0.4, // Simplified logic for commit` | `src/hooks/pipeline/usePipelineHealthScore.ts` |
| `upside: agg.total_pipeline * 0.7, // Simplified logic for upside` | `src/hooks/pipeline/usePipelineHealthScore.ts` |
| `// Checkpoint: 25/50/75/100% do progresso` | `src/hooks/race/useRaceAudioEngine.ts` |
| `const t = now + i * 0.08;` | `src/hooks/race/useRaceSounds.ts` |
| `const t = now + i * 0.15;` | `src/hooks/race/useRaceSounds.ts` |
| `const t = now + i * 0.22;` | `src/hooks/race/useRaceSounds.ts` |
| … +115 linhas — lista completa em `context.json` | |

## H. Parâmetros de negócio (constantes, prazos, limites)

### H.1 Constantes

| Constante | Valor | Arquivo |
|---|---|---|
| `HEATMAP_DAYS` | `35` | `src/components/activities/ActivityHeatmap.tsx` |
| `REASSIGN_FUNCTION` | `'auto-reassign-inactive'` | `src/components/admin/BackendAutomationMonitor.tsx` |
| `JANELA_HORAS` | `24` | `src/components/admin/BloqueiosWebhookOrcamentos.tsx` |
| `ACAO_DO_WEBHOOK_DE_ORCAMENTOS` | `'receive-quote-sync'` | `src/components/admin/bloqueiosWebhook.ts` |
| `ROLLBACK_ALERT_THRESHOLD` | `50` | `src/components/admin/connections/DbRollbackRatePanel.tsx` |
| `PAGE_LIMIT` | `100` | `src/components/admin/connections/DeadLetterIngestPanel.tsx` |
| `FAILING_REFETCH_MS` | `15` | `src/components/admin/connections/IntegrationHealthCard.tsx` |
| `HEALTHY_REFETCH_MS` | `60` | `src/components/admin/connections/IntegrationHealthCard.tsx` |
| `CONCENTRATION_RISK_PCT` | `50` | `src/components/analytics/ABCActionableAutomations.tsx` |
| `LONG_TAIL_MAX_PCT` | `10` | `src/components/analytics/ABCActionableAutomations.tsx` |
| `DAYS_TO_SHOW` | `365` | `src/components/analytics/ActivityHeatmap.tsx` |
| `MESES_DA_ANALISE` | `3` | `src/components/analytics/LeadSourceBudgetManager.tsx` |
| `DIA` | `24` | `src/components/analytics/insightsDeDesempenho.ts` |
| `NUDGE_INTERVAL_MS` | `5` | `src/components/assistant/PersonalAssistantDrawer.tsx` |
| `DEV_EMAIL` | `'dev@promobrindes.com.br'` | `src/components/auth/DevOnly.tsx` |
| `MAX_RECENT` | `5` | `src/components/command/CommandPalette.tsx` |
| `SLIDE_DURATION` | `8000` | `src/components/competitive/CompetitiveTVDashboard.tsx` |
| `ROTATION_INTERVAL` | `15000` | `src/components/competitive/EnhancedTVMode.tsx` |
| `TIER_MIN` | `1` | `src/components/competitive/ligaForm.ts` |
| `TIER_MAX` | `5` | `src/components/competitive/ligaForm.ts` |
| `VAGAS_MAX` | `20` | `src/components/competitive/ligaForm.ts` |
| `NOME_MAX` | `40` | `src/components/competitive/ligaForm.ts` |
| `NOME_MAX` | `40` | `src/components/competitive/premioForm.ts` |
| `PESO_MAX` | `100` | `src/components/competitive/premioForm.ts` |
| `MAX_BYTES` | `50` | `src/components/conversational/CallRecordingUploader.tsx` |
| `TASK_TITLE_MAX` | `200` | `src/components/conversational/NextStepsTimeline.tsx` |
| `LIMIAR_TOM` | `0.15` | `src/components/conversational/resumoSentimento.ts` |
| `SEM_RESPONSAVEL` | `'nenhum'` | `src/components/customer-success/CsAccountOwnerFields.tsx` |
| `TODAS` | `'__todas__'` | `src/components/customer-success/ProductUsageEventsPanel.tsx` |
| `ALL_SALESPEOPLE` | `'__all__'` | `src/components/dashboard/FuturisticSpeedometerDashboard.tsx` |
| `WINDOW_DAYS` | `90` | `src/components/email/RecoveryRateCard.tsx` |
| `NOME_DO_FILTRO_MAX` | `60` | `src/components/filters/nomeDoFiltro.ts` |
| `MAX` | `25` | `src/components/lead-routing/CapacityDashboard.tsx` |
| `CAMPO` | `'h-9'` | `src/components/orders/NomesETamanhosDoItem.tsx` |
| `DEFAULT_FPS_THRESHOLD` | `45` | `src/components/performance/PerformanceMonitor.tsx` |
| `DEFAULT_RENDER_THRESHOLD` | `32` | `src/components/performance/PerformanceMonitor.tsx` |
| `ALERTS_LIMIT` | `10` | `src/components/pricing/MarginAlertsCard.tsx` |
| `PREVIEW` | `5` | `src/components/pricing/TopDiscountersCard.tsx` |
| `PADRAO` | `'padrao'` | `src/components/quotes/CadenciaDoOrcamento.tsx` |
| `MOTIVO_OBRIGATORIO` | `'MOTIVO_OBRIGATORIO'` | `src/components/quotes/rejeicaoDeOrcamento.ts` |
| `SLIDE_DURATION` | `1400` | `src/components/race/DailyBriefingModal.tsx` |
| `PROGRESS_TO_SECONDS` | `45` | `src/components/race/LeaderGapIndicator.tsx` |
| `DURATION_MS` | `2800` | `src/components/race/LeaderTakeoverCelebration.tsx` |
| `PIT_STOP_SECONDS` | `30` | `src/components/race/PitStopPanel.tsx` |
| `STEPS` | `60` | `src/components/race/RaceGhostDemo.tsx` |
| `SEG` | `40` | `src/components/race/raceTrackHelpers.ts` |
| `NOME_MAX` | `40` | `src/components/race/admin/escuderias.ts` |
| `EMOJI_MAX` | `8` | `src/components/race/admin/escuderias.ts` |
| `TRACK_WIDTH` | `72` | `src/components/race/track/TrackAsphalt.tsx` |
| `RUNOFF_EXTRA` | `22` | `src/components/race/track/TrackAsphalt.tsx` |
| `OFFSET_OUTER` | `60` | `src/components/race/track/TrackBarriers.tsx` |
| `OFFSET_INNER` | `-60` | `src/components/race/track/TrackBarriers.tsx` |
| `MAX_PARTICLES` | `120` | `src/components/race/track/TrackDustParticles.tsx` |
| `LIFE_MS` | `700` | `src/components/race/track/TrackDustParticles.tsx` |
| `FRAME_MS` | `33` | `src/components/race/track/TrackDustParticles.tsx` |
| `TRACK_HALF` | `32` | `src/components/race/track/TrackStartGantry.tsx` |
| `STRIPE_W` | `22` | `src/components/race/track/TrackStartGantry.tsx` |
| `MAX_MARKS` | `30` | `src/components/race/track/TrackTireMarks.tsx` |
| `FADE_MS` | `1500` | `src/components/race/track/TrackTireMarks.tsx` |
| `OFFSET_SP_MS` | `3` | `src/components/reporting/reportSchedulePure.ts` |
| `SEM_TERRITORIO` | `'__sem_territorio__'` | `src/components/sales/territorioDaVenda.ts` |
| `PERIOD_DAYS` | `30` | `src/components/sales/cadence/EliteCadenceAnalytics.tsx` |
| `DISMISS_TTL_MS` | `30` | `src/components/security/PasskeyOnboardingPrompt.tsx` |
| `TODAS` | `'todas'` | `src/components/security/SecurityEventsPanel.tsx` |
| `POR_VEZ` | `10` | `src/components/settings/ClientesDeTesteCard.tsx` |
| `MOTIVO_MINIMO` | `10` | `src/components/settings/ClientesDeTesteCard.tsx` |
| `QUALQUER` | `'none'` | `src/components/settings/FollowUpTerritoryRules.tsx` |
| `SIDEBAR_COOKIE_MAX_AGE` | `60` | `src/components/ui/sidebar.tsx` |
| `SIDEBAR_WIDTH` | `'16rem'` | `src/components/ui/sidebar.tsx` |
| `SIDEBAR_WIDTH_MOBILE` | `'18rem'` | `src/components/ui/sidebar.tsx` |
| `NEW_THRESHOLD_MS` | `7` | `src/components/win-loss/ActionableInsightsPanel.tsx` |
| `BULK_REPLAY_HARD_CAP` | `200` | `src/components/win-loss/BulkReplayConfirmDialog.tsx` |
| `BULK_REPLAY_CHUNK_SIZE` | `50` | `src/components/win-loss/BulkReplayConfirmDialog.tsx` |
| `Z_MIN` | `0.5` | `src/components/win-loss/ScenarioForecastChart.tsx` |
| `Z_MAX` | `3.0` | `src/components/win-loss/ScenarioForecastChart.tsx` |
| `ROW_BASE` | `132` | `src/components/win-loss/VirtualDealsList.tsx` |
| `ROW_EXPANDED` | `360` | `src/components/win-loss/VirtualDealsList.tsx` |
| `DEFAULT_THRESHOLD` | `95` | `src/components/win-loss/WebhookHealthPanel.tsx` |
| `VIRTUAL_HEIGHT` | `560` | `src/components/win-loss/WinLossDealsDrawer.tsx` |
| `PRODUCTION_PROJECT_REF` | `'usyxfpqlsspldubptrdl'` | `src/config/deployEnv.ts` |
| `TOAST_LIMIT` | `5` | `src/hooks/use-toast.ts` |
| `TOAST_REMOVE_DELAY` | `5000` | `src/hooks/use-toast.ts` |
| `DIALOG_SELECTOR` | `'[role="` | `src/hooks/useBackNavigation.ts` |
| `IDLE_TIMEOUT_MS` | `30` | `src/hooks/useIdleTimeout.ts` |
| `IDLE_WARNING_MS` | `60` | `src/hooks/useIdleTimeout.ts` |
| `CHUNK_SIZE` | `500` | `src/hooks/useLeadScoring.ts` |
| `CHUNK` | `1000` | `src/hooks/useMyBonusAwards.ts` |
| `SCHEMA_VERSION` | `1` | `src/hooks/usePushPreferences.ts` |
| `MAX_STORED_METRICS` | `100` | `src/hooks/useQueryPerformance.ts` |
| `ALERT_COOLDOWN_MS` | `30000` | `src/hooks/useQueryPerformance.ts` |
| `JITTER_FACTOR` | `0.3` | `src/hooks/useRetryMutation.ts` |
| `LIMITE_DE_VIOLACOES_LISTADAS` | `500` | `src/hooks/useSLATracking.ts` |
| `MAX_ENTRIES` | `50` | `src/hooks/useScrollRestoration.ts` |
| `SESSION_CHECK_INTERVAL` | `5` | `src/hooks/useSessionManagement.ts` |
| `IDLE_TIMEOUT_MS` | `30` | `src/hooks/useSessionManagement.ts` |
| `IDLE_WARNING_MS` | `5` | `src/hooks/useSessionManagement.ts` |
| `NO_PERMISSION_MESSAGE` | `'Atividade não encontrada ou sem permissão para alterá-la'` | `src/hooks/activities/useActivities.ts` |
| `LIMITE` | `50` | `src/hooks/admin/useFilasTravadas.ts` |
| `STALE` | `30` | `src/hooks/admin/useSaudeOperacional.ts` |
| `MAX_ATTEMPTS` | `5` | `src/hooks/admin/useV4Callbacks.ts` |
| `MAX_ROWS` | `500` | `src/hooks/assistant/useNudgeFeedbackStats.ts` |
| `CONCENTRATION_WARNING_THRESHOLD_PCT` | `50` | `src/hooks/bi/useABCAnalysis.ts` |
| `ABC_WINDOW_DAYS` | `365` | `src/hooks/bi/useABCAnalysis.ts` |
| `TOP_LIMIT` | `10` | `src/hooks/bi/useBITopClients.ts` |
| `DEFAULT_DAYS` | `30` | `src/hooks/bi/useChurnPeriodPreference.ts` |
| `MIN_EMPRESAS_SETOR` | `3` | `src/hooks/bi/useClientVsIndustry.ts` |
| `JANELA_DIAS` | `180` | `src/hooks/bi/useClientVsIndustry.ts` |
| `MIN_EMPRESAS_SETOR` | `3` | `src/hooks/bi/useIndustryTrends.ts` |
| `ORIGEM_NACIONAL` | `'calendario_base'` | `src/hooks/calendario/useCalendarioFeriados.ts` |
| `ORIGEM_MANUAL` | `'gestao_comercial'` | `src/hooks/calendario/useCalendarioFeriados.ts` |
| `CALL_RECORDINGS_PAGE_SIZE` | `50` | `src/hooks/conversational/useCallRecordings.ts` |
| `LIGACOES_RECENTES` | `5` | `src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| `MAX_INSIGHTS` | `12` | `src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| `SENTIMENTO_CRITICO` | `-0.3` | `src/hooks/conversational/useLiveIntelligenceFeed.ts` |
| `STEP_DONE` | `'completed'` | `src/hooks/customer-success/useOnboardingJourneys.ts` |
| `STEP_PENDING` | `'pending'` | `src/hooks/customer-success/useOnboardingJourneys.ts` |
| `REALTIME_COALESCE_MS` | `800` | `src/hooks/dashboard/useDashboardKPIs.ts` |
| `DIAS_DE_GARGALO` | `14` | `src/hooks/dashboard/velocidadeDoFunil.ts` |
| `DAY_MS` | `86` | `src/hooks/email/emailOptOutMetricsHelpers.ts` |
| `MAX_RETRIES` | `4` | `src/hooks/email/failedDraftsHelpers.ts` |
| `RECOVERY_RISK_THRESHOLD` | `70` | `src/hooks/email/recoveryRateHelpers.ts` |
| `OPT_OUT_RISK_THRESHOLD` | `2` | `src/hooks/email/useCampaignOptOutRates.ts` |
| `MAX_ROWS` | `5000` | `src/hooks/email/useEmailOptOutMetrics.ts` |
| `WINDOW_DAYS` | `90` | `src/hooks/email/useEmailOptOutMetrics.ts` |
| `READ_LIMIT` | `200` | `src/hooks/email/useFailedDrafts.ts` |
| `SCENARIO_BASELINE_DAYS` | `90` | `src/hooks/forecast/useScenarioBaseline.ts` |
| `AVANCO_MINIMO` | `1` | `src/hooks/gamification/useIncrementGoalProgress.ts` |
| `AVANCO_MAXIMO` | `100` | `src/hooks/gamification/useIncrementGoalProgress.ts` |
| `COR_PADRAO` | `'#6366f1'` | `src/hooks/gamification/useManageLeagues.ts` |
| `MAX_HISTORY` | `10` | `src/hooks/nlq/useNLQ.ts` |
| `STAGNANT_WARNING_DAYS` | `7` | `src/hooks/notifications/useAlerts.ts` |
| `STAGNANT_CRITICAL_DAYS` | `14` | `src/hooks/notifications/useAlerts.ts` |
| `INACTIVE_CLIENT_DAYS` | `30` | `src/hooks/notifications/useAlerts.ts` |
| `WEEKLY_WON_DEALS_WINDOW_DAYS` | `7` | `src/hooks/pipeline/useWeeklyWonDeals.ts` |
| `DIA_EM_MS` | `24` | `src/hooks/race/checkinStreak.ts` |
| `MODO_DE_VISAO_PADRAO` | `'focus'` | `src/hooks/race/racePreferences.ts` |
| `EVENTO_DE_PREFERENCIA` | `'race-preference-change'` | `src/hooks/race/racePreferences.ts` |
| `EVENT` | `'race-calm-mode-change'` | `src/hooks/race/useCalmMode.ts` |
| `AUTO_DISMISS_MS` | `5500` | `src/hooks/race/useOvertakeDetector.ts` |
| `MAX_QUEUE` | `2` | `src/hooks/race/useOvertakeDetector.ts` |
| `DEBOUNCE_MS` | `800` | `src/hooks/race/useRaceAudioEngine.ts` |
| `PERIODIC_INTERVAL_MS` | `90` | `src/hooks/race/useRaceCommentary.ts` |
| `MAX_HISTORY` | `8` | `src/hooks/race/useRaceCommentary.ts` |
| `COOLDOWN_MS` | `8` | `src/hooks/race/useRaceCommentary.ts` |
| `MS_PER_DAY` | `86` | `src/hooks/race/useRacePredictions.ts` |
| `MAX_SNAPSHOTS` | `10` | `src/hooks/race/useRaceReplay.ts` |
| `REPLAY_DURATION_MS` | `4000` | `src/hooks/race/useRaceReplay.ts` |
| `DEFAULT_MODE` | `'focus'` | `src/hooks/race/useRaceViewMode.ts` |
| `LIMITE_DE_LINHAS` | `5000` | `src/hooks/reporting/useReportSchedules.ts` |
| `DEFAULT_SAMPLE` | `1` | `src/hooks/reports/useMarkupMinSamplePreference.ts` |
| `LIMITE_DE_MATERIAIS` | `20` | `src/hooks/sales/useAssetsEfficiency.ts` |
| `CIRCUITO_CRIACAO_DE_VENDA` | `'criacao-de-venda'` | `src/hooks/sales/useSalesData.ts` |
| `DEFAULT_RESPONSE_MODE` | `'text'` | `src/hooks/sales/useSalespersonPreferences.ts` |
| `STALE_MS` | `1000` | `src/hooks/scoring/useLeadScoreExplanation.ts` |
| `LIMITE_PADRAO_DE_REJEICAO` | `40` | `src/hooks/sdr/sdrPerformanceSettingsHelpers.ts` |
| `CHAVE_LOCAL_DO_LIMITE` | `'sdr_rejection_threshold'` | `src/hooks/sdr/sdrPerformanceSettingsHelpers.ts` |
| `LIMITE_TENTATIVAS` | `1000` | `src/hooks/security/useAdminSeguranca.ts` |
| `TAMANHO_PAGINA_MFA` | `25` | `src/hooks/security/useAdminSeguranca.ts` |
| `LIMITE_VISITANTES` | `100` | `src/hooks/security/useAdminSeguranca.ts` |
| `IP_NAO_INFORMADO` | `'sem-ip-informado'` | `src/hooks/security/useAdminSeguranca.ts` |
| `LIMITE_ATIVIDADE` | `20` | `src/hooks/security/useMinhaAtividadeSeguranca.ts` |
| `LIMIT` | `30` | `src/hooks/sequences/useEnrollableContacts.ts` |
| `ASYNC_REPLAY_CHUNK_SIZE` | `25` | `src/hooks/win-loss/useAsyncReplayQueue.ts` |
| `SCHEMA_VERSION` | `4` | `src/hooks/win-loss/useAtRiskSettings.ts` |
| `TABLE` | `'win_loss_insight_comments'` | `src/hooks/win-loss/useInsightComments.ts` |
| `TTL_MS` | `24` | `src/hooks/win-loss/useInsightExplanation.ts` |
| `WINDOW_DAYS` | `30` | `src/hooks/win-loss/useInsightsImpact.ts` |
| `RECENT_HOURS` | `24` | `src/hooks/win-loss/useWebhookAlerts.ts` |
| `ACTIVE_MINUTES` | `60` | `src/hooks/win-loss/useWebhookAlerts.ts` |
| `HARD_LIMIT` | `500` | `src/hooks/win-loss/useWebhookAttemptSlice.ts` |
| `CHUNK` | `50` | `src/hooks/win-loss/useWebhookDeadLetters.ts` |
| `MAX_REASON_BUCKETS` | `6` | `src/hooks/win-loss/useWebhookDeliveryStats.ts` |
| `SELECTION_MAX_AGE_MS` | `24` | `src/hooks/win-loss/useWebhookReplayPersistence.ts` |
| `DEFAULT_RETENTION_MS` | `30` | `src/hooks/win-loss/useWebhookReplayPersistence.ts` |
| `DEBOUNCE_MS` | `250` | `src/hooks/win-loss/useWinLossFilters.ts` |
| `ENTITY` | `'win_loss'` | `src/hooks/win-loss/useWinLossSavedViews.ts` |
| `Z_MIN` | `0.1` | `src/hooks/win-loss/useWinLossScenarios.ts` |
| `Z_MAX` | `5` | `src/hooks/win-loss/useWinLossScenarios.ts` |
| `SCHEMA_VERSION` | `1` | `src/hooks/win-loss/useWinLossViewPrefs.ts` |
| `MAX_REPLAY_IDS` | `50` | `src/hooks/win-loss/validateReplayIds.ts` |
| `LINHAS_REPORTADAS` | `10` | `src/lib/clientImport.ts` |
| `COMISSAO_PADRAO_PCT` | `4` | `src/lib/comissao.ts` |
| `BOM` | `'\ufeff'` | `src/lib/csv.ts` |
| `SEP` | `';'` | `src/lib/csv.ts` |
| `EOL` | `'\r\n'` | `src/lib/csv.ts` |
| `CHAVE` | `'champions:demonstracao'` | `src/lib/demonstracao.ts` |
| `CABECALHO` | `'x-demonstracao'` | `src/lib/demonstracao.ts` |
| `FLUSH_INTERVAL` | `30` | `src/lib/errorTracking.ts` |
| `MAX_BUFFER` | `50` | `src/lib/errorTracking.ts` |
| `CHAVE_SALARIO_ROI` | `'roi.base_salary_monthly'` | `src/lib/roiPremissas.ts` |
| `CHAVE_LTV_ROI` | `'roi.ltv_multiplier'` | `src/lib/roiPremissas.ts` |
| `PROFUNDIDADE_MAXIMA` | `6` | `src/lib/sentryPrivacidade.ts` |
| `TETO_EVENTOS_POR_JANELA` | `20` | `src/lib/sentryPrivacidade.ts` |
| `TETO_REPETICAO_POR_ABA` | `2` | `src/lib/sentryPrivacidade.ts` |
| `JANELA_DO_TETO_MS` | `60` | `src/lib/sentryPrivacidade.ts` |
| `MAXIMO_DE_ASSINATURAS` | `500` | `src/lib/sentryPrivacidade.ts` |
| `CACHE_TTL_MS` | `10` | `src/lib/stageProbabilities.ts` |
| `RECOVERY_WINDOW_MS` | `30` | `src/lib/staleAssetRecovery.ts` |
| `MAX_RECOVERY_ATTEMPTS` | `1` | `src/lib/staleAssetRecovery.ts` |
| `KILL_SWITCH_FLAG` | `'promo-champions:sw-killed'` | `src/lib/swUpdater.ts` |
| `TEXTO_MAX` | `2000` | `src/lib/zappWeb.ts` |
| `CRITICAL_MARKUP_THRESHOLD` | `20` | `src/lib/bi/markupOverviewHelpers.ts` |
| `MIN_APRENDIZADO` | `10` | `src/lib/experiments/registroDeDecisao.ts` |
| `MS_HORA` | `3` | `src/lib/ops/saudeOperacional.ts` |
| `MS_DIA` | `24` | `src/lib/ops/saudeOperacional.ts` |
| `SEGMENTO_GERAL` | `'all'` | `src/lib/pipeline/calibracaoDeProbabilidade.ts` |
| `AMOSTRA_PARA_CONFIANCA_TOTAL` | `30` | `src/lib/pipeline/calibracaoDeProbabilidade.ts` |
| `LIMIAR_DE_DESALINHAMENTO` | `10` | `src/lib/pipeline/calibracaoDeProbabilidade.ts` |
| `LARGURA_DA_FAIXA` | `20` | `src/lib/pipeline/calibracaoDeProbabilidade.ts` |
| `INFLUENCIA_MIN` | `1` | `src/lib/pipeline/comiteDeCompra.ts` |
| `INFLUENCIA_MAX` | `5` | `src/lib/pipeline/comiteDeCompra.ts` |
| `BUCKET_PROVAS_DE_APROVACAO` | `'quote-approval-evidence'` | `src/lib/quotes/emailDeAprovacao.ts` |
| `TAMANHO_MAXIMO_PROVA` | `25` | `src/lib/quotes/emailDeAprovacao.ts` |
| `CAMPO_DO_COHORT` | `'first_completed_sale'` | `src/lib/reports/coortesDeRetencao.ts` |
| `CAMPO_DA_METRICA` | `'active_customers'` | `src/lib/reports/coortesDeRetencao.ts` |
| `PERIODOS_MIN` | `1` | `src/lib/reports/coortesDeRetencao.ts` |
| `PERIODOS_MAX` | `36` | `src/lib/reports/coortesDeRetencao.ts` |
| `PERIODOS_PADRAO` | `12` | `src/lib/reports/coortesDeRetencao.ts` |
| `IP_DESCONHECIDO` | `'unknown'` | `src/lib/security/ipGate.ts` |
| `TEMPO_LIMITE_MS` | `2000` | `src/lib/security/ipGate.ts` |
| `LIMITE_TIPO_EVENTO` | `100` | `src/lib/security/securityEvent.ts` |
| `LIMITE_DESCRICAO_EVENTO` | `4000` | `src/lib/security/securityEvent.ts` |
| `DIA_MS` | `86` | `src/lib/security/visitorPrivacy.ts` |
| `PAGE_SIZE` | `25` | `src/pages/AdminHistoricoAlertasChurn.tsx` |
| `PAGE_SIZE` | `25` | `src/pages/AdminSolicitacoesTitular.tsx` |
| `PAGE_SIZE` | `25` | `src/pages/AdminSupressaoEmails.tsx` |
| `LEADERS_PERIOD_DAYS` | `30` | `src/pages/EvolutionCurvesPage.tsx` |
| `PAGE_SIZE` | `10` | `src/pages/MinhasPremiacoes.tsx` |
| `ROTATION_MS` | `30` | `src/pages/RaceArenaTV.tsx` |
| `DIA` | `24` | `src/pages/objecoesCriticas.ts` |
| `NACIONAL` | `'__nacional__'` | `src/pages/admin/AdminCalendarioFeriadosPage.tsx` |
| `GLOBAL` | `'__global__'` | `src/pages/admin/AdminRegrasDePrecoPage.tsx` |
| `PADRAO_DO_DONO` | `10` | `src/pages/admin/AlcadaDesconto.tsx` |
| `VALIDADE_TETO` | `7` | `src/pages/admin/RegrasDoOrcamento.tsx` |
| `HORAS_TETO` | `40` | `src/pages/admin/RegrasDoOrcamento.tsx` |
| `AI_CHAT_MODEL` | `'deepseek-flash'` | `supabase/functions/_shared/ai-gateway.ts` |
| `AI_EMBEDDING_DIMENSIONS` | `768` | `supabase/functions/_shared/ai-gateway.ts` |
| `RECIPIENT_TTL_MS` | `5` | `supabase/functions/_shared/alert-escalation.ts` |
| `SEGREDO` | `'segredo-de-teste'` | `supabase/functions/_shared/avisos-id-de-login_test.ts` |
| `COM_LOGIN` | `'11111111-1111-4111-8111-111111111111'` | `supabase/functions/_shared/avisos-id-de-login_test.ts` |
| `SEM_LOGIN` | `'22222222-2222-4222-8222-222222222222'` | `supabase/functions/_shared/avisos-id-de-login_test.ts` |
| `LOGIN` | `'33333333-3333-4333-8333-333333333333'` | `supabase/functions/_shared/avisos-id-de-login_test.ts` |
| `BUSINESS_TZ` | `"America/Sao_Paulo"` | `supabase/functions/_shared/business-date.ts` |
| `INICIO_MS` | `8` | `supabase/functions/_shared/calendario-horas-uteis.ts` |
| `FIM_MS` | `18` | `supabase/functions/_shared/calendario-horas-uteis.ts` |
| `DIA_MS` | `86` | `supabase/functions/_shared/calendario-horas-uteis.ts` |
| `MAX_HORAS` | `20` | `supabase/functions/_shared/calendario-horas-uteis.ts` |
| `MAX_DIAS_VARRIDOS` | `3` | `supabase/functions/_shared/calendario-horas-uteis.ts` |
| `MAX_DIAS_JANELA` | `1` | `supabase/functions/_shared/calendario-horas-uteis.ts` |
| `SEGREDO` | `"s"` | `supabase/functions/_shared/calendario-horas-uteis_test.ts` |
| `EMPRESA` | `"6f1c2a7e-1d2b-4c3d-9e8f-0a1b2c3d4e5f"` | `supabase/functions/_shared/calendario-horas-uteis_test.ts` |
| `PREVIEW_LENGTH` | `200` | `supabase/functions/_shared/channel-interactions.ts` |
| `CABECALHO_VERSAO_DE_CONTRATO` | `"x-contract-version"` | `supabase/functions/_shared/contract-registry.ts` |
| `UUID_A` | `"11111111-1111-4111-8111-111111111111"` | `supabase/functions/_shared/contratos-de-entrada_422_contract_test.ts` |
| `UUID_B` | `"22222222-2222-4222-8222-222222222222"` | `supabase/functions/_shared/contratos-de-entrada_422_contract_test.ts` |
| `JANELA_4XX` | `2` | `supabase/functions/_shared/contratos-de-entrada_cobertura_contract_test.ts` |
| `JANELA_422` | `2` | `supabase/functions/_shared/contratos-de-entrada_cobertura_contract_test.ts` |
| `UUID_A` | `"11111111-1111-4111-8111-111111111111"` | `supabase/functions/_shared/contratos-de-entrada_versionamento_contract_test.ts` |
| `UUID_B` | `"22222222-2222-4222-8222-222222222222"` | `supabase/functions/_shared/contratos-de-entrada_versionamento_contract_test.ts` |
| `CANONICAL_FILE` | `"_shared/cors.ts"` | `supabase/functions/_shared/cors_lint_test.ts` |
| `MAX_TEXT` | `500` | `supabase/functions/_shared/csp-report.ts` |
| `MS_PER_DAY` | `1000` | `supabase/functions/_shared/deal-probability-calc.ts` |
| `DAY_MS` | `1000` | `supabase/functions/_shared/deal-probability-calc_test.ts` |
| `TEXTO_LONGO` | `"a"` | `supabase/functions/_shared/entrada-interna_contract_test.ts` |
| `REQ_ID_HEADER` | `"X-Request-Id"` | `supabase/functions/_shared/http-envelope.ts` |
| `PROJETO` | `"https://usyxfpqlsspldubptrdl.supabase.co"` | `supabase/functions/_shared/quote-pdf-url_test.ts` |
| `REQ_ID_HEADER` | `"X-Request-Id"` | `supabase/functions/_shared/request-id.ts` |
| `COOLDOWN_MS` | `6` | `supabase/functions/_shared/resend-unavailable-alert.ts` |
| `MAX_RETRIES` | `4` | `supabase/functions/_shared/retry-policy.ts` |
| `BASE_DELAY_MIN` | `5` | `supabase/functions/_shared/retry-policy.ts` |
| `BACKOFF_FACTOR` | `3` | `supabase/functions/_shared/retry-policy.ts` |
| `MAX_DELAY_MIN` | `240` | `supabase/functions/_shared/retry-policy.ts` |
| `CACHE_TTL_MS` | `5` | `supabase/functions/_shared/stage-probabilities.ts` |
| `MAX_SIGNATURE_AGE_MS` | `5` | `supabase/functions/_shared/webhook-auth.ts` |
| `LIMITE_LEITURA_CORPO` | `1024` | `supabase/functions/_shared/webhook-inbound-log.ts` |
| `LIMITE_TEXTO` | `200` | `supabase/functions/_shared/webhook-inbound-log.ts` |
| `LIMITE_MENSAGEM_ERRO` | `500` | `supabase/functions/_shared/webhook-inbound-log.ts` |
| `SEVERITY_CRITICAL_MIN` | `80` | `supabase/functions/_shared/winloss-contract.ts` |
| `SEVERITY_HIGH_MIN` | `65` | `supabase/functions/_shared/winloss-contract.ts` |
| `SEVERITY_MEDIUM_MIN` | `50` | `supabase/functions/_shared/winloss-contract.ts` |
| `CRITICAL_CONFIDENCE_MIN` | `0.7` | `supabase/functions/_shared/winloss-contract.ts` |
| `DEAL_RISK_THRESHOLD` | `40` | `supabase/functions/_shared/winloss-contract.ts` |
| `JANELA_SEGUNDOS` | `300` | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| `CABECALHO_ASSINATURA` | `'x-webhook-signature'` | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| `CABECALHO_TIMESTAMP` | `'x-timestamp'` | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| `VALOR` | `'[A-Za-z0-9_.-]+'` | `supabase/functions/_shared/promo-tarefas/chaveNegocio.ts` |
| `CABECALHO_CONTRATO` | `'x-evento-contrato'` | `supabase/functions/_shared/promo-tarefas/envelope.ts` |
| `CHAVE_PADRAO` | `'ativa'` | `supabase/functions/_shared/promo-tarefas/envelope.ts` |
| `MS_HORA` | `3` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `MS_DIA` | `86` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `MAX_HORAS_SOMA` | `20` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `MAX_DIAS` | `3700` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `STATUS_VALIDACAO` | `422` | `supabase/functions/_shared/promo-tarefas/validacao.ts` |
| `CABECALHO_DESCONTINUADO` | `'x-promo-descontinuado'` | `supabase/functions/_shared/promo-tarefas/versionamento.ts` |
| `DEFAULT_SPIKE_THRESHOLD` | `5` | `supabase/functions/access-denied-alerts/index.ts` |
| `DEFAULT_TIME_WINDOW_HOURS` | `1` | `supabase/functions/access-denied-alerts/index.ts` |
| `DEFAULT_COOLDOWN_HOURS` | `24` | `supabase/functions/access-denied-alerts/index.ts` |
| `MAX_STEPS` | `10` | `supabase/functions/ai-agent-orchestrator/index.ts` |
| `BASE` | `"http://supabase.teste"` | `supabase/functions/ai-copilot/pergunta_test.ts` |
| `MAX_CUSTOM_INSTRUCTIONS` | `500` | `supabase/functions/ai-email-composer/index.ts` |
| … +180 linhas — lista completa em `context.json` | | |

### H.2 Prazos, expirações e janelas de tempo

| Trecho | Arquivo |
|---|---|
| `timeout: 60_000,` | `playwright.a11y.config.ts` |
| `timeout: 120000,` | `playwright.config.ts` |
| `setTimeout(() => { setActiveReactions(prev => prev.filter(r => r.id !== id)); }, 1000);` | `src/components/activities/DailyActivityRanking.tsx` |
| `const cutoff = Date.now() - 24 * 60 * 60 * 1000;` | `src/components/admin/connections/EdgeRetryEventsPanel.tsx` |
| `const idx = Math.floor((t - first) / (60 * 60 * 1000));` | `src/components/admin/connections/EdgeRetryTimeSeriesChart.tsx` |
| `const last = (buckets[buckets.length - 1]._ts as number) + 60 * 60 * 1000;` | `src/components/admin/connections/EdgeRetryTimeSeriesChart.tsx` |
| `const cutoff = Date.now() - 24 * 60 * 60 * 1000;` | `src/components/admin/connections/ForecastNarrativeDlqPanel.tsx` |
| `: 6 * 60 * 60000;` | `src/components/admin/telemetry/TelemetryCharts.tsx` |
| `if (age > SLA_HOURS * 60 * 60 * 1000) {` | `src/components/analytics/LeadSLAMonitor.tsx` |
| `const sixMonthsAgo = subMonths(now, 6);` | `src/components/analytics/RevenueForecast.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/components/analytics/RevenueForecast.tsx` |
| `const DIA = 24 * 60 * 60 * 1000;` | `src/components/analytics/insightsDeDesempenho.ts` |
| `(now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24)` | `src/components/analytics/useChurnPrediction.ts` |
| `cutoffDate = subDays(now, 7);` | `src/components/assistant/ConversationHistory.tsx` |
| `cutoffDate = subMonths(now, 1);` | `src/components/assistant/ConversationHistory.tsx` |
| `cutoffDate = subMonths(now, 3);` | `src/components/assistant/ConversationHistory.tsx` |
| `const NUDGE_INTERVAL_MS = 5 * 60 * 1000;` | `src/components/assistant/PersonalAssistantDrawer.tsx` |
| `onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}` | `src/components/calendar/ActivityCalendar.tsx` |
| `onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}` | `src/components/calendar/ActivityCalendar.tsx` |
| `? `${Math.floor((new Date().getTime() - new Date(data.orders[0]!.created_at).getTime()) / (1000 * 60 * 60 * 24))} dias`` | `src/components/clients/Client360HealthNbaSection.tsx` |
| `onDateFromChange(subDays(new Date(), 30));` | `src/components/clients/Client360OrdersCard.tsx` |
| `? `${Math.floor((new Date().getTime() - new Date(data.orders[data.orders.length - 1].created_at).getTime()) / (1000 * 60 * 60 * 24 * 30))} meses`` | `src/components/clients/InsightBanner.tsx` |
| `: new Date(date.getTime() + 24 * 60 * 60 * 1000 - 1);` | `src/components/closer/CloserRevenueEvolution.tsx` |
| `? new Date(periodStart.getTime() + 7 * 24 * 60 * 60 * 1000 - 1)` | `src/components/closer/CloserRevenueEvolution.tsx` |
| `startDate = subDays(now, 7);` | `src/components/closer/CloserRevenueEvolution.tsx` |
| `startDate = subMonths(now, 1);` | `src/components/closer/CloserRevenueEvolution.tsx` |
| `startDate = subMonths(now, 3);` | `src/components/closer/CloserRevenueEvolution.tsx` |
| `const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);` | `src/components/coaching/sessions/SessionScheduleDialog.tsx` |
| `const diffH = Math.round((d - now) / (1000 * 60 * 60));` | `src/components/coaching/sessions/sessionPlannerHelpers.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/components/competitive/ActivityHeatmap.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/components/competitive/PerformanceBets.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/components/competitive/TerritoryWars.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/components/competitive/TournamentBrackets.tsx` |
| `return Math.floor((new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));` | `src/components/customer-success/cs360Helpers.ts` |
| `const nextWeek = format(addDays(new Date(), 7), 'yyyy-MM-dd');` | `src/components/dashboard/widgets/CalendarPreviewWidget.tsx` |
| `new Date(Date.now() + horizon * 24 * 60 * 60 * 1000)` | `src/components/forecast/RevenueForecastHub.tsx` |
| `const timer = setTimeout(() => onComplete(), 4000);` | `src/components/gamification/LevelUpOverlay.tsx` |
| `const timer = setTimeout(() => onComplete(), 4500);` | `src/components/gamification/StreakMilestoneOverlay.tsx` |
| `const date = subDays(today, 6 - i);` | `src/components/gamification/StreakWidget.tsx` |
| `const timer = setTimeout(() => onComplete(), 6000);` | `src/components/gamification/VictoryOverlay.tsx` |
| `setTimeout(() => { setNotifications(prev => prev.filter(n => n.id !== id)); }, 3000);` | `src/components/gamification/XPToast.tsx` |
| `const since = startOfWeek(subWeeks(new Date(), 5), { locale: ptBR });` | `src/components/intelligence/PerformanceTrends.tsx` |
| `const start = startOfWeek(subWeeks(new Date(), 5 - i), { locale: ptBR });` | `src/components/intelligence/PerformanceTrends.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/components/intelligence/PerformanceTrends.tsx` |
| `gTimerRef.current = setTimeout(() => setIsGKeyDown(false), 1500); // 1.5s window` | `src/components/keyboard/KeyboardShortcutsProvider.tsx` |
| `setTimeout(() => setCopied(false), 2000);` | `src/components/navigation/Breadcrumbs.tsx` |
| `setTimeout(() => setHasAlert(false), 3000);` | `src/components/performance/PerformanceMonitor.tsx` |
| `(Date.now() - new Date(deal.updated_at).getTime()) / (1000 * 60 * 60 * 24) > 10;` | `src/components/pipeline/DealCard.tsx` |
| `setTimeout(() => setCopied(false), 2000);` | `src/components/pipeline/DealSummaryCard.tsx` |
| `(Date.now() - new Date(updatedAt).getTime()) / (1000 * 60 * 60 * 24)` | `src/components/pipeline/SLACountdown.tsx` |
| `return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));` | `src/components/pipeline/StagnantDealAlert.tsx` |
| `return Math.round((decidido - criado) / (1000 * 60 * 60 * 24));` | `src/components/purchase-intelligence/desempenhoDoPedido.ts` |
| `const timer = window.setTimeout(() => setBursts([]), 2400);` | `src/components/race/Fireworks.tsx` |
| `const t = window.setTimeout(() => setZoomActive(false), 2000);` | `src/components/race/RaceArena.tsx` |
| `const t1 = window.setTimeout(() => setShowFinaleFlag(false), 2200);` | `src/components/race/RaceArena.tsx` |
| `const t2 = window.setTimeout(() => setShowFireworks(false), 2600);` | `src/components/race/RaceArena.tsx` |
| `window.setTimeout(() => setReplayOverlay(false), 3200);` | `src/components/race/RaceArena.tsx` |
| `const urgent = ms > 0 && ms < 6 * 60 * 60 * 1000; // <6h` | `src/components/race/RaceCountdownBadge.tsx` |
| `const t = setTimeout(() => { setVisible(prev => prev.filter(r => r.id !== newest.id)); }, 1600);` | `src/components/race/ReactionFloater.tsx` |
| `const t = setTimeout(() => markRead.mutate(notif.id), 4000);` | `src/components/ranking/RankingPositionBanner.tsx` |
| `: new Date(Date.now() + Number(validade) * 24 * 60 * 60 * 1000).toISOString();` | `src/components/reporting/ReportLinksPanel.tsx` |
| `const OFFSET_SP_MS = 3 * 60 * 60 * 1000;` | `src/components/reporting/reportSchedulePure.ts` |
| `if (alvo <= agoraLocal) alvo += 24 * 60 * 60 * 1000;` | `src/components/reporting/reportSchedulePure.ts` |
| `if (alvo <= agoraLocal) alvo += 7 * 24 * 60 * 60 * 1000;` | `src/components/reporting/reportSchedulePure.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/components/sdr/LeadScoreBreakdown.tsx` |
| `return startOfDay(subDays(new Date(), 30)).toISOString();` | `src/components/sdr/SDRAlertHistory.tsx` |
| `return startOfDay(subDays(new Date(), 7)).toISOString();` | `src/components/sdr/SDRAlertHistory.tsx` |
| `return startOfDay(subMonths(new Date(), 3)).toISOString();` | `src/components/sdr/SDRAlertHistory.tsx` |
| `: subMonths(now, 3);` | `src/components/sdr/SDRConversionEvolution.tsx` |
| `? subDays(now, 7)` | `src/components/sdr/SDRConversionEvolution.tsx` |
| `? subMonths(now, 1)` | `src/components/sdr/SDRConversionEvolution.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/components/sdr/SDRIntelligenceHighlights.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/components/sdr/SDRSequenceOrchestrator.tsx` |
| `: new Date(Date.now() + parseInt(expiresIn) * 60 * 60 * 1000).toISOString();` | `src/components/security/BlockedIPsPanel.tsx` |
| `const DISMISS_TTL_MS = 30 * 24 * 60 * 60 * 1000;` | `src/components/security/PasskeyOnboardingPrompt.tsx` |
| `const [dateFrom, setDateFrom] = useState<Date \| undefined>(subDays(new Date(), 7));` | `src/components/settings/AccessDeniedLogs.tsx` |
| `dateFrom?.toDateString() !== subDays(new Date(), 7).toDateString() \|\|` | `src/components/settings/AccessDeniedLogs.tsx` |
| `setDateFrom(subDays(new Date(), 7));` | `src/components/settings/AccessDeniedLogs.tsx` |
| `setTimeout(() => setActiveCelebration(null), 2000);` | `src/components/settings/sound/CelebrationTab.tsx` |
| `setTimeout(() => setActiveCelebration(null), 2500);` | `src/components/settings/sound/CelebrationTab.tsx` |
| `setTimeout(() => setActiveCelebration(null), 3500);` | `src/components/settings/sound/CelebrationTab.tsx` |
| `const NEW_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000;` | `src/components/win-loss/ActionableInsightsPanel.tsx` |
| `setTimeout(() => void refetch(), 1500);` | `src/components/win-loss/ReplayStatusByIdPanel.tsx` |
| `GC_TIME_MS: 10 * 60 * 1000,` | `src/config/constants.ts` |
| `STALE_TIME_MS: 1 * 60 * 1000,` | `src/config/constants.ts` |
| `TOKEN_REFRESH_INTERVAL_MS: 4 * 60 * 1000,` | `src/config/constants.ts` |
| `gcTime: 60 * 60 * 1000, // 1h` | `src/config/queryOptions.ts` |
| `staleTime: 30 * 60 * 1000, // 30min` | `src/config/queryOptions.ts` |
| `GC_TIME: 10 * 60 * 1000, // 10 minutos` | `src/constants/index.ts` |
| `REFETCH_INTERVAL: 30 * 60 * 1000, // 30 minutos` | `src/constants/index.ts` |
| `STALE_TIME: 5 * 60 * 1000, // 5 minutos` | `src/constants/index.ts` |
| `currentStart = startOfMonth(subMonths(now, 2));` | `src/hooks/useBenchmarkData.ts` |
| `previousEnd = endOfMonth(subMonths(now, 1));` | `src/hooks/useBenchmarkData.ts` |
| `previousEnd = endOfMonth(subMonths(now, 3));` | `src/hooks/useBenchmarkData.ts` |
| `previousStart = startOfMonth(subMonths(now, 1));` | `src/hooks/useBenchmarkData.ts` |
| `previousStart = startOfMonth(subMonths(now, 5));` | `src/hooks/useBenchmarkData.ts` |
| `previousStart = startOfYear(subYears(now, 1));` | `src/hooks/useBenchmarkData.ts` |
| `setTimeout(() => setActiveCelebration(null), 2000);` | `src/hooks/useCelebrationEffects.ts` |
| `setTimeout(() => setActiveCelebration(null), 2500);` | `src/hooks/useCelebrationEffects.ts` |
| `setTimeout(() => setActiveCelebration(null), 3500);` | `src/hooks/useCelebrationEffects.ts` |
| `const sixtyDaysAgo = subDays(new Date(), 60);` | `src/hooks/useCloserMetrics.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/useCloserMetrics.ts` |
| `staleTime: 30 * 60 * 1000,` | `src/hooks/useCloserMetrics.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useCloserMetrics.ts` |
| `Math.ceil((exited.getTime() - entered.getTime()) / (1000 * 60 * 60 * 24))` | `src/hooks/useClosingTime.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useCoachingIntelligence.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/useCompetencyData.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/useCompetitiveRanking.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useConversationalIntelligence.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useCustomerSuccess.ts` |
| `const days = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24);` | `src/hooks/useDealProbability.ts` |
| `durationHours = Math.round((exited - entered) / (1000 * 60 * 60));` | `src/hooks/useDealTimeline.ts` |
| `export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;` | `src/hooks/useIdleTimeout.ts` |
| `const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/useObjecoesCriticas.ts` |
| `const last = subMonths(now, 1);` | `src/hooks/usePeriodTrend.ts` |
| `curr = new Date(curr.getTime() + 24 * 60 * 60 * 1000);` | `src/hooks/usePeriodTrend.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/usePeriodTrend.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/usePricingIntelligence.ts` |
| `staleTime: 1000 * 60 * 60, // 1 hour` | `src/hooks/useProductRecommendations.ts` |
| `return diff <= 3 * 24 * 60 * 60 * 1000; // ≤ 3 days (including expired)` | `src/hooks/useQuotes.ts` |
| `const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);` | `src/hooks/useRateLimit.ts` |
| `const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);` | `src/hooks/useRateLimit.ts` |
| `const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutos` | `src/hooks/useReauthentication.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useRevOpsHub.ts` |
| `const msPerDay = 24 * 60 * 60 * 1000;` | `src/hooks/useRunRateProjection.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useRunRateProjection.ts` |
| `startDate = subDays(now, 7);` | `src/hooks/useSDRActivityTrend.ts` |
| `startDate = subMonths(now, 1);` | `src/hooks/useSDRActivityTrend.ts` |
| `startDate = subMonths(now, 3);` | `src/hooks/useSDRActivityTrend.ts` |
| `const thirtyDaysAgo = subDays(new Date(), 30);` | `src/hooks/useSDRMetrics.ts` |
| `staleTime: 15 * 60 * 1000,` | `src/hooks/useSDRMetrics.ts` |
| `staleTime: 30 * 60 * 1000,` | `src/hooks/useSDRMetrics.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useSDRMetrics.ts` |
| `const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/useSalespersonTelemetry.ts` |
| `const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);` | `src/hooks/useSecurityMonitoring.ts` |
| `const SESSION_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutos` | `src/hooks/useSessionManagement.ts` |
| `const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 horas` | `src/hooks/useSessionManagement.ts` |
| `export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;` | `src/hooks/useSessionManagement.ts` |
| `export const IDLE_WARNING_MS = 5 * 60 * 1000;` | `src/hooks/useSessionManagement.ts` |
| `? new Date(Date.now() + daysRemaining * 24 * 60 * 60 * 1000)` | `src/hooks/useStockForecast.ts` |
| `const thirtyDaysAgo = subDays(new Date(), 30).toISOString();` | `src/hooks/useStockForecast.ts` |
| `const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');` | `src/hooks/useTeamAchievementStats.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useTerritoryOptimization.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useTrendsData.ts` |
| `const lastWeekEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });` | `src/hooks/useWeeklyComparison.ts` |
| `const lastWeekStart = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });` | `src/hooks/useWeeklyComparison.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useWeeklyComparison.ts` |
| `(now - new Date(sale.created_at).getTime()) / (1000 * 60 * 60 * 24)` | `src/hooks/useWeightedForecast.ts` |
| `? Math.round((now - new Date(enteredAt).getTime()) / (1000 * 60 * 60 * 24))` | `src/hooks/useWeightedForecast.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useWeightedForecast.ts` |
| `const sevenDaysAgo = startOfDay(subDays(new Date(), 7)).toISOString();` | `src/hooks/admin/useAdminStats.ts` |
| `const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/admin/useV4Callbacks.ts` |
| `const since = new Date(Date.now() - 24 * 60 * 60_000).toISOString();` | `src/hooks/admin/useV4Callbacks.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/assistant/useBriefingHistory.ts` |
| `const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/assistant/useNudgeFeedbackStats.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/assistant/useNudgeFeedbackStats.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/automation/useAutomationIntelligence.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/automation/useAutomationRules.ts` |
| `const lastMonth = subMonths(now, 1);` | `src/hooks/bi/useBIFilters.ts` |
| `const lastYear = subYears(now, 1);` | `src/hooks/bi/useBIFilters.ts` |
| `const sixMonthsAgo = subMonths(now, 6);` | `src/hooks/bi/useBIFilters.ts` |
| `const weekEnd = endOfWeek(subWeeks(now, 1), { locale: ptBR });` | `src/hooks/bi/useBIFilters.ts` |
| `const weekStart = startOfWeek(subWeeks(now, 1), { locale: ptBR });` | `src/hooks/bi/useBIFilters.ts` |
| `const yesterday = subDays(now, 1);` | `src/hooks/bi/useBIFilters.ts` |
| `end: subYears(dateRange.end, 1),` | `src/hooks/bi/useBIFilters.ts` |
| `return { start: startOfMonth(sixMonthsAgo), end: endOfMonth(subMonths(now, 1)) };` | `src/hooks/bi/useBIFilters.ts` |
| `start: subYears(dateRange.start, 1),` | `src/hooks/bi/useBIFilters.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/bi/useBITopClients.ts` |
| `return (b - a) / (1000 * 60 * 60 * 24);` | `src/hooks/cadences/useQuoteCadenceComparison.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/coaching/useCoachingImpact.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/coaching/useCoachingSessions.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/conversational/useCompetitorsRegistry.ts` |
| `(1000 * 60 * 60 * 24)` | `src/hooks/crm/useClient360.ts` |
| `(new Date().getTime() - lastPurchaseDate) / (1000 * 60 * 60 * 24);` | `src/hooks/crm/useClient360.ts` |
| `intervals.push((dates[i] - dates[i - 1]) / (1000 * 60 * 60 * 24));` | `src/hooks/crm/useClient360.ts` |
| `staleTime: 1000 * 60 * 60, // 1 hour` | `src/hooks/crm/useClientPredictions.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/customer-success/useCustomerSuccess360.ts` |
| `start = startDate ? parseISO(startDate) : subDays(now, 30);` | `src/hooks/customer-success/useFilteredCS360Data.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/dashboard/useDashboardKPIs.ts` |
| `previousMonthEnd: endOfMonth(subMonths(now, 1)),` | `src/hooks/dashboard/useDashboardKPIs.ts` |
| `previousMonthStart: startOfMonth(subMonths(now, 1)),` | `src/hooks/dashboard/useDashboardKPIs.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/dashboard/useDashboardKPIs.ts` |
| `const last = subMonths(now, 1);` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevEnd: endOfMonth(subMonths(now, 1)),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevEnd: endOfMonth(subMonths(now, 2)),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevEnd: endOfWeek(subWeeks(now, 1), { locale: ptBR }),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevEnd: endOfYear(subYears(now, 1)),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevStart: startOfMonth(subMonths(now, 1)),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevStart: startOfMonth(subMonths(now, 2)),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevStart: startOfWeek(subWeeks(now, 1), { locale: ptBR }),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `prevStart: startOfYear(subYears(now, 1)),` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/dashboard/useGoalsDashboard.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/dashboard/useROIDashboard.ts` |
| `const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/deal-intelligence/useCommitteeCoverage.ts` |
| `(1000 * 60 * 60 * 24)` | `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts` |
| `(exited.getTime() - entered.getTime()) / (1000 * 60 * 60 * 24)` | `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts` |
| `staleTime: 1000 * 60 * 60,` | `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts` |
| `const desde = new Date(Date.now() - janela * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/engagement/useEmailEngagementScore.ts` |
| `staleTime: 2 * 60 * 1000,` | `src/hooks/follow-up/useFollowUpData.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/gamification/useAchievements.ts` |
| `gcTime: 15 * 60 * 1000,` | `src/hooks/gamification/useAchievements.ts` |
| `staleTime: 5 * 60 * 1000, // Optimize: Ranking doesn't need to be hyper-reactive` | `src/hooks/gamification/useAchievements.ts` |
| `const prev = subMonths(now, 1);` | `src/hooks/gamification/useFuturisticRanking.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/gamification/useFuturisticRanking.ts` |
| `const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');` | `src/hooks/gamification/useGamificationData.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/gamification/useLeagues.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/gamification/useSalespersonXP.ts` |
| `gcTime: 15 * 60 * 1000,` | `src/hooks/gamification/useSalespersonXP.ts` |
| `gcTime: 5 * 60 * 1000,` | `src/hooks/gamification/useSalespersonXP.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/gamification/useSalespersonXP.ts` |
| `Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))` | `src/hooks/gamification/useWeeklyChallenges.ts` |
| `gcTime: 15 * 60 * 1000,` | `src/hooks/notifications/useAlerts.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/notifications/useAlerts.ts` |
| `gcTime: 6 * 60 * 60_000,` | `src/hooks/purchase-intelligence/usePurchaseIntelligence.ts` |
| `staleTime: 4 * 60 * 60_000, // 4h` | `src/hooks/purchase-intelligence/usePurchaseIntelligence.ts` |
| `const DIA_EM_MS = 24 * 60 * 60 * 1000;` | `src/hooks/race/checkinStreak.ts` |
| `const t = window.setTimeout(() => { void trigger(); }, 1200);` | `src/hooks/race/useDailyRaceCheckin.ts` |
| `commentaryTimerRef.current = window.setTimeout(() => { setCommentary(cur => (cur?.id === line.id ? null : cur)); }, 3000);` | `src/hooks/race/useRaceCommentaryLogic.ts` |
| `cinematicTimerRef.current = window.setTimeout( () => setCinematicFocus(false), 1800` | `src/hooks/race/useRaceDetection.ts` |
| `fastestTimerRef.current = window.setTimeout(() => { setFlashSectorIdx(null); setFastestCarId(null); }, 2000);` | `src/hooks/race/useRaceDetection.ts` |
| `setTimeout(() => { setDustBursts(d => d.filter(b => !newDust.find(nb => nb.id === b.id))); }, 1200);` | `src/hooks/race/useRaceDetection.ts` |
| `if (msToEnd <= 0 \|\| msToEnd > 60 * 60 * 1000) return;` | `src/hooks/race/useRaceSmartNotifications.ts` |
| `fatigueThresholdMs = 10 * 60 * 1000,` | `src/hooks/race/useSessionDuration.ts` |
| `const twoHoursMs = 2 * 60 * 60 * 1000;` | `src/hooks/race/useTrackConditions.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/reporting/useCohortRetention.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/reporting/useCohortRetention.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/reporting/useCustomReports.ts` |
| `const prevEnd = endOfWeek(subWeeks(refDate, 1), { weekStartsOn: 1 });` | `src/hooks/reports/useSalesReport.ts` |
| `const prevStart = startOfWeek(subWeeks(refDate, 1), { weekStartsOn: 1 });` | `src/hooks/reports/useSalesReport.ts` |
| `prevEnd: endOfMonth(subMonths(refDate, 1)),` | `src/hooks/reports/useSalesReport.ts` |
| `prevStart: startOfMonth(subMonths(refDate, 1)),` | `src/hooks/reports/useSalesReport.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/reports/useSalesReport.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/revenue/useRevenueHistory.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/revenue/useRevenueIntelligenceHub.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/revenue/useWinProbabilityCalibration.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/sales/useAssetsEfficiency.ts` |
| `(nowWeekStart.getTime() - weekStart.getTime()) / (7 * 24 * 60 * 60 * 1000)` | `src/hooks/sales/useSalesChartData.ts` |
| `gcTime: 10 * 60 * 1000,` | `src/hooks/sales/useSalesChartData.ts` |
| `const prevMonthEnd = endOfMonth(subMonths(now, 1));` | `src/hooks/sales/useSalesInsights.ts` |
| `const prevMonthStart = startOfMonth(subMonths(now, 1));` | `src/hooks/sales/useSalesInsights.ts` |
| `staleTime: 5 * 60 * 1000, // 5 minutes cache` | `src/hooks/sales/useSalesRealtime.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/sales/useSalespeopleList.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/sales/useSalespeopleMin.ts` |
| `(endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)` | `src/hooks/sales/useSalespersonActivityReport.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/sales/useTerritoryOptions.ts` |
| `const STALE_MS = 1000 * 60 * 60 * 6; // 6h` | `src/hooks/scoring/useLeadScoreExplanation.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/sdr/useProspectingFunnel.ts` |
| `const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/win-loss/useBroadcastSemAssinante.ts` |
| `const TTL_MS = 24 * 60 * 60 * 1000;` | `src/hooks/win-loss/useInsightExplanation.ts` |
| `(agora.getTime() - new Date(row.updated_at).getTime()) / (1000 * 60 * 60 * 24)` | `src/hooks/win-loss/useNextBestWinLossDeal.ts` |
| `filters.since ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/win-loss/useWebhookAlertHistory.ts` |
| `const since = new Date(Date.now() - RECENT_HOURS * 60 * 60 * 1000).toISOString();` | `src/hooks/win-loss/useWebhookAlerts.ts` |
| `Date.now() - WINDOW_HOURS[windowKey] * 60 * 60 * 1000` | `src/hooks/win-loss/useWebhookAttemptSlice.ts` |
| `const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();` | `src/hooks/win-loss/useWebhookDeliveryStats.ts` |
| `const SELECTION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24h` | `src/hooks/win-loss/useWebhookReplayPersistence.ts` |
| `Date.now() - WINDOW_HOURS[windowKey] * 60 * 60 * 1000` | `src/hooks/win-loss/useWebhookSubscriptionLatest.ts` |
| `const prevEnd = endOfMonth(subMonths(now, 1));` | `src/lib/generateMonthlyReport.ts` |
| `const prevStart = startOfMonth(subMonths(now, 1));` | `src/lib/generateMonthlyReport.ts` |
| `export const JANELA_DO_TETO_MS = 60 * 60 * 1000;` | `src/lib/sentryPrivacidade.ts` |
| `const CACHE_TTL_MS = 10 * 60 * 1000;` | `src/lib/stageProbabilities.ts` |
| `flushTimer = setTimeout(flushQueue, 5000);` | `src/lib/webVitals.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/pages/ArenaCompetitiva.tsx` |
| `const thirtyDaysAgo = getLocalISODate(subDays(new Date(), 30));` | `src/pages/HistoricoDesafiosDiarios.tsx` |
| `setTimeout(cb, 1500);` | `src/pages/Index.tsx` |
| `w.requestIdleCallback(cb, { timeout: 2500 });` | `src/pages/Index.tsx` |
| `setTimeout(() => setEmojiEffect(null), 1000);` | `src/pages/MetasAtividades.tsx` |
| `useSessionDuration({ fatigueThresholdMs: 10 * 60 * 1000, notify: true });` | `src/pages/RaceArenaHub.tsx` |
| `setTimeout(() => { setBoostingIds(prev => { const n = new Set(prev); n.delete(newest.salesperson_id); return n; }); }, 1500);` | `src/pages/RaceArenaView.tsx` |
| `from: subDays(new Date(), 30),` | `src/pages/Relatorios.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/pages/RelatoriosExecutivos.tsx` |
| `setTimeout(() => { navigate('/'); }, 2000);` | `src/pages/ResetPassword.tsx` |
| `const prevMonthEnd = endOfMonth(subMonths(new Date(), 1));` | `src/pages/VendedorDashboard.tsx` |
| `const prevMonthStart = startOfMonth(subMonths(new Date(), 1));` | `src/pages/VendedorDashboard.tsx` |
| `setTimeout(() => setPulse(false), 3000);` | `src/pages/WinLossIntelligence.tsx` |
| `const DIA = 24 * 60 * 60 * 1000;` | `src/pages/objecoesCriticas.ts` |
| `since: new Date(Date.now() - hours * 60 * 60 * 1000).toISOString(),` | `src/pages/admin/WebhookAlertHistoryPage.tsx` |
| `.gte('created_at', subMonths(now, 6).toISOString()),` | `src/services/biService.ts` |
| `const prevMonthEnd = endOfMonth(subMonths(now, 1));` | `src/services/biService.ts` |
| `const prevMonthStart = startOfMonth(subMonths(now, 1));` | `src/services/biService.ts` |
| `const thirtyDaysAgo = format(subDays(now, 30), 'yyyy-MM-dd');` | `src/services/biService.ts` |
| `const RECIPIENT_TTL_MS = 5 * 60 * 1000;` | `supabase/functions/_shared/alert-escalation.ts` |
| `const MS_PER_DAY = 1000 * 60 * 60 * 24;` | `supabase/functions/_shared/deal-probability-calc.ts` |
| `const DAY_MS = 1000 * 60 * 60 * 24;` | `supabase/functions/_shared/deal-probability-calc_test.ts` |
| `export const COOLDOWN_MS = 6 * 60 * 60 * 1000;` | `supabase/functions/_shared/resend-unavailable-alert.ts` |
| `const cincoMinAtras = new Date(AGORA - 5 * 60 * 1000).toISOString();` | `supabase/functions/_shared/resend-unavailable-alert_test.ts` |
| `const ontem = new Date(AGORA - 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/_shared/resend-unavailable-alert_test.ts` |
| `const CACHE_TTL_MS = 5 * 60 * 1000;` | `supabase/functions/_shared/stage-probabilities.ts` |
| `const MAX_SIGNATURE_AGE_MS = 5 * 60 * 1000;` | `supabase/functions/_shared/webhook-auth.ts` |
| `Date.now() + 6 * 60 * 1000,` | `supabase/functions/_shared/webhook-auth_test.ts` |
| `const since = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/analyze-win-loss/index.ts` |
| `.gte("updated_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())` | `supabase/functions/auto-enroll-cadence/index.ts` |
| `(now.getTime() - new Date(referenceTime).getTime()) / (1000 * 60 * 60)` | `supabase/functions/check-lead-sla/index.ts` |
| `const dayStart = new Date(now - 24 * 60 * 60_000).toISOString();` | `supabase/functions/check-v4-callback-alerts/index.ts` |
| `const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/coaching-session-prep/index.ts` |
| `(Date.now() - new Date(deal.updated_at).getTime()) / (1000 * 60 * 60 * 24)` | `supabase/functions/create-stagnant-tasks/index.ts` |
| `(nowMs - new Date(d.updated_at).getTime()) / (1000 * 60 * 60 * 24)` | `supabase/functions/create-stagnant-tasks/index.ts` |
| `const days = Math.floor((new Date(accRenewal.renewal_date).getTime() - now) / (1000 * 60 * 60 * 24));` | `supabase/functions/customer-success-360/index.ts` |
| `const days = Math.floor((new Date(r.renewal_date).getTime() - now) / (1000 * 60 * 60 * 24));` | `supabase/functions/customer-success-360/index.ts` |
| `const daysSince = Math.floor((now - lastDate) / (1000 * 60 * 60 * 24));` | `supabase/functions/customer-success-hub/index.ts` |
| … +272 linhas — lista completa em `context.json` | |

### H.3 Limites de paginação

| Limite | Arquivo |
|---|---|
| 500 | `src/components/admin/BloqueiosWebhookOrcamentos.tsx` |
| 50 | `src/components/admin/QuoteSyncLogsPanel.tsx` |
| 5000 | `src/components/admin/churn/ChurnHistoryChart.tsx` |
| 1 | `src/components/admin/connections/AutoTestIntervalCard.tsx` |
| 1 | `src/components/admin/connections/AutoTestJobStatusCard.tsx` |
| 100 | `src/components/admin/connections/EdgeRetryEventsPanel.tsx` |
| 1 | `src/components/admin/connections/FailureWindowCard.tsx` |
| 50 | `src/components/admin/connections/ForecastNarrativeDlqPanel.tsx` |
| 20 | `src/components/admin/connections/SlowQueryAlertsPanel.tsx` |
| 50 | `src/components/analytics/ClientHealthPanel.tsx` |
| 100 | `src/components/analytics/LeadSLAMonitor.tsx` |
| 3 | `src/components/analytics/WeightedForecastDashboard.tsx` |
| 20 | `src/components/analytics/useChurnPrediction.ts` |
| 50 | `src/components/assistant/DealContextSelector.tsx` |
| 1 | `src/components/assistant/DealPreviewCard.tsx` |
| 1 | `src/components/atoms/SystemHealthBadge.tsx` |
| 1 | `src/components/clients/ClientChurnJustificationCard.tsx` |
| 100 | `src/components/clients/ClientTimeline.tsx` |
| 10 | `src/components/competitive/EnhancedTVMode.tsx` |
| 20 | `src/components/dashboard/FuturisticSpeedometerDashboard.tsx` |
| 30 | `src/components/dashboard/IntegrationStatusPanel.tsx` |
| 5 | `src/components/dashboard/RecentDeals.tsx` |
| 3 | `src/components/dashboard/SalesForecast.tsx` |
| 5 | `src/components/dashboard/widgets/CalendarPreviewWidget.tsx` |
| 6 | `src/components/dashboard/widgets/RecentActivitiesWidget.tsx` |
| 5 | `src/components/dashboard/widgets/TopDealsWidget.tsx` |
| 1 | `src/components/dialer/CurrentCallCard.tsx` |
| 4 | `src/components/intelligence/ActivityPulse.tsx` |
| 100 | `src/components/molecules/GlobalSearch.tsx` |
| 100 | `src/components/purchase-intelligence/ClientSelector.tsx` |
| 100 | `src/components/race/admin/RaceAuditFeed.tsx` |
| 1 | `src/components/reports/EmailReportConfig.tsx` |
| 50 | `src/components/sales/cadence/RuleAuditLogs.tsx` |
| 1 | `src/components/sdr/LeadScoreBreakdown.tsx` |
| 6 | `src/components/sdr/RecentProspects.tsx` |
| 1 | `src/components/sdr/SDRAlertHistory.tsx` |
| 50 | `src/components/sdr/SDRAlertHistory.tsx` |
| 3 | `src/components/sdr/SDRIntelligenceHighlights.tsx` |
| 1000 | `src/components/sdr/SDRSequenceOrchestrator.tsx` |
| 50 | `src/components/security/GeoBlockingManager.tsx` |
| 100 | `src/components/settings/AccessDeniedLogs.tsx` |
| 100 | `src/components/settings/SecurityAlertHistory.tsx` |
| 1 | `src/components/settings/SecurityAlertSettings.tsx` |
| 1 | `src/components/win-loss/WinLossLastRunCard.tsx` |
| 10 | `src/hooks/useCloserMetrics.ts` |
| 500 | `src/hooks/useCommissionBonusAwards.ts` |
| 200 | `src/hooks/useCompetencyData.ts` |
| 500 | `src/hooks/useCompetencyData.ts` |
| 50 | `src/hooks/useCompetitiveChat.ts` |
| 200 | `src/hooks/useCriticalMoments.ts` |
| 500 | `src/hooks/useCriticalMoments.ts` |
| 20 | `src/hooks/useDealChatHistory.ts` |
| 100 | `src/hooks/useDemandForecast.ts` |
| 1 | `src/hooks/useDigitalSignatures.ts` |
| 200 | `src/hooks/useEmailTracking.ts` |
| 1 | `src/hooks/useICPConfig.ts` |
| 30 | `src/hooks/useKudos.ts` |
| 50 | `src/hooks/useLeadRouting.ts` |
| 100 | `src/hooks/useLeadSourceConfigs.ts` |
| 1 | `src/hooks/useMicroGoals.ts` |
| 200 | `src/hooks/useMultichannel.ts` |
| 200 | `src/hooks/useNPSSurveys.ts` |
| 20 | `src/hooks/useNextBestAction.ts` |
| 30 | `src/hooks/useNextBestAction.ts` |
| 1000 | `src/hooks/useObjecoesCriticas.ts` |
| 1 | `src/hooks/useOnboardingChecklist.ts` |
| 1 | `src/hooks/usePermissions.ts` |
| 1 | `src/hooks/usePipelineCoverage.ts` |
| 100 | `src/hooks/usePriceHistory.ts` |
| 50 | `src/hooks/usePriceHistory.ts` |
| 3 | `src/hooks/useProductRecommendations.ts` |
| 50 | `src/hooks/useQuoteApprovalEvidence.ts` |
| 500 | `src/hooks/useQuotes.ts` |
| 20 | `src/hooks/useRankNotifications.ts` |
| 1 | `src/hooks/useRankingNotifications.ts` |
| 4 | `src/hooks/useReportData.ts` |
| 1000 | `src/hooks/useSDRMetrics.ts` |
| 2000 | `src/hooks/useSalespersonTelemetry.ts` |
| 1 | `src/hooks/useUserRoles.ts` |
| 50 | `src/hooks/useWebhooks.ts` |
| 20 | `src/hooks/useWorkflows.ts` |
| 50 | `src/hooks/activities/useSDRAlertConfigs.ts` |
| 10 | `src/hooks/admin/useAdminStats.ts` |
| 5 | `src/hooks/admin/useAdminStats.ts` |
| 500 | `src/hooks/admin/useExternalSellerMap.ts` |
| 100 | `src/hooks/admin/useSaudeOperacional.ts` |
| 200 | `src/hooks/admin/useSaudeOperacional.ts` |
| 2000 | `src/hooks/admin/useSaudeOperacional.ts` |
| 500 | `src/hooks/admin/useSaudeOperacional.ts` |
| 5000 | `src/hooks/admin/useSaudeOperacional.ts` |
| 10 | `src/hooks/admin/useUsageAnalytics.ts` |
| 100 | `src/hooks/admin/useV4Callbacks.ts` |
| 200 | `src/hooks/admin/useV4Callbacks.ts` |
| 7 | `src/hooks/admin/useV4Callbacks.ts` |
| 30 | `src/hooks/assistant/useBriefingHistory.ts` |
| 20 | `src/hooks/automation/useAutomationWorkflows.ts` |
| 500 | `src/hooks/bi/useBICloser.ts` |
| 10 | `src/hooks/bi/useBISDR.ts` |
| 10 | `src/hooks/bi/useClientSearch.ts` |
| 5000 | `src/hooks/bi/useMarkupOverview.ts` |
| 1 | `src/hooks/cadences/abVariante.ts` |
| 1000 | `src/hooks/cadences/useCadenceAbAssignments.ts` |
| 200 | `src/hooks/cadences/useCadenceAbAssignments.ts` |
| 100 | `src/hooks/cadences/useCadenceVersions.ts` |
| 500 | `src/hooks/calendario/useCalendarioFeriados.ts` |
| 5000 | `src/hooks/calendario/useCalendarioFeriados.ts` |
| 500 | `src/hooks/coaching/useCoachingOpportunities.ts` |
| 100 | `src/hooks/coaching/useCoachingSessions.ts` |
| 1000 | `src/hooks/coaching/useSkillGapAnalyzer.ts` |
| 500 | `src/hooks/coaching/useSkillGapAnalyzer.ts` |
| 100 | `src/hooks/comercial/useComercialPoliticas.ts` |
| 50 | `src/hooks/comercial/useComercialPoliticas.ts` |
| 50 | `src/hooks/comercial/useParametroOrcamento.ts` |
| 20 | `src/hooks/comercial/usePedirExcecaoComercial.ts` |
| 50 | `src/hooks/conversational/useConversationMetrics.ts` |
| 1000 | `src/hooks/crm/useDeduplicationScan.ts` |
| 1 | `src/hooks/crm/useRecalculateLeadScore.ts` |
| 1 | `src/hooks/customer-success/useAgendarRetencao.ts` |
| 1000 | `src/hooks/customer-success/useExpansionPlaybooks.ts` |
| 5000 | `src/hooks/customer-success/useProductUsage.ts` |
| 1000 | `src/hooks/customer-success/useRenewalsQbr.ts` |
| 20 | `src/hooks/deal-intelligence/useCommitteeCoverage.ts` |
| 50 | `src/hooks/deal-intelligence/useCommitteeCoverage.ts` |
| 100 | `src/hooks/deal-intelligence/useDealHealth.ts` |
| 30 | `src/hooks/deal-intelligence/useDealHealth.ts` |
| 20 | `src/hooks/deal-intelligence/useWinLoss.ts` |
| 200 | `src/hooks/deal-intelligence/useWinLoss.ts` |
| 50 | `src/hooks/deal-workspace/useAiSalesInsights.ts` |
| 200 | `src/hooks/deal-workspace/useDealSale.ts` |
| 1 | `src/hooks/dialer/useClickToCall.ts` |
| 5 | `src/hooks/dialer/usePowerDialer.ts` |
| 50 | `src/hooks/engagement/useBulkComposer.ts` |
| 1 | `src/hooks/executive-briefing/useLatestBriefing.ts` |
| 100 | `src/hooks/experiments/useRegistroDeDecisoes.ts` |
| 500 | `src/hooks/gamification/useAdminApostas.ts` |
| 1 | `src/hooks/gamification/useLeagues.ts` |
| 10 | `src/hooks/gamification/usePrizeWheel.ts` |
| 50 | `src/hooks/gamification/useSalespersonXP.ts` |
| 1 | `src/hooks/intelligence/useClientIntelligenceAlerts.ts` |
| 100 | `src/hooks/orders/useDevolucao.ts` |
| 1 | `src/hooks/orders/useOrderNps.ts` |
| 100 | `src/hooks/orders/useOrderTracking.ts` |
| 500 | `src/hooks/orders/usePedidoFatos.ts` |
| 1 | `src/hooks/pipeline-pulse/useQuickAction.ts` |
| 2000 | `src/hooks/pricing/useRegrasDePreco.ts` |
| 2 | `src/hooks/pricing/useRegrasDoOrcamento.ts` |
| 100 | `src/hooks/products/useProductStockLog.ts` |
| 500 | `src/hooks/quotes/useMudancasPedidas.ts` |
| 10 | `src/hooks/race/useGhostCar.ts` |
| 60 | `src/hooks/race/useMeusCheckinsDaArena.ts` |
| 1 | `src/hooks/race/useMonthlyChampion.ts` |
| 30 | `src/hooks/race/useRaceEvents.ts` |
| 200 | `src/hooks/race/useRaceReactions.ts` |
| 200 | `src/hooks/race/useRaceRivalries.ts` |
| 1 | `src/hooks/race/useRaceSeason.ts` |
| 1 | `src/hooks/race/useRaceSeasonByRole.ts` |
| 5000 | `src/hooks/race/useSnapshotsDaArena.ts` |
| 100 | `src/hooks/reporting/useReportSchedules.ts` |
| 50 | `src/hooks/reporting/useScheduledReportRuns.ts` |
| 500 | `src/hooks/revenue/useCalibracaoPorEtapa.ts` |
| 200 | `src/hooks/revenue/useQuotaAttainment.ts` |
| 50 | `src/hooks/revenue/useQuotaAttainment.ts` |
| 200 | `src/hooks/revenue/useQuotaAttainmentPredictor.ts` |
| 20 | `src/hooks/revenue/useRevenueIntelligenceHub.ts` |
| 500 | `src/hooks/revenue/useWinProbabilityCalibration.ts` |
| 200 | `src/hooks/sales/useSalesAssistant.ts` |
| 50 | `src/hooks/sales/useSalesAssistant.ts` |
| 10 | `src/hooks/sales/useSalesBattles.ts` |
| 1 | `src/hooks/scoring/useLeadScoringMetrics.ts` |
| 1 | `src/hooks/sdr/useSDRPerformanceSettings.ts` |
| 1 | `src/hooks/security/useLegacy2FA.ts` |
| 1 | `src/hooks/security/useMinhaAtividadeSeguranca.ts` |
| 200 | `src/hooks/sequences/useSendTimeOptimization.ts` |
| 2000 | `src/hooks/tasks/useTaskQueries.ts` |
| 500 | `src/hooks/win-loss/useBroadcastSemAssinante.ts` |
| 500 | `src/hooks/win-loss/useDeadLetterErrorGroups.ts` |
| 100 | `src/hooks/win-loss/useInsightsImpact.ts` |
| 1 | `src/hooks/win-loss/useNextBestWinLossDeal.ts` |
| 2000 | `src/hooks/win-loss/usePreviousPeriodKpis.ts` |
| 50 | `src/hooks/win-loss/useReplayAudit.ts` |
| 500 | `src/hooks/win-loss/useReplayAudit.ts` |
| 2000 | `src/hooks/win-loss/useScriptABTest.ts` |
| 200 | `src/hooks/win-loss/useUpsellSuggestions.ts` |
| 200 | `src/hooks/win-loss/useWebhookAlerts.ts` |
| 50 | `src/hooks/win-loss/useWebhookAlerts.ts` |
| 100 | `src/hooks/win-loss/useWebhookDeadLetters.ts` |
| 2000 | `src/hooks/win-loss/useWebhookDeliveryStats.ts` |
| 2000 | `src/hooks/win-loss/useWebhookSubscriptionLatest.ts` |
| 2000 | `src/hooks/win-loss/useWinByHourMatrix.ts` |
| 2000 | `src/hooks/win-loss/useWinLossData.ts` |
| 500 | `src/hooks/win-loss/useWinLossData.ts` |
| 10 | `src/lib/generateMonthlyReport.ts` |
| 20 | `src/pages/AdminAlertasChurn.tsx` |
| 10000 | `src/pages/AdminSupressaoEmails.tsx` |
| 500 | `src/pages/AdminTelemetria.tsx` |
| 100 | `src/pages/FollowUpAudit.tsx` |
| 20 | `src/pages/RankingCompetitivo.tsx` |
| 50 | `src/pages/TeamActivityFeed.tsx` |
| 50 | `src/pages/admin/AdminComercial.tsx` |
| 100 | `src/pages/admin/AdminQuoteConversionsPage.tsx` |
| 30 | `src/pages/admin/AdminQuoteConversionsPage.tsx` |
| 100 | `src/pages/admin/AdminQuoteSyncInboundPage.tsx` |
| 10 | `src/services/biService.ts` |
| 100 | `src/services/biService.ts` |
| 10 | `src/services/clientService.ts` |
| 1000 | `src/services/clientService.ts` |
| 100 | `src/services/salesService.ts` |
| 1 | `supabase/functions/_shared/channel-interactions.ts` |
| 1 | `supabase/functions/_shared/resend-unavailable-alert.ts` |
| 1 | `supabase/functions/access-denied-alerts/index.ts` |
| 100 | `supabase/functions/access-denied-alerts/index.ts` |
| 10000 | `supabase/functions/access-denied-alerts/index.ts` |
| 500 | `supabase/functions/account-engagement-aggregator/index.ts` |
| 1 | `supabase/functions/activity-goal-alerts/index.ts` |
| 500 | `supabase/functions/activity-goal-alerts/index.ts` |
| 50000 | `supabase/functions/activity-goal-alerts/index.ts` |
| 1000 | `supabase/functions/aggregate-coaching-scorecard/index.ts` |
| 2000 | `supabase/functions/aggregate-coaching-scorecard/index.ts` |
| 500 | `supabase/functions/aggregate-coaching-scorecard/index.ts` |
| 3 | `supabase/functions/ai-copilot/index.ts` |
| 5 | `supabase/functions/ai-copilot/index.ts` |
| 1 | `supabase/functions/ai-email-composer/index.ts` |
| 10000 | `supabase/functions/analyze-pipeline-coverage/index.ts` |
| 5000 | `supabase/functions/analyze-pipeline-coverage/index.ts` |
| 500 | `supabase/functions/analyze-skill-gaps/index.ts` |
| 50000 | `supabase/functions/analyze-skill-gaps/index.ts` |
| 50000 | `supabase/functions/analyze-stage-conversion/index.ts` |
| 500 | `supabase/functions/analyze-win-loss/index.ts` |
| 200 | `supabase/functions/auto-enroll-cadence/index.ts` |
| 100 | `supabase/functions/auto-reassign-inactive/index.ts` |
| 10000 | `supabase/functions/auto-reassign-inactive/index.ts` |
| 2000 | `supabase/functions/auto-reassign-inactive/index.ts` |
| 500 | `supabase/functions/auto-reassign-inactive/index.ts` |
| 5000 | `supabase/functions/auto-reassign-inactive/index.ts` |
| 1000 | `supabase/functions/automation-suggestions/index.ts` |
| 10000 | `supabase/functions/automation-suggestions/index.ts` |
| 50 | `supabase/functions/automation-suggestions/index.ts` |
| 500 | `supabase/functions/broadcast-sale-notification/index.ts` |
| 50000 | `supabase/functions/broadcast-sale-notification/index.ts` |
| 200 | `supabase/functions/calculate-committee-coverage/index.ts` |
| 1 | `supabase/functions/calculate-deal-health/index.ts` |
| 100 | `supabase/functions/calculate-deal-health/index.ts` |
| 50 | `supabase/functions/calculate-deal-health/index.ts` |
| 50000 | `supabase/functions/calibrate-win-probability/index.ts` |
| 10000 | `supabase/functions/campaign-health-alert/index.ts` |
| 200 | `supabase/functions/campaign-health-alert/index.ts` |
| 5000 | `supabase/functions/campaign-health-alert/index.ts` |
| 500 | `supabase/functions/challenge-expiration-alerts/index.ts` |
| 10000 | `supabase/functions/check-lead-sla/index.ts` |
| 50000 | `supabase/functions/check-lead-sla/index.ts` |
| 1000 | `supabase/functions/check-quote-expiration/index.ts` |
| 200 | `supabase/functions/coaching-impact-summary/index.ts` |
| 10000 | `supabase/functions/coaching-intelligence/index.ts` |
| 500 | `supabase/functions/coaching-intelligence/index.ts` |
| 5000 | `supabase/functions/coaching-intelligence/index.ts` |
| 50000 | `supabase/functions/coaching-intelligence/index.ts` |
| 10 | `supabase/functions/coaching-session-prep/index.ts` |
| 500 | `supabase/functions/coaching-session-prep/index.ts` |
| 5000 | `supabase/functions/coaching-session-prep/index.ts` |
| 1 | `supabase/functions/compute-forecast-accuracy/index.ts` |
| 1000 | `supabase/functions/compute-forecast-accuracy/index.ts` |
| 500 | `supabase/functions/compute-forecast-accuracy/index.ts` |
| 50000 | `supabase/functions/compute-forecast-accuracy/index.ts` |
| 200 | `supabase/functions/conversational-intelligence/index.ts` |
| 1 | `supabase/functions/create-stagnant-tasks/index.ts` |
| 5000 | `supabase/functions/create-stagnant-tasks/index.ts` |
| 100 | `supabase/functions/cron-failure-alerter/index.ts` |
| 1 | `supabase/functions/csat-ces-trigger/index.ts` |
| 100 | `supabase/functions/customer-success-360/index.ts` |
| 200 | `supabase/functions/customer-success-360/index.ts` |
| 500 | `supabase/functions/customer-success-360/index.ts` |
| 100 | `supabase/functions/customer-success-hub/index.ts` |
| 2000 | `supabase/functions/deal-risk-digest/index.ts` |
| 1 | `supabase/functions/demand-forecast/index.ts` |
| 2000 | `supabase/functions/demand-forecast/index.ts` |
| 50000 | `supabase/functions/demand-forecast/index.ts` |
| 100 | `supabase/functions/detect-at-risk-deals/index.ts` |
| 500 | `supabase/functions/detect-at-risk-deals/index.ts` |
| 10000 | `supabase/functions/detect-coaching-opportunities/index.ts` |
| 500 | `supabase/functions/detect-coaching-opportunities/index.ts` |
| 50000 | `supabase/functions/detect-coaching-opportunities/index.ts` |
| 200 | `supabase/functions/detect-competitor-mentions/index.ts` |
| 80 | `supabase/functions/detect-critical-moments/index.ts` |
| 5000 | `supabase/functions/detect-stuck-deals/index.ts` |
| 100 | `supabase/functions/detect-winloss-at-risk/index.ts` |
| 300 | `supabase/functions/detect-winloss-at-risk/index.ts` |
| 500 | `supabase/functions/dialer-queue-builder/index.ts` |
| 100 | `supabase/functions/dispatch-webhook/index.ts` |
| 5000 | `supabase/functions/edge-retry-threshold-alert/index.ts` |
| 10000 | `supabase/functions/email-bulk-send/index.ts` |
| 3 | `supabase/functions/email-composer-bulk/index.ts` |
| 5000 | `supabase/functions/email-engagement-scorer/index.ts` |
| 100 | `supabase/functions/error-log-alerter/index.ts` |
| 200 | `supabase/functions/expansion-detector/index.ts` |
| 2000 | `supabase/functions/expansion-detector/index.ts` |
| 5000 | `supabase/functions/expansion-detector/index.ts` |
| 500 | `supabase/functions/export-winloss-pdf/index.ts` |
| 500 | `supabase/functions/extract-committee-from-call/index.ts` |
| 500 | `supabase/functions/extract-deal-stakeholders/index.ts` |
| 7 | `supabase/functions/generate-executive-briefing/index.ts` |
| … +103 linhas — lista completa em `context.json` | |

## I. Regras implícitas em mensagens de erro/validação

| Mensagem | Arquivo |
|---|---|
| Esta reprodução exige o runtime real Graphify 0.9.48 instalado na raiz informada. | `docs/graphify/revisao-20260911/reproduzir.mjs` |
| falha fixture | `scripts/automation.unit.mjs` |
| Management API devolveu payload inesperado | `scripts/check-edge-surface.mjs` |
| Management API respondeu ${resp.status} ${resp.statusText} | `scripts/check-edge-surface.mjs` |
| HTTP ${resposta.status} | `scripts/check-migrations.mjs` |
| resposta sem repository.pullRequests | `scripts/check-migrations.mjs` |
| protocolo inválido: ${parsedUrl.protocol} | `scripts/e2e-precheck.mjs` |
| no sales | `scripts/seed-fake-data.ts` |
| Nenhum vendedor real encontrado. Rode seed-real-people.ts primeiro. | `scripts/seed-race-cars.ts` |
| ${msg}: esperado ${JSON.stringify(b)} obtido ${JSON.stringify(a)} | `scripts/ai-context/cenarios.mjs` |
| Artifact-id sem arquivo correspondente | `scripts/ci/contexto-publicacao.unit.mjs` |
| Download simulado falhou: ${failDownload} | `scripts/ci/contexto-publicacao.unit.mjs` |
| ${key} é obrigatório. | `scripts/graphify/catalog-adapter.mjs` |
| ${label} ausente ou inválido. | `scripts/graphify/catalog-adapter.mjs` |
| --out deve ser JSON novo dentro de .graphify-local/. | `scripts/graphify/catalog-adapter.mjs` |
| Catálogo bruto inválido. | `scripts/graphify/catalog-adapter.mjs` |
| Catálogo contém ${label} inválido ou duplicado. | `scripts/graphify/catalog-adapter.mjs` |
| O adaptador aceita apenas metadados, nunca linhas de negócio. | `scripts/graphify/catalog-adapter.mjs` |
| O catálogo precisa declarar sessão somente leitura. | `scripts/graphify/catalog-adapter.mjs` |
| Projeto do catálogo não confere com o projeto esperado. | `scripts/graphify/catalog-adapter.mjs` |
| Reconciliação exige catálogo íntegro e verificado por coletor RO confiável. | `scripts/graphify/catalog-adapter.mjs` |
| ${flag} é obrigatório. | `scripts/graphify/docs-index.mjs` |
| --out deve ser JSON novo dentro de .graphify-local/. | `scripts/graphify/docs-index.mjs` |
| Diretório de documentação fora do repositório. | `scripts/graphify/docs-index.mjs` |
| Documentação contém link simbólico: ${entryPath} | `scripts/graphify/docs-index.mjs` |
| ${flag} deve receber um inteiro entre 1 e ${maximum}. | `scripts/graphify/graphify-utils.mjs` |
| ${flag} deve receber um inteiro positivo. | `scripts/graphify/graphify-utils.mjs` |
| --out deve apontar para um diretório novo dentro de .graphify-local/. | `scripts/graphify/graphify-utils.mjs` |
| --out não pode atravessar link simbólico ou arquivo. | `scripts/graphify/graphify-utils.mjs` |
| --out não pode atravessar link simbólico. | `scripts/graphify/graphify-utils.mjs` |
| --out possui um ancestral que não é diretório. | `scripts/graphify/graphify-utils.mjs` |
| Arquivo do escopo excede o limite de ${maximumFileBytes} bytes. | `scripts/graphify/graphify-utils.mjs` |
| Diretório de staging fora de .graphify-local/. | `scripts/graphify/graphify-utils.mjs` |
| Diretório de staging inválido. | `scripts/graphify/graphify-utils.mjs` |
| Escopo contém arquivo sensível e não pode ser analisado. | `scripts/graphify/graphify-utils.mjs` |
| Escopo contém entrada não regular: ${entryPath} | `scripts/graphify/graphify-utils.mjs` |
| Escopo contém link simbólico: ${entryPath} | `scripts/graphify/graphify-utils.mjs` |
| Escopo deve ser arquivo regular ou diretório. | `scripts/graphify/graphify-utils.mjs` |
| Escopo excede o limite total de ${maximumTotalBytes} bytes. | `scripts/graphify/graphify-utils.mjs` |
| Escopo não pode ser link simbólico. | `scripts/graphify/graphify-utils.mjs` |
| Já existe conteúdo neste --out; use um destino novo. | `scripts/graphify/graphify-utils.mjs` |
| graph.json contém aresta com endpoint ausente. | `scripts/graphify/graphify-utils.mjs` |
| graph.json contém aresta sem relação declarada. | `scripts/graphify/graphify-utils.mjs` |
| graph.json contém aresta sem source/target textual. | `scripts/graphify/graphify-utils.mjs` |
| graph.json contém id de nó duplicado: ${node.id} | `scripts/graphify/graphify-utils.mjs` |
| graph.json contém nível de confiança inválido. | `scripts/graphify/graphify-utils.mjs` |
| graph.json contém nó sem id textual. | `scripts/graphify/graphify-utils.mjs` |
| graph.json deve conter arrays nodes e edges. | `scripts/graphify/graphify-utils.mjs` |
| graph.json não contém um objeto JSON. | `scripts/graphify/graphify-utils.mjs` |
| graph.json não pode estar vazio. | `scripts/graphify/graphify-utils.mjs` |
| Árvore contém link simbólico ou entrada especial. | `scripts/graphify/graphify-utils.mjs` |
| É exigido graphify ${expectedVersion}; versão encontrada: ${found ??  | `scripts/graphify/graphify-utils.mjs` |
| --changed exige ao menos um id de nó. | `scripts/graphify/impact-report.mjs` |
| --snapshot exige um caminho. | `scripts/graphify/impact-report.mjs` |
| Escopo do snapshot não está disponível neste checkout. | `scripts/graphify/impact-report.mjs` |
| Há ids alterados que não existem no snapshot. Execute a suíte completa e gere um snapshot novo. | `scripts/graphify/impact-report.mjs` |
| Informe ${flag} <valor>. | `scripts/graphify/impact-report.mjs` |
| Não foi possível validar o estado Git atual. | `scripts/graphify/impact-report.mjs` |
| Snapshot está obsoleto para este checkout; gere uma nova extração ou use --allow-stale com suíte completa. | `scripts/graphify/impact-report.mjs` |
| multigraph.json ausente; impacto exige geração identificada. | `scripts/graphify/impact-report.mjs` |
| multigraph.json não confere com snapshot.json. | `scripts/graphify/impact-report.mjs` |
| snapshot.json ausente; impacto exige geração identificada. | `scripts/graphify/impact-report.mjs` |
| snapshot.json não informa escopo de origem. | `scripts/graphify/impact-report.mjs` |
| multigraph.json contém aresta inválida ou duplicada. | `scripts/graphify/multigraph.mjs` |
| multigraph.json contém nó inválido ou duplicado. | `scripts/graphify/multigraph.mjs` |
| multigraph.json contém relação sem endpoints ou tipo válido. | `scripts/graphify/multigraph.mjs` |
| multigraph.json não atende ao esquema suportado. | `scripts/graphify/multigraph.mjs` |
| multigraph.json perdeu relações da fonte. | `scripts/graphify/multigraph.mjs` |
| ${flag} é obrigatório. | `scripts/graphify/reconcile-catalog.mjs` |
| --out deve ser JSON novo dentro de .graphify-local/. | `scripts/graphify/reconcile-catalog.mjs` |
| --out deve ser um JSON dentro de .graphify-local/. | `scripts/graphify/static-contracts.mjs` |
| Execute o comando dentro de um repositório Git. | `scripts/graphify/static-contracts.mjs` |
| Informe --out <arquivo-relativo-em-.graphify-local>. | `scripts/graphify/static-contracts.mjs` |
| Artefato recusado por ${signals.join( | `scripts/graphify/verify-output.mjs` |
| Informe ${flag} <caminho>. | `scripts/graphify/verify-output.mjs` |
| ${arquivo} sem o bloco public.Tables | `scripts/inventario/gerar-banco.mjs` |
| --entrada exige o caminho do arquivo com a resposta do banco.sql | `scripts/inventario/gerar-banco.mjs` |
| Management API ${caminho} respondeu HTTP ${res.status} | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_PROJECT_REF=${ref} nao e o banco oficial (${PROJETO_OFICIAL}). | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco oficial: ${comuns} tabelas em comum com src/integrations/supabase/types.ts  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco oficial: ledger com ${registros} registros e maior versao ${max};  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco oficial: ledger com ${registros} registros;  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao traz resumo.ledger_versao_max/ledger_registros; rode o banco.sql atual. | `scripts/inventario/gerar-banco.mjs` |
| a saida tem algo com cara de credencial; nada foi gravado. Revise banco.sql. | `scripts/inventario/gerar-banco.mjs` |
| entrada sem as chaves: ${faltando.join( | `scripts/inventario/gerar-banco.mjs` |
| entrada sem tabelas | `scripts/inventario/gerar-banco.mjs` |
| format_version ${dado.format_version} desconhecido (esperado 1) | `scripts/inventario/gerar-banco.mjs` |
| sem --entrada e sem SUPABASE_ACCESS_TOKEN: nada para ler (veja o cabecalho do script). | `scripts/inventario/gerar-banco.mjs` |
| ripgrep (rg) falhou com exit ${status}; o inventário não foi gerado. | `scripts/inventario/gerar-repo.mjs` |
| ripgrep (rg) não encontrado; o inventário não pode ser gerado com segurança. | `scripts/inventario/gerar-repo.mjs` |
| ${name} é obrigatório. Defina-o no ambiente ou no gerenciador de segredos antes de executar este script. | `scripts/lib/requireSupabaseAdminEnv.ts` |
| Este script pode alterar dados. Defina CONFIRM_SUPABASE_ADMIN_WRITE=EXECUTAR_ESCRITA_ADMINISTRATIVA somente após confirmar o projeto, o escopo e o backup. | `scripts/lib/requireSupabaseAdminEnv.ts` |
| SUPABASE_URL precisa ser uma URL HTTP(S) válida. | `scripts/lib/requireSupabaseAdminEnv.ts` |
| SUPABASE_URL precisa usar HTTPS; HTTP é aceito somente para um Supabase local em loopback. | `scripts/lib/requireSupabaseAdminEnv.ts` |
| caminho de  | `scripts/lib/seguranca-processo.mjs` |
| comando nao encontrado no PATH:  | `scripts/lib/seguranca-processo.mjs` |
| missing K6_ANON_KEY (chave publishable do projeto alvo) | `scripts/load/k6-smoke.js` |
| failed | `scripts/maintenance/lib.mjs` |
| missing_dependencies | `scripts/maintenance/lib.mjs` |
| skipped_busy | `scripts/maintenance/lib.mjs` |
| formatter fixture failed | `scripts/maintenance/maintenance.unit.mjs` |
| blocked_network_sandbox | `scripts/maintenance/run.mjs` |
| pending_patch | `scripts/maintenance/run.mjs` |
| O teste offline não permite consultas ao banco | `scripts/supabase_snapshot/test_snapshot.py` |
| banco indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| catálogo indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| permission denied for schema auth | `scripts/supabase_snapshot/test_snapshot.py` |
| relation  | `scripts/supabase_snapshot/test_snapshot.py` |
| statement timeout simulado | `scripts/supabase_snapshot/test_snapshot.py` |
| view removida depois da consulta ao catálogo | `scripts/supabase_snapshot/test_snapshot.py` |
| view sem permissão na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| candidato com ${Buffer.byteLength(candidato)} bytes (< ${TAMANHO_MINIMO}): geração vazia ou quebrada | `scripts/types-sync/validar.mjs` |
| candidato sem o bloco public.Tables | `scripts/types-sync/validar.mjs` |
| candidato tem só ${comuns} de ${tabAtuais.length} tabelas atuais: parece outro projeto, nada substituído | `scripts/types-sync/validar.mjs` |
| uso: validar.mjs <candidato.ts> [--atual <types.ts>] [--resumo <saida.md>] | `scripts/types-sync/validar.mjs` |
| Erro na operação | `src/App.tsx` |
|  className= | `src/main.tsx` |
| Root element not found | `src/main.tsx` |
| Cliente sem telefone cadastrado | `src/components/activities/ActivityLogForm.tsx` |
| Telefone incompleto — corrija o cadastro do cliente para abrir no Zapp | `src/components/activities/ActivityLogForm.tsx` |
| Erro ao salvar: Ocorreu um erro ao tentar salvar suas configurações. | `src/components/activities/SDRAlertSettings.tsx` |
| Erro ao executar automação | `src/components/admin/BackendAutomationMonitor.tsx` |
| Falha:  | `src/components/admin/ExternalDBSettings.tsx` |
| ; import {   Table,   TableBody,   TableCell,   TableHead,   TableHeader,   TableRow, } from  | `src/components/admin/JsonbPiiScanPanel.tsx` |
|  className= | `src/components/admin/QuoteToSaleInvariantsCard.tsx` |
| )         .gte( | `src/components/admin/churn/ChurnHistoryChart.tsx` |
| Falha ao carregar jobs em dead-letter | `src/components/admin/connections/DeadLetterIngestPanel.tsx` |
| Falha ao reenfileirar | `src/components/admin/connections/DeadLetterIngestPanel.tsx` |
| Job não encontrado ou já reprocessado | `src/components/admin/connections/DeadLetterIngestPanel.tsx` |
| Circuit breaker do Slack aberto — alerta suprimido | `src/components/admin/connections/EdgeRetryThresholdCard.tsx` |
| Falha ao executar: ${(e as Error).message} | `src/components/admin/connections/EdgeRetryThresholdCard.tsx` |
| Slack indisponível: ${result.reason} | `src/components/admin/connections/EdgeRetryThresholdCard.tsx` |
|                aria-live= | `src/components/admin/connections/IntegrationHealthCard.tsx` |
| ; import {   Tooltip,   TooltipContent,   TooltipProvider,   TooltipTrigger, } from  | `src/components/admin/connections/IntegrationHealthCard.tsx` |
| Falha: ${e.message} | `src/components/admin/connections/SlowQueryAlertsPanel.tsx` |
| Não foi possível copiar | `src/components/admin/connections/SmokeTestChecklist.tsx` |
| Falha ao reiniciar: ${e.message} | `src/components/admin/connections/TopQueriesPanel.tsx` |
| useCredentialsSource must be used inside CredentialsSourceFilterProvider | `src/components/admin/connections/useCredentialsSource.ts` |
| Informe o tipo da entidade (nome da tabela). | `src/components/admin/saude-operacional/VersoesTab.tsx` |
| O ID da entidade precisa ser um UUID válido. | `src/components/admin/saude-operacional/VersoesTab.tsx` |
|          >           <AlertTriangle className= | `src/components/admin/saude-operacional/comum.tsx` |
|  className= | `src/components/admin/seguranca/BloqueioPaisPanel.tsx` |
|  className= | `src/components/admin/seguranca/ConsultaEmailCard.tsx` |
|  className= | `src/components/admin/seguranca/FalhasDeLoginPanel.tsx` |
|  className= | `src/components/admin/seguranca/SimuladorRateLimitCard.tsx` |
| ; import { Badge } from  | `src/components/admin/seguranca/VisitantesPanel.tsx` |
| Nenhum dado disponível para exportação | `src/components/analytics/ABCAnalysis.tsx` |
| Preencha todos os campos | `src/components/analytics/ObjectionsLibrary.tsx` |
|                  className= | `src/components/assistant/PersonalAssistantDrawer.tsx` |
| Erro de voz | `src/components/assistant/SalesAssistantChat.tsx` |
|        aria-live= | `src/components/auth/IdleWarningBanner.tsx` |
|  className= | `src/components/cadences/CadenceAbAssignmentsPanel.tsx` |
| Ações automáticas exigem template preenchido | `src/components/cadences/CadenceStepRow.tsx` |
| Título deve ter pelo menos 3 caracteres | `src/components/cadences/CadenceStepRow.tsx` |
| Erro ao carregar regras de contato: ${error.message} | `src/components/cadences/ContactRulesDialog.tsx` |
| Erro: ${e instanceof Error ? e.message : String(e)} | `src/components/cadences/ContactRulesDialog.tsx` |
| Usuário não autenticado | `src/components/cadences/ContactRulesDialog.tsx` |
| Vendedor não encontrado | `src/components/cadences/ContactRulesDialog.tsx` |
| Corrija os erros nas etapas | `src/components/cadences/CreateCadenceDialog.tsx` |
| Corrija os erros nas novas etapas | `src/components/cadences/EditCadenceDialog.tsx` |
| Cadência e nome são obrigatórios | `src/components/cadences/EnrollmentRulesDialog.tsx` |
| Erro ao executar auto-enrollment | `src/components/cadences/EnrollmentRulesDialog.tsx` |
| , {       body: { task_id: taskId },     });     const aviso = avisoDoAlerta(error ? null : data?.data);     if (aviso) toast(aviso);     if (error) log.error( | `src/components/cadences/TodaysCadenceTasks.tsx` |
| Não foi possível identificar o vendedor responsável. | `src/components/clients/Client360HealthNbaSection.tsx` |
|  className= | `src/components/clients/ClientLeadScoreCard.tsx` |
| Erro ao aceitar lead | `src/components/closer/CloserHandoffs.tsx` |
| Escolha a métrica. | `src/components/coaching/config/BenchmarksPanel.tsx` |
| Já existe benchmark para essa métrica; edite o existente. | `src/components/coaching/config/BenchmarksPanel.tsx` |
|  className= | `src/components/comercial/FilaDeExcecoesDeFrete.tsx` |
|  className= | `src/components/comercial/HistoricoDaExcecao.tsx` |
| Erro ao cancelar batalha | `src/components/competitive/BattleArena.tsx` |
| Erro ao atualizar batalha | `src/components/competitive/CreateBattleDialog.tsx` |
| Erro ao iniciar batalha | `src/components/competitive/CreateBattleDialog.tsx` |
| Selecione pelo menos 2 gladiadores | `src/components/competitive/CreateBattleDialog.tsx` |
| Selecione uma data de encerramento | `src/components/competitive/CreateBattleDialog.tsx` |
| Usuário não identificado | `src/components/competitive/CreateBattleDialog.tsx` |
|  className= | `src/components/competitive/GamifiedProfile.tsx` |
| Não foi possível apagar a liga | `src/components/competitive/GerenciarLigas.tsx` |
| Não foi possível salvar a liga | `src/components/competitive/GerenciarLigas.tsx` |
| Não foi possível apagar o prêmio | `src/components/competitive/GerenciarPremios.tsx` |
| Não foi possível salvar o prêmio | `src/components/competitive/GerenciarPremios.tsx` |
| Não foi possível entrar na liga | `src/components/competitive/LeagueSystem.tsx` |
| Erro ao criar aposta | `src/components/competitive/PerformanceBets.tsx` |
| No salesperson | `src/components/competitive/PerformanceBets.tsx` |
| Erro ao girar a roda | `src/components/competitive/PrizeWheel.tsx` |
|  className= | `src/components/competitive/ProgressiveGoals.tsx` |
|  className= | `src/components/competitive/RankNotifications.tsx` |
| Erro ao criar torneio | `src/components/competitive/TournamentBrackets.tsx` |
| Erro ao enviar kudos | `src/components/competitive/WallOfFame.tsx` |
| Erro ao enviar feedback. | `src/components/conversational/CallFeedbackForm.tsx` |
| Por favor, adicione um comentário. | `src/components/conversational/CallFeedbackForm.tsx` |
| Arquivo excede 50MB | `src/components/conversational/CallRecordingUploader.tsx` |
| Formato não suportado. Use MP3, WAV, WEBM, OGG ou M4A. | `src/components/conversational/CallRecordingUploader.tsx` |
| Não foi possível copiar | `src/components/conversational/CallTriggerSuggestions.tsx` |
|              className= | `src/components/conversational/LiveIntelligenceFeed.tsx` |
|              className= | `src/components/customer-success/CustomerHealthV2Panel.tsx` |
| ${provider}: ${partes.join( | `src/components/customer-success/HelpdeskConnectorPanel.tsx` |
| Falha em ${provider}: ${err instanceof Error ? err.message :  | `src/components/customer-success/HelpdeskConnectorPanel.tsx` |
| Falha: ${err instanceof Error ? err.message :  | `src/components/customer-success/HelpdeskConnectorPanel.tsx` |
|  className= | `src/components/customer-success/ProductUsageEventsPanel.tsx` |
| Falha: ${err instanceof Error ? err.message :  | `src/components/customer-success/SurveyTriggerDialog.tsx` |
| Informe o email do contato | `src/components/customer-success/SurveyTriggerDialog.tsx` |
| Intervalo inválido | `src/components/customer-success/cs360HubUtils.ts` |
|                    >                     <X className= | `src/components/dashboard/AlertsPanel.tsx` |
| Erro ao limpar histórico | `src/components/dashboard/FuturisticSpeedometerDashboard.tsx` |
| Erro ao salvar configurações | `src/components/dashboard/FuturisticSpeedometerDashboard.tsx` |
| Erro ao carregar logs de integração | `src/components/dashboard/IntegrationStatusPanel.tsx` |
| logs_indisponiveis | `src/components/dashboard/IntegrationStatusPanel.tsx` |
| >         <CardContent className= | `src/components/deal-workspace/DealWorkspacePanel.tsx` |
| >         <CardContent className= | `src/components/deal-workspace/DealWorkspaceSelector.tsx` |
|          className= | `src/components/deal-workspace/EstadoDaConsulta.tsx` |
| Erro ao executar simulação | `src/components/debug/WebhookSimulationPanel.tsx` |
| Número de telefone ausente | `src/components/dialer/ClickToCallButton.tsx` |
| Twilio não configurado | `src/components/dialer/ClickToCallButton.tsx` |
| ; import {   Select,   SelectContent,   SelectItem,   SelectTrigger,   SelectValue, } from  | `src/components/engagement/EmailScore/EngagementScoreTrendCard.tsx` |
|  className= | `src/components/experiments/RegistroDeDecisoesCard.tsx` |
| Preencha todos os campos obrigatórios | `src/components/gamification/CreateChallengeDialog.tsx` |
| Erro ao gerar desafios | `src/components/gamification/DailyChallengesCard.tsx` |
|        aria-live= | `src/components/layout/ProductionDbWarningBanner.tsx` |
| Erro na extração de dados. | `src/components/lead-scoring/LeadNeuralDossier.tsx` |
| ;  import { LeadNeuralDossier } from  | `src/components/lead-scoring/LeadScoringDashboard.tsx` |
| Erro ao gerar relatório CSV. | `src/components/lead-scoring/LeadScoringDashboard.tsx` |
|  \|\| n.metadata?.is_competition_alert;    return (     <div       className={cn(          | `src/components/notifications/NotificationCenter.tsx` |
| Erro ao enviar:  | `src/components/notifications/NotificationPreferenceCard.tsx` |
|  className= | `src/components/orders/AlteracaoPedidoCard.tsx` |
|  className= | `src/components/orders/CancelamentoPedidoCard.tsx` |
|  className= | `src/components/orders/DadosDosSetoresCard.tsx` |
|  className= | `src/components/orders/DadosDosSetoresForm.tsx` |
|  className= | `src/components/orders/DirecaoCard.tsx` |
|  className= | `src/components/orders/EnvioParcialCard.tsx` |
|  className= | `src/components/orders/EtapasDoPedidoCard.tsx` |
|  className= | `src/components/orders/PedirExcecaoComercial.tsx` |
|  className= | `src/components/orders/QuemGrava.tsx` |
| High Render Latency | `src/components/performance/PerformanceMonitor.tsx` |
| Performance Drop Detected | `src/components/performance/PerformanceMonitor.tsx` |
| Créditos de IA esgotados. | `src/components/pipeline/AtRiskDealsPanel.tsx` |
| Erro ao analisar deal | `src/components/pipeline/AtRiskDealsPanel.tsx` |
| Limite de requisições atingido. Tente novamente em alguns minutos. | `src/components/pipeline/AtRiskDealsPanel.tsx` |
|  className= | `src/components/pipeline/InactivityPanel.tsx` |
| Erro ao encaminhar lead | `src/components/pipeline/QuickActionsMenu.tsx` |
| Erro ao executar macro | `src/components/pipeline/QuickActionsMenu.tsx` |
|  className= | `src/components/pipeline/VendedorDaVendaDialog.tsx` |
| NAO_GRAVOU | `src/components/pipeline/VendedorDaVendaDialog.tsx` |
| >             Não foi possível carregar a receita ganha dos últimos {SCENARIO_BASELINE_DAYS}{ | `src/components/predictive/PredictiveScenarioPlanner.tsx` |
|  className= | `src/components/pricing/CompetitorPriceEntryDialog.tsx` |
|  className= | `src/components/products/ProductStockHistoryDialog.tsx` |
|  className= | `src/components/quotes/CadenciaDoOrcamento.tsx` |
| Falha ao enviar orçamento: ${e instanceof Error ? e.message :  | `src/components/quotes/QuoteCard.tsx` |
| Orçamento enviado${destino}, mas SEM o PDF anexado. Gere o PDF novamente ou envie o arquivo manualmente. | `src/components/quotes/QuoteCard.tsx` |
| Orçamento não enviado — ${res?.motivo \|\| detail \|\|  | `src/components/quotes/QuoteCard.tsx` |
| Link do PDF inválido nesta cotação | `src/components/quotes/QuoteDetailDialog.tsx` |
| Sem acesso ao PDF desta cotação | `src/components/quotes/QuoteDetailDialog.tsx` |
| >                 {erroArquivo}               </p>             )}           </div>           <div className= | `src/components/quotes/RegistrarAprovacaoDialog.tsx` |
|              >               <motion.div                 aria-hidden                 className= | `src/components/race/LeaderTakeoverCelebration.tsx` |
|                  >                   <motion.div                     aria-hidden                     className= | `src/components/race/OvertakeHighlight.tsx` |
|  className= | `src/components/race/RacePanelErrorBoundary.tsx` |
| Cópia para clipboard não suportada neste navegador. | `src/components/race/SeasonRecapCard.tsx` |
| Não foi possível adicionar o carro | `src/components/race/admin/EscuderiasAdmin.tsx` |
| Não foi possível apagar a escuderia | `src/components/race/admin/EscuderiasAdmin.tsx` |
| Não foi possível remover o carro | `src/components/race/admin/EscuderiasAdmin.tsx` |
| Não foi possível salvar a escuderia | `src/components/race/admin/EscuderiasAdmin.tsx` |
| Erro: ${e instanceof Error ? e.message :  | `src/components/race/admin/SeasonRulesPanel.tsx` |
| Falha ao enviar | `src/components/ranking/SendRankingNotificationsButton.tsx` |
|              className= | `src/components/reporting/CohortAnalysesPanel.tsx` |
|          className= | `src/components/reporting/CohortAnalysesPanel.tsx` |
| Informe pelo menos uma origem permitida — o token não entrega dados sem ela | `src/components/reporting/EmbedTokenManagerDialog.tsx` |
| Nome obrigatório | `src/components/reporting/ReportBuilder.tsx` |
| Selecione ao menos uma coluna | `src/components/reporting/ReportBuilder.tsx` |
| Escolha o relatório. | `src/components/reporting/ReportLinksPanel.tsx` |
| Não foi possível copiar o link | `src/components/reporting/ReportLinksPanel.tsx` |
| Email inválido | `src/components/reporting/ScheduledReportFormDialog.tsx` |
| Email já adicionado | `src/components/reporting/ScheduledReportFormDialog.tsx` |
| Não foi possível gerar link | `src/components/reporting/ScheduledReportRunsDrawer.tsx` |
| Erro ao salvar configurações | `src/components/reports/EmailReportConfig.tsx` |
| Informe um email | `src/components/reports/EmailReportConfig.tsx` |
| Usuário não autenticado | `src/components/reports/EmailReportConfig.tsx` |
| >         <h3 className= | `src/components/reports/sales/SalesMonthlySeriesChart.tsx` |
| Forecast ainda não calculado | `src/components/revenue-intelligence/ForecastNarrative.tsx` |
| Resposta vazia da IA | `src/components/revenue-intelligence/ForecastNarrative.tsx` |
| Cliente sem e-mail cadastrado. | `src/components/sales/AIEmailDialog.tsx` |
| Cliente sem vínculo cadastrado. | `src/components/sales/AIEmailDialog.tsx` |
| Erro ao gerar e-mail com IA | `src/components/sales/AIEmailDialog.tsx` |
| Falha ao enviar e-mail | `src/components/sales/AIEmailDialog.tsx` |
| Erro ao carregar templates | `src/components/sales/cadence/CadenceAlertConfig.tsx` |
| Erro ao excluir | `src/components/sales/cadence/CadenceAlertConfig.tsx` |
| Erro ao salvar:  | `src/components/sales/cadence/CadenceAlertConfig.tsx` |
| Nome e conteúdo são obrigatórios | `src/components/sales/cadence/CadenceAlertConfig.tsx` |
| Preencha todos os campos obrigatórios | `src/components/sales/cadence/CadenceFunnelConfig.tsx` |
| Erro ao carregar regras | `src/components/sales/cadence/CadenceOutcomeConfig.tsx` |
| Erro ao carregar templates de alerta | `src/components/sales/cadence/CadenceOutcomeConfig.tsx` |
| Erro ao excluir | `src/components/sales/cadence/CadenceOutcomeConfig.tsx` |
| Erro:  | `src/components/sales/cadence/CadenceOutcomeConfig.tsx` |
| Erro ao processar evento no banco | `src/components/sales/cadence/CadenceSimulationDialog.tsx` |
| Selecione um lead para a simulação | `src/components/sales/cadence/CadenceSimulationDialog.tsx` |
|  className= | `src/components/sales/cadence/CadenceTemplateManager.tsx` |
| Por favor, preencha o nome e o conteúdo do template. | `src/components/sales/cadence/CadenceTemplateManager.tsx` |
| Seu usuário não está vinculado a um vendedor. | `src/components/sales/cadence/CadenceTemplateManager.tsx` |
| ; import { Clock, ShieldAlert, Zap, Save, Loader2 } from  | `src/components/sales/cadence/ContactFrequencyRules.tsx` |
| Erro ao salvar regras de frequência: ${e instanceof Error ? e.message : String(e)} | `src/components/sales/cadence/ContactFrequencyRules.tsx` |
| Erro ao salvar qualificação:  | `src/components/sdr/MQLQualificationForm.tsx` |
| … +990 linhas — lista completa em `context.json` | |

## J. Controle de acesso no código (checagens de perfil/permissão)

| Valor comparado | Arquivo |
|---|---|
| `selectedRole` | `src/components/analytics/PerformanceComparison.tsx` |
| `user` | `src/components/assistant/MessageBubble.tsx` |
| `user` | `src/components/assistant/PersonalAssistantDrawer.tsx` |
| `assistant` | `src/components/assistant/SalesAssistantChat.tsx` |
| `dev` | `src/components/auth/DevOnly.tsx` |
| `role` | `src/components/auth/ProtectedRoute.tsx` |
| `sdr` | `src/components/closer/SDRHandoffContext.tsx` |
| `closer` | `src/components/dashboard/DashboardHeader.tsx` |
| `hybrid` | `src/components/dashboard/DashboardHeader.tsx` |
| `sdr` | `src/components/dashboard/DashboardHeader.tsx` |
| `champion` | `src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx` |
| `economic` | `src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx` |
| `technical` | `src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx` |
| `role` | `src/components/deal-intelligence/committee/RoleCoverageMatrix.tsx` |
| `blocker` | `src/components/deal-intelligence/committee/saudeDoRelacionamento.ts` |
| `champion` | `src/components/deal-intelligence/committee/saudeDoRelacionamento.ts` |
| `admin` | `src/components/mobile/MobileDrawer.tsx` |
| `manager` | `src/components/mobile/MobileDrawer.tsx` |
| `admin` | `src/components/organisms/AppSidebar.tsx` |
| `manager` | `src/components/organisms/AppSidebar.tsx` |
| `closer` | `src/components/pipeline/QuickActionsMenu.tsx` |
| `hybrid` | `src/components/pipeline/QuickActionsMenu.tsx` |
| `closer` | `src/components/portfolio/AssignClientDialog.tsx` |
| `hybrid` | `src/components/portfolio/AssignClientDialog.tsx` |
| `sdr` | `src/components/roi/ROIRankingList.tsx` |
| `closer` | `src/components/sales/CreateSaleDialog.tsx` |
| `hybrid` | `src/components/sales/CreateSaleDialog.tsx` |
| `sdr` | `src/components/sales/CreateSaleDialog.tsx` |
| `closer` | `src/components/sdr/MQLQualificationForm.tsx` |
| `hybrid` | `src/components/sdr/MQLQualificationForm.tsx` |
| `denied` | `src/components/security/PushNotificationSettings.tsx` |
| `denied` | `src/components/settings/BrowserPushSettings.tsx` |
| `granted` | `src/components/settings/BrowserPushSettings.tsx` |
| `admin` | `src/components/settings/PermissionMatrix.tsx` |
| `permissionId` | `src/components/settings/PermissionMatrix.tsx` |
| `role` | `src/components/settings/PermissionMatrix.tsx` |
| `hybrid` | `src/components/teams/CreateTeamDialog.tsx` |
| `sdr` | `src/components/teams/CreateTeamDialog.tsx` |
| `hybrid` | `src/components/teams/EditTeamDialog.tsx` |
| `sdr` | `src/components/teams/EditTeamDialog.tsx` |
| `closer` | `src/components/vendedores/RankingGridItem.tsx` |
| `sdr` | `src/components/vendedores/RankingGridItem.tsx` |
| `default` | `src/hooks/useCelebration.ts` |
| `closer` | `src/hooks/useLeadAssignment.ts` |
| `admin` | `src/hooks/usePermissions.ts` |
| `manager` | `src/hooks/usePermissions.ts` |
| `permission` | `src/hooks/usePermissions.ts` |
| `granted` | `src/hooks/usePushNotifications.ts` |
| `granted` | `src/hooks/usePushPreferences.ts` |
| `default` | `src/hooks/useSDRAlertNotifications.ts` |
| `admin` | `src/hooks/useUserRoles.ts` |
| `closer` | `src/hooks/useUserRoles.ts` |
| `coordenador_comercial` | `src/hooks/useUserRoles.ts` |
| `coordenador_financeiro` | `src/hooks/useUserRoles.ts` |
| `hybrid` | `src/hooks/useUserRoles.ts` |
| `manager` | `src/hooks/useUserRoles.ts` |
| `role` | `src/hooks/useUserRoles.ts` |
| `sdr` | `src/hooks/useUserRoles.ts` |
| `closer` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `sdr` | `src/hooks/dashboard/useDashboardKPIsPeriod.ts` |
| `closer` | `src/hooks/dashboard/useDashboardRedirect.ts` |
| `hybrid` | `src/hooks/dashboard/useDashboardRedirect.ts` |
| `sdr` | `src/hooks/dashboard/useDashboardRedirect.ts` |
| `default` | `src/hooks/sales/useSalesRealtime.ts` |
| `blocker` | `src/lib/pipeline/comiteDeCompra.ts` |
| `decision_maker` | `src/lib/pipeline/comiteDeCompra.ts` |
| `economic_buyer` | `src/lib/pipeline/comiteDeCompra.ts` |
| `null` | `src/pages/FeatureFlagsAdmin.tsx` |
| `sdr` | `src/pages/Index.tsx` |
| `admin` | `src/pages/Metas.tsx` |
| `manager` | `src/pages/Metas.tsx` |
| `user` | `src/pages/MeuAssistente.tsx` |
| `closer` | `src/pages/Portfolio.tsx` |
| `hybrid` | `src/pages/Portfolio.tsx` |
| `authenticated` | `supabase/functions/_shared/auth-client.ts` |
| `champion` | `supabase/functions/account-engagement-aggregator/index.ts` |
| `decision_maker` | `supabase/functions/account-engagement-aggregator/index.ts` |
| `salesperson` | `supabase/functions/admin-invite-user/index.ts` |
| `blocker` | `supabase/functions/calculate-committee-coverage/index.ts` |
| `string` | `supabase/functions/nlq-query/index.ts` |
| `null` | `supabase/functions/ranking-api/index.ts` |
| `sdr` | `supabase/functions/ranking-api/index.ts` |
| `assistant` | `supabase/functions/sales-assistant-chat/index.ts` |
| `closer` | `supabase/functions/sales-assistant-chat/index.ts` |
| `sdr` | `supabase/functions/sales-assistant-chat/index.ts` |
| `user` | `supabase/functions/sales-assistant-chat/index.ts` |
| `create` | `supabase/migrations/20251228000002_advanced_permissions.sql` |
| `admin` | `supabase/migrations/20260417193322_744fd297-7c0e-4c6d-8ce7-79fb68e00dca.sql` |
| `manager` | `supabase/migrations/20260417193322_744fd297-7c0e-4c6d-8ce7-79fb68e00dca.sql` |
| `admin` | `supabase/migrations/20260417195120_e6042ca1-c9ed-4411-ad92-08f88fff9a24.sql` |
| `manager` | `supabase/migrations/20260417195120_e6042ca1-c9ed-4411-ad92-08f88fff9a24.sql` |
| `admin` | `supabase/migrations/20260708125556_bff05f17-7b7e-4b33-a72e-b37ea1147c87.sql` |
| `admin` | `supabase/migrations/20260708125950_37e29cae-9643-4f28-8d79-8e53d534207c.sql` |
| `admin` | `supabase/migrations/20260708131452_51c83881-2872-405e-b486-a81d212174e6.sql` |
| `admin` | `supabase/migrations/20260708132809_4962962a-5310-4b63-9686-b7952f4b3ce3.sql` |
| `admin` | `supabase/migrations/20260708132928_792c1922-0e95-43a9-a639-0e0a6ea7897b.sql` |
| `admin` | `supabase/migrations/20260708133041_2f01ba16-b10f-4769-87d3-bff881b9ac57.sql` |
| `admin` | `supabase/migrations/20260708133313_898cab6d-d606-4161-8094-150091e9e683.sql` |
| `admin` | `supabase/migrations/20260710142058_6b19ba08-4a71-42a5-8e9e-b029b6f72f4d.sql` |
| `admin` | `supabase/migrations/20260710142606_502f6e24-0b43-463f-9cc3-202ff44796a6.sql` |
| `admin` | `supabase/migrations/20260711151406_fd14194a-1b24-422f-bd8a-c274b1fe60e6.sql` |
| `admin` | `supabase/migrations/20260712232718_6cfc1884-5c14-4d44-b3b3-ba91edde064a.sql` |
| `admin` | `supabase/migrations/20261027120000_sales_status_canonizacao_rpcs.sql` |
| `manager` | `supabase/migrations/20261027120000_sales_status_canonizacao_rpcs.sql` |
| `admin` | `supabase/migrations/20261027210000_r3_db_kpis_fixes.sql` |
| `manager` | `supabase/migrations/20261027210000_r3_db_kpis_fixes.sql` |
| `admin` | `supabase/migrations/20261208450000_quote_to_sale_audit_failure_visivel.sql` |
| `admin` | `supabase/migrations/20261214100000_venda_de_orcamento_nasce_com_territorio.sql` |
| `admin` | `supabase/migrations/20261219360000_gera_segredo_webhook_winloss_no_servidor.sql` |
| `admin` | `supabase/migrations/20270344000000_conversao_confirma_pedido_do_gifts.sql` |
| `admin` | `supabase/migrations/20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql` |
| `manager` | `supabase/migrations/20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql` |
| `admin` | `supabase/migrations/20270350000000_administrador_corrige_marca_de_teste.sql` |
| `admin` | `supabase/migrations/20270409000000_venda_de_orcamento_nasce_com_categoria.sql` |
| `admin` | `supabase/migrations/20270419000000_e263_carteira_do_singu.sql` |
| `admin` | `supabase/migrations/20270433010000_pedido_minimo_so_a_coordenacao_decide.sql` |
| `admin` | `supabase/volta/20270409000000_venda_de_orcamento_nasce_com_categoria.volta.sql` |
| `admin` | `supabase/volta/20270419000000_e263_carteira_do_singu.volta.sql` |
| `admin` | `supabase/volta/20270433010000_pedido_minimo_so_a_coordenacao_decide.volta.sql` |

## K. Testes como especificação (5377 testes em 730 arquivos — nomes completos em `context.json`)

| Arquivo | Testes | Exemplos do que o sistema DEVE fazer |
|---|---|---|
| `supabase/functions/_shared/promo-tarefas/contrato.test.ts` | 75 | o registro tem os 98 contratos da espinha e dos acrescimos · cada contrato diz quem e o dono e para quem vai · tipo ou versao sem contrato registrado levanta erro (nunca passa calado) · pedido.criado com todos os ids e aprovado … |
| `tests/e2e/pages-reports-hubs.spec.ts` | 61 | Dashboard — Visão Geral · carrega sem crash · title da página correto · Relatórios … |
| `tests/e2e/pages-admin-config.spec.ts` | 54 | Configurações — System Core · carrega heading  · title da página correto · mostra tabs de configuração … |
| `src/lib/sentryPrivacidade.test.ts` | 49 | mascararTexto · troca e-mail, CPF, telefone e token por marcadores · esconde o valor da chave em erro do Postgres, qualquer que seja a coluna · bateria de cenários: dado de pessoa nunca passa … |
| `tests/e2e/pages-bi-analytics.spec.ts` | 45 | BI Vendedor · carrega heading  · title da página correto · BI SDR … |
| `src/hooks/reports/salesReportHelpers.test.ts` | 44 | salesReportHelpers.buildKpis · agrega apenas vendas ganhas (completed/won/closed) na receita · devolve zeros num array vazio · trata amount nulo como zero … |
| `src/lib/mergeTags.test.ts` | 39 | applyMergeTags · substitui tags de cliente · faz fallback para sale.client_name se client.name ausente · mostra placeholder [x] quando ausente … |
| `src/lib/ops/saudeOperacional.test.ts` | 39 | piorSeveridade · devolve a pior severidade e ok quando vazio · resumirFalhasCron · 3 falhas do mesmo job em 24h = crítico … |
| `src/pages/admin/AdminSaudeOperacionalPage.test.tsx` | 35 | AdminSaudeOperacionalPage · Falhas de cron · marca como crítico o job com 3 falhas em 24h e mostra a última execução com o nome do job · mostra o estado vazio sem falhas … |
| `tests/e2e/pages-customer-success.spec.ts` | 31 | Customer Success Hub · carrega página sem crash · title da página correto · NPS & Satisfação … |
| `supabase/functions/_shared/promo-tarefas/horasUteis.test.ts` | 30 | somarDiasUteis / subtrairDiasUteis: fim de semana não conta: sexta + 1 = segunda; sábado + 1 = segunda · somarDiasUteis / subtrairDiasUteis: feriado no meio da semana é pulado · somarDiasUteis / subtrairDiasUteis: feriado na sexta + na segunda: quinta + 1 = terça · somarDiasUteis / subtrairDiasUteis: virada de ano: 31/12 + 1 = 02/01 com 01/01 feriado … |
| `src/lib/revenueForecast/forecastEngine.test.ts` | 28 | computeRevenueForecast · produz horizonte solicitado · respeita bounds do horizonte (1-24) · usa defaults quando opts não fornecido (cobre horizon ?? 3 e simulations ?? 1000) … |
| `supabase/functions/_shared/promo-tarefas/contrato.endpoints.test.ts` | 28 | tarefas-api válido: listar e atualizar passam, com resposta de forma fixa · tarefas-api válido: desde_seq ausente, negativo ou texto vira 0 (como sempre foi) · tarefas-api válido: chave fora do contrato é descartada, não recusada · tarefas-api: acao ausente, null, tipo errado, vazia ou desconhecida → 422 acao_desconhecida … |
| `scripts/check-migrations.test.mjs` | 27 | não acusa DELETE FROM com WHERE · acusa DELETE FROM sem WHERE · acusa TRUNCATE · acusa TRUNCATE ... CASCADE … |
| `tests/e2e/pages-automation-ai.spec.ts` | 26 | Automation Builder · carrega heading  · title da página correto · mostra botão Novo Workflow … |
| `src/hooks/abm/useAccounts.test.tsx` | 25 | useCreateAccount · vendedor: grava owner_id = vendedor logado (exigido pela RLS de accounts) · admin/gestor sem vendedor vinculado: segue com owner_id null · owner_id vindo no payload é respeitado, sem consultar o vendedor logado … |
| `supabase/functions/_shared/promo-tarefas/envelope.test.ts` | 25 | lerChaves: vazio nao devolve chave nenhuma (fail-closed) · lerChaves: formato v1 (texto e virgula) continua valendo · lerChaves: JSON com nomes · lerChaves: JSON por sistema vira sistema.nome … |
| `src/components/conversational/coaching/coachingConfig.test.ts` | 24 | validarPesos · aceita soma 100 das ativas e ignora as inativas · recusa soma diferente de 100 e diz quanto somou · recusa peso fracionado ou negativo … |
| `src/lib/staleAssetRecovery.test.ts` | 24 | isRecoverableAssetError · recognizes failed dynamic import pattern · recognizes importing module script failed · recognizes loading chunk errors … |
| `src/lib/validators/brDocuments.test.ts` | 24 | isValidCPF · aceita CPF válido: %s · rejeita CPF com dígito verificador errado: %s · rejeita CPF com tamanho ou conteúdo inválido: %s … |
| `tests/e2e/pages-gamification.spec.ts` | 23 | Ranking Competitivo — Circuito de Vencedores · carrega heading · title da página correto · mostra tabs de ranking … |
| `scripts/codemod-typography.test.mjs` | 22 | sem --write: só simula · h1 com tamanho+peso vira o token · classes de layout e cor são mantidas · variantes com prefixo (md:, hover:, !) ficam INTEIRAS — antes sobrava  … |
| `src/components/gamification/decidirCelebracao.test.ts` | 22 | decidirLevelUp · celebra quando o nivel realmente sobe · NAO celebra quando ganha XP sem trocar de nivel · NAO celebra quando falta o XP antigo — o caso do REPLICA IDENTITY default … |
| `src/lib/markupHelpers.test.ts` | 22 | markupHelpers · computeMarkupPct · calcula markup positivo · retorna 0 quando amount = custo … |
| `src/lib/gamification.test.ts` | 21 | getLevelFromXP · retorna nível 1 para XP 0 · retorna nível correto no limiar inferior · progressPercent aumenta dentro do nível … |
| `src/routes/routeAccess.test.ts` | 21 | routeAccess — paridade com o roteador · lista de rotas exclusivas de admin bate com os wrappers <Admin> · lista de rotas de gestor bate com os wrappers <Manager> · nenhuma rota aparece nas duas listas … |
| `src/components/pipeline/motivoDePerda.test.ts` | 20 | vocabulario · e exatamente a lista do dono, nesta ordem · todo motivo antigo aponta para um motivo da lista nova · motivoCanonico (dados antigos no relatorio) … |
| `src/components/reporting/reportSchedulePure.test.ts` | 20 | calcularProximaExecucao · diário: hoje se o horário ainda não passou, senão amanhã (fuso SP) · exatamente na hora já passou: vai para o próximo ciclo · semanal: próximo dia da semana; mesmo dia com hora passada pula 7 dias … |
| `src/hooks/security/useAdminSeguranca.test.tsx` | 20 | useFalhasDeLogin · agrupa falhas recentes por e-mail e aplica a política · devolve lista vazia sem tentativas · expõe o erro de leitura … |
| `supabase/functions/_shared/promo-tarefas/chaveNegocio.test.ts` | 20 | todo formato declarado no registro é legível por este módulo · os 4 formatos do plano estão declarados nos tipos certos · formato mal escrito é recusado, não compilado em silêncio · {ciclo} e {k} só aceitam número; {id} aceita uuid e código … |
| `tests/e2e/pages-critical-routes.spec.ts` | 20 | Dashboard SDR · carrega heading · title da página correto · Dashboard Closer … |
| `scripts/db-audit/gen-migration-probes.test.mjs` | 19 | ALTER TABLE com vários ADD em uma linha carrega a tabela em todos · ALTER TABLE IF EXISTS não captura  · ALTER TABLE IF EXISTS com , ADD encadeado resolve a tabela certa · DROP CONSTRAINT + ADD CONSTRAINT na mesma statement resolve a tabela … |
| `src/components/analytics/insightsDeDesempenho.test.ts` | 19 | variacao · devolve null quando nao ha base anterior · arredonda o percentual · formatarVariacao … |
| `src/hooks/email/failedDraftsHelpers.test.ts` | 19 | isPermanentError · não classifica ausência de erro como permanente · marca  · mantém  … |
| `src/hooks/email/recoveryRateHelpers.test.ts` | 19 | failureTypeLabel · traduz códigos conhecidos · devolve o código bruto quando desconhecido · isPermanentFailureType … |
| `src/lib/csv.test.ts` | 19 | parseCsvText · mantém campo entre aspas com vírgula na coluna certa · preserva campo vazio como string vazia · linha com colunas a menos não desloca as seguintes … |
| `src/lib/csvImportParser.test.ts` | 19 | parseImportCsv (etapa 129 / A-129) · mantem as colunas quando o campo entre aspas contem o delimitador · detecta  · ignora BOM, linhas vazias e espacos no cabecalho … |
| `src/lib/pricing/regrasDePreco.test.ts` | 19 | escolherEscalonamento · sem quantidade suficiente, nenhuma regra · pega o maior degrau global atingido · regra do produto ganha da global quando elegível … |
| `src/services/salesService.test.ts` | 19 | salesService.getSales · mapeia rows do Supabase para o formato do domínio · faz fallback para client_name/product_name quando joins vêm nulos · sanitiza o searchTerm (remove vírgulas/parênteses) e chama .or() … |
| `src/components/admin/filasTravadas.test.ts` | 18 | severidadeDaLinha · dead e a pior: o sistema desistiu · pending com nova tentativa vencida esta atrasada, nao esperando · pending com nova tentativa no futuro e fila normal … |
| `src/components/competitive/ligaForm.test.ts` | 18 | tiersLivres · lista os níveis sem liga · ao editar, o nível da própria liga continua livre · sem ligas, todos os cinco níveis estão livres … |
| `src/components/competitive/premioForm.test.ts` | 18 | validarPremio · aceita e normaliza · exige nome e recusa repetido, exceto o próprio · recusa valor fora do limite: %s =  … |
| `src/components/conversational/intentHelpers.test.ts` | 18 | derivarIntents — intents a partir do banco, sem instante inventado · sem fonte nenhuma devolve lista vazia · objecao entra sem instante, porque objections_summary nao tem timestamp · categoria diferente de preço vira followup … |
| `src/lib/workflows/nos.test.ts` | 18 | vocabulário front × edge · oferece exatamente as ações que o executor suporta · oferece estágios de venda reais · tipoDoNo … |
| `tests/e2e/pages-crm-core.spec.ts` | 18 | Vendas — Deals Pipeline · carrega heading e filtros · title da página correto · Clientes — Client Hub … |
| `src/hooks/useWeeklyComparison.test.ts` | 17 | primeiroErroDeConsulta · devolve null quando nenhuma consulta falhou · devolve o primeiro erro encontrado · devolve null com a lista vazia … |
| `src/lib/orderTracking/stages.test.ts` | 17 | stages catálogo · OPERATIONAL_STAGES tem 8 estágios com order 1-8 · FINANCIAL_STAGES tem 4 estágios · POST_SALE_STAGES tem 3 estágios … |
| `src/components/reporting/funnelReportHelpers.test.ts` | 16 | funnelReportHelpers.computeStageDeltas · calcula delta absoluto, percentual, valor e conversão por estágio · trata previous ausente como zero (novo estágio ganha 100%) · retorna 0% quando previous é 0 e current também … |
| `src/hooks/assistant/usePersonalAssistantHelpers.test.ts` | 16 | parseSSELine · extrai delta.content de linha data: · retorna string vazia para [DONE] · retorna string vazia para linha sem prefixo data: … |
| `src/hooks/dashboard/velocidadeDoFunil.test.ts` | 16 | diasNaEtapa · mede a passagem fechada pela diferença entre entrada e saída · conta até agora quando o negócio ainda não saiu da etapa · descarta a linha sem data de entrada … |
| `src/lib/pipeline/calibracaoDeProbabilidade.test.ts` | 16 | classificarConfianca / classificarFlag · confiança sobe com a amostra · flag usa o limiar de 10 pontos · faixaDaProbabilidade … |
| `src/pages/objecoesCriticas.test.ts` | 16 | motivosDePerda · lista vazia sem perda no periodo · ignora perda sem motivo registrado · ordena por frequencia e calcula a fatia … |
| `supabase/functions/cron-failure-alerter/index.test.ts` | 16 | fn_cron_expected_interval → cada schedule mapeia para o intervalo correto · fn_cron_stalled_threshold → 5min job usa piso de 30min · fn_cron_stalled_threshold → 15min job usa 30min (2× intervalo) · fn_cron_stalled_threshold → 30min job usa 60min (2× intervalo) … |
| `src/hooks/useDealSLAs.test.ts` | 15 | statusesDeSla · nao gera prazo para negocio ganho nem perdido · marca estourado quando passou do prazo da etapa · marca atencao entre o prazo de escalonamento e o limite … |
| `src/lib/cadenciaHorasUteis.test.ts` | 15 | rotuloDoPrazo · mostra horas úteis quando o passo tem prazo em horas · mantém  · prioridadeOuPadrao … |
| `src/lib/clientImport.test.ts` | 15 | isValidEmail · aceita %s · recusa %s · importação de clientes (etapa 148) … |
| `src/lib/markupWeighted.test.ts` | 15 | weightedMarkupPct · pondera pela receita em vez de média aritmética dos percentuais · devolve null quando nenhuma linha tem valor ou custo utilizável · soma as duas vendas do mesmo vendedor como a receita dele pede … |
| `src/lib/zappWeb.test.ts` | 15 | normalizarTelefoneZapp · aceita celular com 11 dígitos e devolve com o 55 na frente · não duplica o 55 de quem já veio em E.164 · aceita fixo com 10 dígitos … |
| `src/lib/winloss/riskReasons.test.ts` | 15 | getReasonKindMeta · todos os códigos retornam meta com label + variant · STAGNATION_HIGH tem contribMax=50 e source=stagnation · COMPETITOR_PRESSURE tem source=competitor e variant=destructive … |
| `src/pages/winLossInsights.test.ts` | 15 | percentual · arredonda para inteiro · não divide por zero nem devolve NaN · destaque de ganho … |
| `src/test/quote-conversion-errors.test.ts` | 15 | parseConvertQuoteError · extrai código de  · devolve UNKNOWN para mensagens sem prefixo, vazias ou desconhecidas · tolera espaços em branco antes do prefixo … |
| `supabase/functions/notify-v4-quote-status/contrato-gifts.test.ts` | 15 | lista de eventos é a mesma do receptor do Gifts · status ${status} -> ${evento}, corpo aceito pelo CallbackSchema do Gifts · campos: external/crm id, occurred_at ISO com fuso e total_value · occurred_at é estável entre reenvios (chave de idempotência do Gifts) … |
| `src/components/clients/OrderDetailsDialog.test.tsx` | 14 | OrderDetailsDialog — exportar detalhes · exporta os campos que existem de verdade no pedido · nao promete comprovante: o rotulo diz o que o botao entrega · OrderDetailsDialog — historico de etapas … |
| `src/components/customer-success/RenewalsQbrPanels.test.tsx` | 14 | RenewalsPanel · mostra os estados vazio e erro · não mostra vazio enquanto carrega · cadastra uma renovação nova … |
| `src/components/pipeline/DealCard.test.tsx` | 14 | DealCard — sem dado inventado · não mostra comitê fictício, selo RevOps nem ações falsas · mostra a contagem real de stakeholders do deal · abre o WhatsApp com o telefone cadastrado do cliente … |
| `src/components/purchase-intelligence/resumoFinanceiro.test.ts` | 14 | chaveDoCliente · prefere o id · cai para o nome normalizado quando nao ha id · devolve null sem id e sem nome … |
| `src/components/sales/territorioDaVenda.test.ts` | 14 | sugerirTerritorio · casa pelo nome do produto · ignora acento, caixa e espaco em volta · cai para a categoria quando o produto nao casa … |
| `src/hooks/useQuoteApprovalEvidence.test.tsx` | 14 | useQuoteApprovalEvidences · lista as provas do orçamento · sem orçamento não consulta · useUploadQuoteApprovalEvidence … |
| `src/hooks/customer-success/useExpansionPlaybooks.test.tsx` | 14 | useExpansionPlaybooks · lê os playbooks cadastrados · useAccountTiers · devolve as faixas distintas das contas, ordenadas e sem vazio … |
| `src/hooks/security/useMinhaAtividadeSeguranca.test.tsx` | 14 | useMinhasSessoes · converte o INET em texto · não consulta sem usuário · expõe erro de leitura … |
| `src/hooks/voice/transcricaoNoServidor.test.ts` | 14 | base64DeBytes · codifica os bytes como base64 · formatoDeGravacaoSuportado · devolve o primeiro formato que o navegador aceita … |
| `src/lib/vendedorMetricas.test.ts` | 14 | calcularMetricasPainelVendedor · usa a taxa recebida por parametro, nao a do cadastro do vendedor · taxa zero nao gera comissao · so soma venda ganha no faturamento … |
| `src/lib/pipeline/qualificacaoMql.test.ts` | 14 | textoParaLista · separa por linha/vírgula, apara e remove duplicados sem diferenciar caixa · pontuarBant · conta as dimensões respondidas … |
| `src/lib/quotes/emailDeAprovacao.test.ts` | 14 | lerCabecalhosDoEml · extrai remetente, ids, assunto, data e autenticação do arquivo · arquivo sem cabeçalho útil devolve nulos, sem quebrar · decodifica RFC 2047 em base64 e quoted-printable … |
| `src/lib/security/ipGate.test.ts` | 14 | ipUtilizavel · aceita IPv4 preenchido · recusa vazio, desconhecido e nao-string · decidirBloqueioDeIp … |
| `src/lib/winloss/riskSeverity.test.ts` | 14 | deriveSeverity — matriz de severidade Win/Loss · classifica como critical apenas quando final≥80 E conf≥0.7 · classifica como high para final entre 65 e 79 (independente de conf) · classifica como medium para final entre 50 e 64 … |
| `src/lib/winloss/winlossContract.test.ts` | 14 | contrato front/edge — severity · deriveSeverity (front) === severityFromScore (edge) para toda a grade · adapter score-only do front (conf=1) === edge com conf plena · SEVERITY_RULES (tabela UI) bate com o contrato em toda a grade … |
| `src/test/regressions.test.ts` | 14 | Regression: ABC Analysis · handles empty performance array · handles zero total revenue · classifies by Pareto 80/15/5 … |
| `src/test/smoke-target-helpers.test.ts` | 14 | isAccessDenied · detecta códigos de negação do PostgREST · detecta mensagens de RLS/JWT · ignora erros não relacionados a acesso … |
| `scripts/db/migration-ddl.test.mjs` | 13 | reconhece DDL de tabela, funcao, trigger, indice e policy · reconhece GRANT, REVOKE, COMMENT ON e RLS como DDL · migration so de dado, cron e backfill nao e DDL · DDL escondida dentro de DO/EXECUTE ainda conta … |
| `scripts/graphify/graphify-utils.test.mjs` | 13 | aceita caminho dentro da raiz e recusa travessia · valida inteiro positivo · exige a versão completa e exata do Graphify · recusa arestas órfãs e ids repetidos … |
| `src/components/purchase-intelligence/desempenhoDoPedido.test.ts` | 13 | variacaoContraMediaDosOutros · compara o total do pedido com a media dos demais pedidos do cliente · nao devolve o 12.4 da maquete quando o dado e outro · devolve null com um pedido so, em vez de inventar comparacao … |
| `src/components/quotes/QuoteDetailDialog.test.tsx` | 13 | QuoteDetailDialog — botão PDF Original · não abre nada quando pdf_url aponta para fora do padrão do bucket · host de terceiro com o caminho do bucket nunca é aberto: só a URL assinada do projeto · assina o caminho e abre a URL assinada quando o pdf_url é do bucket … |
| `src/hooks/email/campaignDeliveryHelpers.test.ts` | 13 | campaignDeliveryHelpers · toFiniteNumber trata nulos, strings e NaN · normalizeDeliveryRow preenche defaults seguros · failureRate calcula sobre o total processado … |
| `src/hooks/email/emailOptOutMetricsHelpers.test.ts` | 13 | aggregateOptOutMetrics · retorna estrutura vazia coerente sem registros · conta janelas de 7 e 30 dias corretamente · calcula delta percentual contra os 7 dias anteriores … |
| `src/hooks/sales/useSalesEnablement.test.tsx` | 13 | useSalesEnablement — editar, arquivar e reativar materiais · lista só materiais ativos por padrão e só arquivados quando pedido · edita pelo id e grava campos vazios como null · falha ao editar quando a RLS bloqueia (0 linhas) … |
| `src/hooks/webhooks/useWebhookAllowedDomains.test.tsx` | 13 | validarPadrao · aceita host exato e sufixo de um nível · recusa URL, porta, espaço e vazio · normaliza caixa e ponto final … |
| `src/lib/bi/markupOverviewHelpers.test.ts` | 13 | aggregateMarkupOverview · lista vazia → resumo zerado e sem vendedores · agrupa média por vendedor e ordena desc · conta vendas críticas abaixo do limiar … |
| `src/lib/security/lockoutPolicy.test.ts` | 13 | validarPolitica · aceita a política padrão · recusa limiar e janela inválidos · avaliarTentativas … |
| `src/lib/validators/brSchemas.test.ts` | 13 | brPhoneField · aceita campo vazio (opcional):  · brCpfOrCnpjField · aceita documento válido: %s … |
| `src/test/avisoDispositivoNovo.guard.test.ts` | 13 | new-device-alert: decide  · usa upsert com ignoreDuplicates na chave única (user_id, device_fingerprint) · não volta ao SELECT-depois-INSERT, que mandava e-mail duplicado · aparelho conhecido sai antes do envio: só atualiza last_seen_at … |
| `supabase/functions/_shared/retry-policy.test.ts` | 13 | erros permanentes são reconhecidos · erros transitórios não são permanentes · já enviado é ignorado · sem erro é ignorado … |
| `supabase/functions/_shared/promo-tarefas/versionamento.test.ts` | 13 | lerData: só AAAA-MM-DD de calendário vira data; o resto some (env mal escrita não vira cabeçalho) · lerModoEnvelope: v1 (padrão), v2 e transicao; qualquer outra coisa é v1 · cabeçalhos: Deprecation @epoch (RFC 9745), Sunset em data HTTP (RFC 8594), datas mais cedo vencem · registro: a marca vale só para a versão marcada; a v2 e os outros tipos seguem em dia … |
| `tests/e2e/pages-sales-commerce.spec.ts` | 13 | Orçamentos — CPQ Engine · carrega heading  · title da página correto · mostra filtros de status … |
| `scripts/check-public-surface.test.mjs` | 12 | parseConfigFunctions lê blocos e respeita o default do CLI (verify_jwt=true) · classifyGateway só chama de fechada o 401 do gateway · diffSurface acusa aberta não declarada e declarada que está fechada · diffSurface não acusa nada quando declaração bate com a realidade … |
| `src/components/dashboard/salesForecast.test.ts` | 12 | projecaoPonderada · pondera cada negócio aberto pela probabilidade do estágio · ignora won, closed e cancelled, que a consulta antiga deixava passar · não soma 15% da receita ganha histórica … |
| `src/components/deal-intelligence/committee/saudeDoRelacionamento.test.ts` | 12 | diasDesdeInteracao · conta os dias cheios desde a ultima interacao · devolve null sem registro de interacao, em vez de supor 12 dias · devolve null com data no futuro, em vez de dias negativos … |
| `src/components/race/admin/EscuderiasAdmin.test.tsx` | 12 | EscuderiasAdmin · seleciona a temporada ativa e lista as escuderias dela · sem escuderias mostra o estado vazio · sem temporada cadastrada orienta e não deixa criar … |
| `src/components/race/admin/escuderias.test.ts` | 12 | validarEscuderia · aceita e normaliza o nome · exige nome · recusa nome repetido na temporada, exceto o da própria equipe … |
| `src/components/sales/cadence/CadenceTemplateManager.test.tsx` | 12 | CadenceTemplateManager (message_templates) · mostra estado vazio sem template fictício · mostra erro com opção de tentar novamente · lista os templates reais do banco … |
| `src/hooks/usePushPreferences.test.ts` | 12 | sanitizePushPreferences · devolve os padrões quando nada foi gravado · preserva escolhas válidas e descarta lixo · isPushSuppressed … |
| `src/hooks/useUnsavedDialogGuard.test.ts` | 12 | useUnsavedDialogGuard · sem nada digitado, fecha direto e não pergunta · com dado digitado, clique fora NÃO fecha o diálogo · sem dado digitado, clique fora fecha normalmente (comportamento do Radix) … |
| `src/hooks/useUserRoles.test.ts` | 12 | pickHighestRole · o papel desconhecido do caso vem antes de admin na ordenacao · escolhe admin entre admin e salesperson · ignora papel fora da lista conhecida que viria antes de admin no alfabeto … |
| `src/hooks/admin/useApprovalWorkflows.test.tsx` | 12 | CRUD de workflows de aprovação · atualiza os campos editáveis do workflow · ativa/desativa via is_active e falha quando RLS não altera nenhuma linha · exclui workflow sem solicitações vinculadas … |
| `src/hooks/analytics/useHistoricalBenchmark.test.tsx` | 12 | useHistoricalBenchmark · converte o jsonb da RPC em receita, negócios e variação · não consulta enquanto o período não estiver completo · propaga o erro de RLS para a mensagem de permissão … |
| `src/hooks/race/checkinStreak.test.ts` | 12 | calcularSequencia · conta dias seguidos terminando hoje · sem check-in hoje, segue viva contando de ontem · um dia perdido quebra a sequência … |
| `src/lib/log/pii.test.ts` | 12 | maskEmail · preserva primeira e última letra do local + domínio · retorna vazio para entrada nula e *** para formato inválido · maskPhone … |
| `src/lib/pipeline/riscoDoDeal.test.ts` | 12 | lerResultadoDoRisco · normaliza o jsonb do RPC · devolve null para retorno inválido e nível desconhecido vira low · limita o score a 0-100 … |
| `src/pages/ImportExport.test.tsx` | 12 | ImportExport - formatos de exportacao · oferece CSV, XLSX e JSON · XLSX usa o exportador de planilha em vez de montar CSV · JSON baixa a base serializada sem passar pelo exportador de planilha … |
| `src/test/bi-helpers.test.ts` | 12 | BI Helpers · buildSalespeoplePerformance should calculate correct metrics · computePipelineHealth should calculate health metrics · buildConversionByMonth devolve a taxa real, nao zero … |
| `supabase/functions/_shared/campaign-health.test.ts` | 12 | percent protege contra divisão por zero · campanha saudável não gera alertas · snapshot inválido não gera alertas · opt-out acima do limiar gera warning e crítico … |
| `supabase/functions/receive-design-sync/mapping.test.ts` | 12 | isUuid aceita uuid v4 minusculo · isUuid rejeita string vazia, null e uuid truncado · schema aceita o payload completo que o Promo Design emite · toDesignRow traduz todos os campos do payload … |
| `scripts/lib/seguranca-processo.test.mjs` | 11 | resolverExecutavel devolve caminho absoluto existente igual ao do shell · resolverExecutavel lanca para comando inexistente · estaDentro aceita a raiz e subpastas · estaDentro recusa  … |
| `src/components/activities/duelo.test.ts` | 11 | viradaDoDuelo · converte a diferença de percentual em unidades reais da atividade · divide os pontos pelo número de metas ativas · escolhe a atividade pendente que exige menos esforço … |
| `src/components/analytics/emailEngagementFunnel.test.ts` | 11 | etapasDeEngajamento · usa as taxas reais nas tres etapas, na ordem do funil · nao devolve os valores de maquete 100 / 24.5 / 3.2 quando o dado e outro · zera tudo quando nenhum e-mail foi enviado … |
| `src/components/comercial/FilaDeExcecoesDeFrete.test.tsx` | 11 | FilaDeExcecoesDeFrete · fila vazia avisa que ninguém pediu exceção · pedido mínimo: quem decide vê orçamento, cliente, valor, motivo e os dois botões · pedido mínimo: a Coordenação do Financeiro decide sem link para o que não abre … |
| `src/components/dashboard/widgets/pipelineFunnel.test.ts` | 11 | etapasDoFunil · devolve as etapas na ordem do funil, nao por volume · soma quantidade e valor por etapa · status nulo entra como pending em vez de virar etapa vazia … |
| `src/components/orders/CondicoesDoFinanceiroCard.test.tsx` | 11 | condições definidas pelo Financeiro · mostra sinal, modo fiscal e por que mudou · modo fiscal desconhecido aparece como a conferir · pedido reprovado mostra o motivo … |
| `src/hooks/useRegistrarPerda.test.ts` | 11 | useRegistrarPerda · grava motivo, concorrente e nota, e confirma a linha · mantém a observação que a venda já tinha · zero linha com error null vira SEM_PERMISSAO … |
| `src/hooks/useRunRateProjection.test.ts` | 11 | computeRunRateProjection · primeiro dia do mês: paceDaily = mtd, projeta para todos os dias do mês · meio do mês com bom ritmo: confidence media, projeção acima da meta · gap grande: dailyPaceRequired calculado corretamente … |
| `src/hooks/bi/useABCAnalysis.test.tsx` | 11 | useABCAnalysis · calcula a concentração dos maiores clientes a partir da agregação do banco · não devolve insights, movimentações nem automações fictícias · concentração até o limiar documentado é informativa, não alerta … |
| `src/hooks/customer-success/useRenewalsQbr.test.tsx` | 11 | proximaQbr · usa os mesmos intervalos do schedule_next_qbrs · leitura · lê renovações e agendas … |
| `src/hooks/sales/useContactFrequencyRules.test.tsx` | 11 | parseContactRules / serializeContactRules · retorna null quando não há regras salvas · lê o formato gravado por ContactRulesDialog e completa o que falta com o padrão · ignora valores inválidos no jsonb … |
| `src/hooks/sales/useUpdateOwnSale.test.tsx` | 11 | textoValido · exige de 2 a 200 caracteres sem contar espaços nas pontas · valorEmReais · lê valor pt-BR e recusa o que não é valor … |
| `src/lib/navigationGuard.test.tsx` | 11 | navigationGuard · requestNavigation executa direto sem sujeira · requestNavigation confirma antes de sair com sujeira · requestNavigation bloqueia quando o usuário cancela … |
| `src/lib/auth/passwordErrorMessages.test.ts` | 11 | classifyPasswordError · returns unknown for null/undefined · detects HIBP leaked password via message · detects HIBP via weak_password code even when message is empty … |
| `src/lib/experiments/atribuicao.test.ts` | 11 | hashEstavel · é determinístico e sem sinal · escolherVariante · o mesmo usuário cai sempre na mesma variante, mesmo com a lista embaralhada … |
| `src/lib/integracoes/autotestAgendamento.test.ts` | 11 | decidirExecucao · não roda sem linha de configuração · não roda com o auto-teste desligado na tela · roda na primeira vez, quando nunca houve execução … |
| `src/lib/orderTracking/trackingState.test.ts` | 11 | deriveTrackingStages · sem eventos, nenhum marco é dado como concluído nem como atual · marcos de produção e financeiro são externos, nunca inventados · usa a primeira data registrada do status para expedição e entrega … |
| `src/lib/pipeline/comiteDeCompra.test.ts` | 11 | validarMembro · aceita um membro completo · rejeita nome curto, papel, sentimento e influência inválidos · paraPayload … |
| `src/lib/reports/coortesDeRetencao.test.ts` | 11 | validarAnalise · aceita análise válida · rejeita nome curto e janela fora do limite · payloadDaAnalise / periodosDaAnalise … |
| `src/lib/winloss/scenarioChartKey.test.ts` | 11 | buildScenarioChartKey · retorna scenario-empty quando data vazia · retorna scenario-empty quando fitN=0 mesmo com data · retorna scenario-insufficient com fitN < 3 … |
| `src/pages/Devolucoes.test.tsx` | 11 | Devolucoes e trocas (E491) - tela · abre o caso pela tela com pedido, item, quantidade, motivo e chave nova · nao deixa registrar sem pedido, sem item, com motivo curto ou com quantidade maior que a do pedido · mostra a recusa do banco em linguagem de gente, sem vazar o codigo … |
| `src/pages/cicloDeVendas.test.ts` | 11 | mediaDoPipeline · devolve null sem estagio medido · ignora estagio com zero dia e arredonda a uma casa · comparativoDeEstagios … |
| `src/services/comboService.test.ts` | 11 | comboService.getComboTier · retorna o maior tier cujo minActions foi atingido · não há gap entre tiers: todo count mapeia para algum tier · comboService.getComboTierIndex … |
| `supabase/functions/_shared/promo-tarefas/assinatura.compativel.test.ts` | 11 | dialeto do kit: carimbo + corpo · dialeto do corpo só passa no modo transicao · aceita hex cru, sem o prefixo sha256= · recusa corpo alterado nos dois dialetos … |
| `supabase/functions/receive-quote-webhook/status-mapping.test.ts` | 11 | mapeia cada status externo conhecido para o interno esperado · expirada nao vira ganho — o caso que custa receita e comissao · so cotacao aprovada vira status de ganho no pipeline · aceita variacao de caixa e espaco em volta, como o parceiro manda … |
| `tests/e2e/pages-navigation.spec.ts` | 11 | Auth Page · mostra título de login · não redireciona para /auth quando já autenticado (redireciona para /) · Protected Routes — redirect anonymous users to /auth … |
| `scripts/check-rls-policies-diff.test.mjs` | 10 | sem mudanca nao reporta nada · policy nova e reportada · policy removida e reportada · USING alterado e reportado com o campo … |
| `scripts/graphify/extract-code-only.test.mjs` | 10 | publica somente snapshot validado com metadados de origem · aceita escopo de arquivo regular e registra uma única entrada · recusa link simbólico intermediário antes de criar saída externa · recusa link simbólico aninhado no escopo antes de chamar o extrator … |
| `src/components/analytics/semNumeroInventado.test.tsx` | 10 | painel de churn sem massa inventada · estado vazio em vez de cliente de exemplo · sem prop nenhuma também não inventa cliente · mostra o cliente medido quando existe risco … |
| `src/components/arena/progressoDaArena.test.ts` | 10 | nivelDoVendedor · comeca no nivel 1 sem progresso · sobe de nivel a cada 10% de progresso · trata progresso invalido como zero em vez de NaN … |
| `src/components/competitive/GerenciarLigas.test.tsx` | 10 | GerenciarLigas · sem ligas mostra o estado vazio e permite cadastrar · mostra erro de carregamento · cadastra uma liga com os dados do formulário … |
| `src/components/competitive/GerenciarPremios.test.tsx` | 10 | GerenciarPremios · lista os prêmios com a chance real de cada ativo e marca os inativos · sem prêmios avisa que a roda não gira · mostra erro de carregamento … |
| `src/components/customer-success/ChurnRiskDetailDialog.test.tsx` | 10 | ChurnRiskDetailDialog — fatores medidos, nao literais · mostra os fatores que a edge function calculou · nao mostra mais os tres fatores inventados · nao finge comparacao com benchmark de tier … |
| `src/components/orders/EnvioParcialCard.test.tsx` | 10 | EnvioParcialCard · só desconta do saldo o que foi autorizado · sem a marca  · envia os itens escolhidos com o motivo e a marca … |
| `src/components/orders/PedirExcecaoComercial.test.tsx` | 10 | PedirExcecaoComercial · pedido sem exceção mostra que não há nada pedido · pedido mínimo fala em orçamento, não em pedido · grava o pedido como exceção de prazo deste pedido, pendente e no nome do usuário … |
| `src/hooks/useWebhookOutbox.test.ts` | 10 | resumirFila · conta por status · fila vazia devolve zeros · proximoPasso … |
| `src/hooks/admin/useExternalSellerMap.test.tsx` | 10 | useExternalSellerMap · resolve o nome do vendedor do CRM no de-para · useUnmappedInboundSellers · ignora quem já tem vínculo, agrupa por e-mail e conta orçamentos … |
| `src/hooks/auth/useMfaEnforcement.test.ts` | 10 | deveExigirCadastroDeFator — guard de 2FA obrigatorio · flag desligada nao exige nada, mesmo sem fator · enquanto carrega NAO exige — dado incompleto nao pode tirar o sistema do ar · com fator verificado nao redireciona … |
| `src/hooks/conversational/useLiveIntelligenceFeed.test.ts` | 10 | montarFeed — feed de inteligencia a partir do banco · nao inventa nada: sem linha no banco, feed vazio · transforma objecao, dica de coaching e momento-chave em cartoes · aceita objecao como objeto {text} e descarta item vazio … |
| `src/hooks/gamification/useLeagues.test.tsx` | 10 | useLeagues · falha (isError) quando league_members não pode ser lido, em vez de lista vazia · marca league_id e pontos de quem tem inscrição · useLeagueEnrollment … |
| `src/hooks/pricing/useRegrasDoOrcamento.test.tsx` | 10 | useRegrasDoOrcamento · converte linhas do banco em regras do cálculo e descarta tipo desconhecido · sem regras cadastradas devolve listas vazias · erro de leitura vira estado de erro … |
| `src/hooks/profile/useUpdateOwnProfile.test.tsx` | 10 | nomeValido · exige de 2 a 120 caracteres sem contar espaços nas pontas · urlDeAvatarValida · aceita vazio e http(s), recusa javascript: e texto solto … |
| `src/hooks/sales/useAssetsEfficiency.test.tsx` | 10 | resumir · ordena por receita e soma só o que veio do banco · devolve zeros quando nenhuma consulta respondeu · mensagemDeErro … |
| `src/lib/helloWeb.test.ts` | 10 | normalizarTelefoneHello · aceita celular com 11 digitos e devolve com o 55 na frente · nao duplica o 55 de quem ja veio em E.164 · aceita fixo com 10 digitos … |
| `src/lib/roiPremissas.test.ts` | 10 | lerPremissasROI · sem configuracao usa o padrao e diz que e padrao · usa os dois valores configurados quando existem · aceita string numerica com virgula e com ponto … |
| `src/lib/pipeline/inspecaoDePipeline.test.ts` | 10 | passosDeTexto · remove marcadores e linhas vazias · validarInspecao · exige nota ou passo … |
| `src/lib/security/visitorPrivacy.test.ts` | 10 | mascararIp · esconde os dois últimos octetos de IPv4 · esconde o fim de IPv6 · nunca devolve o valor original quando o formato é estranho … |
| `src/pages/Orcamentos.test.tsx` | 10 | Orcamentos · mostra erro com nova tentativa, nao  · mantem  · abre o detalhe do orcamento citado em ?orcamento=<id> … |
| `src/test/action-items-viram-tarefas.test.ts` | 10 | ${FN}: action item vira tarefa, não atividade · não usa mais os literais que estouravam 22P02 · insere em public.tasks com task_type/task_status válidos · mapeia a prioridade PT-BR da IA para task_priority … |
| `supabase/functions/receive-quote-webhook/contrato-gifts.test.ts` | 10 | contrato Gifts: corpo real do quote-sync-promo-champions passa no quoteSync · contrato Gifts: item com quantidade ou subtotal inválido é recusado (D097) · contrato Gifts: quantidade fracionária que arredonda para cima continua aceita · contrato Gifts: status enviado pelo Gifts vira orçamento enviado / proposta … |
| `supabase/functions/semantic-index-entity/resolve-client-owner.test.ts` | 10 | resolveClientOwner devolve o dono atual da carteira · resolveClientOwner ignora carteira apagada e pega a atribuicao mais recente · resolveClientOwner devolve null quando o cliente nao esta em carteira · resolveClientOwner falha alto em erro de leitura em vez de gravar dono nulo … |
| `tests/e2e/core-flows.spec.ts` | 10 | Fluxos centrais · com sessão real · dashboard abre no painel de indicadores, sem cair no login · vendas lista as vendas ou diz que não há nenhuma … |
| `src/components/analytics/ABCActionableAutomations.test.ts` | 9 | buildAbcAutomations · não gera nada sem clientes · não gera nada com receita zero, mesmo havendo clientes · classe A acima do limiar de concentração vira risco … |
| `src/components/competitive/LeagueSystem.test.tsx` | 9 | LeagueSystem · não coloca vendedores sem inscrição na Liga Bronze · sem liga cadastrada não oferece botão de entrar e explica o motivo · inscreve o vendedor logado na liga de entrada ao clicar em Entrar na Liga … |
| `src/components/conversational/coaching/coachingHelpers.test.ts` | 9 | coberturaDoScorecard · lê as dimensões medidas gravadas pela edge function · scorecard antigo, sem o campo, tem cobertura desconhecida — não 100% · aguenta factors nulo ou com tipo errado … |
| `src/components/engagement/EmailScore/EngagementScoreTrendCard.test.tsx` | 9 | mensagemDeErro · traduz bloqueio de RLS · cai no texto genérico sem mensagem · faixaAtual … |
| `src/components/orders/AlteracaoPedidoCard.test.tsx` | 9 | AlteracaoPedidoCard · manda só o que mudou e mostra o total novo antes de enviar · mostra até quando as áreas decidem e avisa quando passou · sem mudança, ou com quantidade apagada, não envia … |
| `src/components/pipeline/PipelineBoard.test.tsx` | 9 | PipelineBoard — vendas ganhas na semana · mostra a contagem real de vendas ganhas nos últimos 7 dias · não exibe o indicador fixo de Pipeline Health (92.4%) · usa singular quando há uma única venda ganha … |
| `src/components/quotes/AvaliacaoDaAlcadaDoDesconto.test.tsx` | 9 | AvaliacaoDaAlcadaDoDesconto · pede a avaliacao ao banco quando o dialogo abre com desconto · nao chama a RPC com o dialogo fechado · nao chama a RPC sem desconto nem com percentual invalido … |
| `src/components/reporting/EmbedTokenManagerDialog.test.tsx` | 9 | EmbedTokenManagerDialog — revogar e excluir token · pede confirmacao antes de revogar o link publico · pede confirmacao antes de excluir o token e cancelar nao apaga · EmbedTokenManagerDialog — origem obrigatória (etapa 030) … |
| `src/components/sales/cadence/ContactFrequencyRules.test.tsx` | 9 | ContactFrequencyRules · avisa que as regras são aplicadas automaticamente no envio · não oferece a prioridade humana como chave que funciona · marca os valores como padrão quando nada foi salvo … |
| `src/components/sequences/sendTimeHelpers.test.ts` | 9 | formatWindow · formata dia da semana e hora com dois digitos · usa interrogacao para dia fora da faixa · normalizeScore … |
| `src/components/settings/ClientesDeTesteCard.test.tsx` | 9 | clientes marcados como teste · quem não é administrador não vê nem consulta · mostra antes o que vai mudar · exige motivo, grava e fecha … |
| `src/config/deployEnv.test.ts` | 9 | projectRefFromUrl · extrai o ref de uma URL de projeto Supabase · devolve null para o que não é projeto Supabase · isNonProductionBuildOnProductionDb … |
| `src/hooks/useBackNavigation.test.ts` | 9 | resolveBackFallback · sobe um nível quando o último segmento é uuid (página de detalhe) · sobe um nível quando o último segmento é numérico · usa o override quando o prefixo não é rota de listagem … |
| `src/hooks/useEligibleBonuses.test.ts` | 9 | evaluateBonus · rejects inactive · rejects individual bonus for other salesperson · milestone: achieved when mtdRevenue >= threshold … |
| `src/hooks/useLoginRateLimiter.test.tsx` | 9 | useLoginRateLimiter · consome somente o resumo agregado e normaliza o e-mail · bloqueia enquanto lockout_until estiver no futuro · falha aberta quando o resumo não está disponível … |
| `src/hooks/useSessionManagement.sessao.test.ts` | 9 | useSessionManagement — contrato de segurança · encerrar outras sessões revoga no servidor, não só apaga linha · a revogação acusa erro em vez de dizer sucesso · validateSession separa  … |
| `src/hooks/admin/usePlatformDiagnostics.test.tsx` | 9 | usePlatformDiagnostics · lê os jobs agendados pela RPC fn_list_cron_jobs · devolve a primeira linha de fn_admin_wal_health, ou null quando vem vazio · converte schema_name e function_name, que vêm como  … |
| `src/hooks/bi/useClientVsIndustry.test.ts` | 9 | combinar — cliente x setor a partir da mesma RPC · cruza as metricas pelo nome e calcula o insight com a diferenca real · descarta metrica que existe num lado e nao no outro · descarta linha com valor nulo ou nao numerico em vez de virar NaN na tela … |
| `src/hooks/gamification/useIncrementGoalProgress.test.tsx` | 9 | avancoValido · aceita só inteiro de 1 a 100 · mensagemDeErro · traduz a recusa da guarda da RPC … |
| `src/hooks/sdr/sdrPerformanceSettingsHelpers.test.ts` | 9 | limiteDeRejeicaoValido · aceita 1..100 e vírgula decimal · recusa fora da faixa e lixo · preferenciasEfetivas … |
| `src/hooks/security/useMfaSmsStatus.test.tsx` | 9 | interpretarStatus · lê o jsonb da RPC · assume desligado e sem canal quando o campo falta ou vem torto · nunca devolve segundos negativos e arredonda para cima … |
| `src/lib/markupPonderado.test.ts` | 9 | aggregateMarkupPct · pondera pelo custo: venda pequena a 300% não domina venda grande a 8% · custo ausente em todas as linhas → cai para a média simples · custo conhecido em parte das linhas → usa apenas as linhas com custo … |
| `src/lib/raceSpectator.test.ts` | 9 | decidirEstadoEspectador · erro de consulta vence qualquer outro estado · primeira consulta em andamento e carregando · anonimo com view vazia e sem-acesso, nao pista vazia … |
| `src/lib/vendedorAcesso.test.ts` | 9 | isUuid · aceita uuid v4 e v7, e ignora espaços nas pontas · recusa texto que tenta virar operador PostgREST · decidirAcessoPainelVendedor … |
| `src/lib/pipeline/moverEmMassa.test.ts` | 9 | transicaoValida · permite mesma etapa, origem nula e origem fora do vocabulário · só permite destino cadastrado para origem conhecida · planejarMovimentoEmMassa … |
| `src/lib/security/securityEvent.test.ts` | 9 | validarEventoManual · normaliza um evento válido · reporta todos os campos inválidos de uma vez · respeita os limites de tamanho do banco … |
| `src/pages/GamifiedProfilePage.test.tsx` | 9 | GamifiedProfilePage · busca perfil, XP e conquistas pelo id de vendedor, nunca pelo id de login · mostra o perfil do vendedor quando o id resolve · mostra os ultimos lancamentos de XP do vendedor logado na barra lateral … |
| `src/test/consoleGuard.test.ts` | 9 | consoleGuard · formata erro, string e objeto numa linha · trunca mensagens longas · aponta o que não foi declarado e silencia o que foi … |
| `supabase/functions/notify-v4-quote-status/index.test.ts` | 9 | isValidUrl rejeita string vazia e valores mal formados · isValidUrl aceita https e http · backoff cresce exponencialmente até saturar · MAX_ATTEMPTS é 5 (contrato do painel) … |
| `supabase/functions/receive-quote-webhook/cadencia-escolhida.test.ts` | 9 | rascunho: guarda a escolha e não matricula antes do envio · chegou já enviado: entra na escolhida, só depois sai da padrão, e a tarefa de escolha fecha · a escolhida é a própria padrão: nada é matriculado de novo · reenvio com a mesma escolha não grava nada … |
| `tests/e2e/auth-navigation.spec.ts` | 9 | Authentication and Navigation Flows · should redirect unauthenticated users from /dashboard to /auth · should allow a user to login and see the dashboard · should navigate between pages after login … |
| `scripts/check-edge-public-surface.test.mjs` | 8 | le so as secoes com verify_jwt = false · verify_jwt = false comentado nao conta como aberto · aberta sem credencial propria e violacao · aberta com credencial propria passa … |
| `src/components/activities/ArenaPulseFeed.test.ts` | 8 | derivarEventosDoPulso · marca vitória quando o progresso fecha 100% · marca marco em 80% e não marca vitória · usa o número real de conexões na mensagem da sequência … |
| `src/components/admin/BackendAutomationMonitor.test.tsx` | 8 | BackendAutomationMonitor — reatribuição automática · só conta antes de confirmar e mostra quantos clientes mudam · cancelar não reatribui ninguém · desligada nas configurações: avisa e não deixa confirmar … |
| `src/components/analytics/ABCMatrixShift.test.ts` | 8 | buildAbcMatrixShifts · não gera nada quando falta uma das janelas · ignora cliente que não mudou de classe · ignora cliente ausente de uma das janelas (sem comparação possível) … |
| `src/components/analytics/WeeklyPerformanceComparison.test.tsx` | 8 | WeeklyPerformanceComparison · mostra carregando sem inventar número enquanto a consulta não resolve · mostra mensagem de erro em vez de números quando a consulta falha · mostra os números reais quando a consulta responde … |
| `src/components/cadences/TodaysCadenceTasks.test.tsx` | 8 | TodaysCadenceTasks — regra de desfecho  · executa a retentativa no banco em vez de só registrar log · não chama a retentativa quando a regra do desfecho é outra · TodaysCadenceTasks — alerta push/e-mail da regra de desfecho … |
| `src/components/customer-success/ExpansionPlaybooksPanel.test.tsx` | 8 | ExpansionPlaybooksPanel · avisa que sem playbook a detecção não cria oportunidade · lista o playbook com o gatilho em português e a ação sugerida · marca o playbook cujo gatilho o detector não avalia … |
| `src/components/orders/CancelamentoPedidoCard.test.tsx` | 8 | cancelamento do pedido · pede com motivo e o que o cliente escreveu · quem decide lê o que acontece com o sinal; recusar exige observação · compra feita nesse meio-tempo: diz que nada foi cancelado … |
| `src/components/purchase-intelligence/IntelligenceSettings.test.tsx` | 8 | IntelligenceSettings — diálogo que persiste parâmetros (etapa 107) · exibe os percentuais atuais em vez de texto fixo · salva o novo limiar de churn ao mover o slider · salva a frequência escolhida no seletor … |
| `src/components/quotes/RegistrarAprovacaoDialog.test.tsx` | 8 | RegistrarAprovacaoDialog · sem prova mostra o estado vazio e não oferece confirmação · com prova corporativa o vendedor confirma a aprovação · e-mail gratuito fica bloqueado e o vendedor não vê a liberação … |
| `src/components/security/MinhaAtividadeSeguranca.test.tsx` | 8 | MinhaAtividadeSeguranca · mostra sessões com resumo do navegador e IP · avisa quando não há atividade em cada aba · mostra acessos a dados e tentativas de MFA com resultado … |
| `src/hooks/salesRealtimeUtils.test.ts` | 8 | awardSaleXP quando o servidor creditou primeiro · recupera o XP da venda em vez de devolver null · detecta a subida de nível pelo total menos o XP desta venda · não inventa subida de nível quando o crédito não cruzou limiar … |
| `src/hooks/useDigitalSignatures.test.tsx` | 8 | useDigitalSignatures sem provedor configurado · não altera o status ao tentar enviar um documento · não permite registrar assinatura ou recusa pelo cliente · useDigitalSignatures — edição e remoção de signatários … |
| `src/hooks/useFormDraft.test.tsx` | 8 | useFormDraft · restaura rascunho existente uma vez · não restaura nem grava com chave nula · primeira edição antes do debounce é gravada (baseline da montagem) … |
| `src/hooks/admin/useJsonbPiiScan.test.tsx` | 8 | useJsonbPiiScan · manda a prévia com p_dry_run true e omite os campos vazios · manda p_dry_run false quando a aplicação é confirmada · traduz o forbidden da RPC em recado de permissão … |
| `src/hooks/admin/useQuoteToSaleInvariants.test.ts` | 8 | listarProblemas — invariantes de cotação → pedido · tudo em ordem nao gera problema nenhum · numero de pedido duplicado aparece com a contagem · venda orfa de cotacao e sinalizada … |
| `src/hooks/assistant/useNudgeFeedbackStats.test.tsx` | 8 | aggregateNudgeFeedback · conta aceitos, descartados e pendentes e calcula a taxa sobre os respondidos · nao divide por zero quando nenhum nudge foi respondido · sem nudges devolve contadores zerados em vez de erro … |
| `src/hooks/cadences/abVariante.test.ts` | 8 | resolverRoteamentoAb · sem teste em andamento para a cadência, não roteia · chama assign_cadence_variant e devolve a cadência da variante sorteada · variante a devolve a cadência A … |
| `src/hooks/dialer/useVoiceConsent.test.tsx` | 8 | useVoiceConsent · lê o consentimento pela mesma função que a edge function usa · não consulta nada quando o telefone é ausente · recusa quando o telefone não resolve nenhum titular … |
| `src/hooks/engagement/useBulkJobSummary.test.tsx` | 8 | mensagemDeErro · traduz falta de permissão · repassa mensagem desconhecida e cai no texto padrão sem mensagem · useBulkJobSummary … |
| `src/hooks/engagement/useEmailEngagementScoreHistory.test.tsx` | 8 | resumirTendencia · devolve estável e nulos quando não há pontos · marca subiu quando o último score é maior que o primeiro · marca caiu quando o engajamento regride … |
| `src/hooks/pricing/useCompetitorsPricing.test.ts` | 8 | montarPayloadDePreco · aceita preço em pt-BR com separador de milhar e vírgula decimal · aceita preço com ponto decimal · arredonda para os dois decimais que numeric(12,2) guarda … |
| `src/hooks/reporting/useLinksInternosDeRelatorio.test.tsx` | 8 | contextoDeEmbed — a página mede o que o servidor não enxerga · fora de iframe não reporta origem · dentro de iframe reporta o primeiro ancestral · sem ancestorOrigins (Firefox) cai no referrer de quem embute … |
| `src/hooks/sales/useSalespersonActivityReport.test.tsx` | 8 | useSalespersonActivityReport — contagem no banco (etapa 162) · conta pela RPC agregada e não pede activities inteira · devolve zeros para vendedor sem atividade no período · soma o time inteiro, não só o topo … |
| `src/hooks/security/useLegacy2FA.test.tsx` | 8 | useLegacy2FA · resume o estado sem tocar em segredo nem em códigos · sem registro legado devolve existe=false · falha só do contador de falhas não derruba o resumo … |
| `src/hooks/suppliers/useSupplierOrders.test.tsx` | 8 | useSupplierOrders — escritor de pedido de compra · soma o total do pedido em centavos · grava o pedido em supplier_orders e os itens em supplier_order_items · desfaz o pedido quando a gravação dos itens falha … |
| `src/integrations/supabase/contracts.test.ts` | 8 | contratos do front com o banco · encontra o catalogo gerado do banco · nao consulta tabela/view ausente do types.ts · PENDENTES_DE_MIGRATION nao guarda RPC que ja entrou no types.ts … |
| `src/lib/draftMigration.test.ts` | 8 | migrateLegacyDraft · retorna none quando não há legado · migra quando o destino não existe · migra por cima de destino que é só baseline vazio … |
| `src/lib/markupSummary.test.ts` | 8 | summarizeMarkup · lista vazia → tudo zerado e sem média · classifica por faixa e ignora nulos na média · mediana com quantidade par usa a média central … |
| `src/lib/winRate.test.ts` | 8 | winRate — fonte única da fórmula · calcula percentual entre deals decididos · retorna 0 quando não há deals decididos · retorna 100 quando só há vitórias … |
| `src/lib/pipeline/insightsDeIA.test.ts` | 8 | lerInsight · texto puro · objeto com resumo e demais campos como detalhes · formatos inesperados não quebram … |
| `src/pages/AutomationBuilder.triggerConfig.test.tsx` | 8 | AutomationBuilder: parâmetro do gatilho de tempo · (a) só mostra o campo nos gatilhos de tempo · (b) o valor digitado chega em trigger_config na criação · (b) gatilho agendado grava a expressão cron … |
| `src/pages/Index.test.tsx` | 8 | Dashboard Integration Tests · recalculates KPIs when period is changed · shows skeleton states while loading · handles data fetch failure and recovery … |
| `src/pages/semFraseInventada.test.ts` | 8 | ClosingTimePage · nao afirma percentual fixo de gargalo · nao tem mais o array de benchmark de industria · usa o modulo medido … |
| `src/pages/admin/AdminExperimentosPage.test.tsx` | 8 | AdminExperimentosPage · lista experimentos com variantes e pesos · mostra erro, e não  · estado vazio … |
| `src/pages/admin/AdminRegrasDePrecoPage.test.tsx` | 8 | AdminRegrasDePrecoPage · lista as regras de escalonamento vindas do banco · mostra estado vazio quando não há regras · mostra erro com nova tentativa quando a leitura falha … |
| `supabase/functions/_shared/promo-tarefas/contrato.receptor.test.ts` | 8 | lerModoContrato: so aceita avisar e exigir; qualquer outra coisa e off · off: nada muda — corpo fora do contrato ainda entra (como antes da etapa) · avisar: entra, mas o defeito fica no log em vez de sumir · exigir: 422 com o motivo, e a caixa de entrada nao e tocada … |
| `tests/e2e/pages-ligacoes-orfaos.spec.ts` | 8 | Ligações da varredura de código sem uso · login consulta o portão de IP (#1498) · Sequências:  · Aviso gamificado aparece ao resgatar desafio diário (#1500) … |
| `scripts/check-edge-surface.test.mjs` | 7 | parser le verify_jwt por bloco e assume true quando a chave falta · parser nao confunde chave de outro cabecalho com verify_jwt de funcao · divergencia de verify_jwt volta nos dois sentidos · funcao declarada sem deploy e deployada sem declaracao sao reportadas, nao divergencia … |
| `src/components/admin/seguranca/BloqueioPaisPanel.test.tsx` | 7 | BloqueioPaisPanel · lista os países cadastrados · avisa quando nenhum país está cadastrado · mostra erro ao ler a lista … |
| `src/components/competitive/temporada.test.ts` | 7 | progressoDaTemporada · devolve a fracao decorrida entre inicio e fim · devolve 0 antes do inicio da temporada · devolve 100 depois do fim da temporada … |
| `src/components/conversational/LiveIntelligenceFeed.test.tsx` | 7 | LiveIntelligenceFeed · nao mostra mais os insights inventados que vinham no proprio componente · mostra estado de carregando · mostra erro sem derrubar a tela … |
| `src/components/conversational/resumoSentimento.test.ts` | 7 | tomDoScore · classifica pelos limiares · sem valor é sem_dados · formatarScore … |
| `src/components/deal-workspace/ComiteDeCompraCard.test.tsx` | 7 | ComiteDeCompraCard · lista os contatos com papel, sentimento e influência · mostra o estado vazio · mostra o erro da consulta … |
| `src/components/deal-workspace/SinaisDeRiscoCard.test.tsx` | 7 | SinaisDeRiscoCard · lista os sinais com tipo e severidade · mostra o estado vazio · mostra o erro da consulta … |
| `src/components/playbooks/PlaybookFormDialog.test.tsx` | 7 | PlaybookFormDialog — criação de playbook · salva o playbook com etapa e título e fecha o diálogo · só oferece as 4 etapas agrupadas pelo manager · sem título o Salvar fica desabilitado e nada é inserido … |
| `src/components/products/ProductStockHistoryDialog.test.tsx` | 7 | ProductStockHistoryDialog · mostra o histórico com variação e origem · estado vazio · estado de erro com nova tentativa … |
| `src/components/purchase-intelligence/SeasonalityHeatmap.test.ts` | 7 | multiplicadorDoPico · compara o pico com a média das células com venda · ignora células sem receita na média · arredonda para uma casa decimal … |
| `src/components/quotes/QuoteCard.envio.test.tsx` | 7 | envio do orçamento pelo cartão · reenvia só por e-mail; o WhatsApp aparece desligado, com o motivo · rascunho não tem envio: o primeiro envio nasce no Gifts · envio abaixo do pedido mínimo, com o bloqueio ligado … |
| `src/components/reporting/CohortAnalysesPanel.test.tsx` | 7 | CohortAnalysesPanel · lista as análises salvas · mostra o estado vazio · mostra o erro da consulta … |
| `src/components/settings/ColaboradoresDpCard.test.tsx` | 7 | pessoas do Departamento Pessoal · sugere, mas só liga quando o administrador confirma · desligado e sem par: o botão diz que o acesso sai · sem login parecido, precisa escolher … |
| `src/components/win-loss/BroadcastSemAssinantePanel.test.tsx` | 7 | BroadcastSemAssinantePanel · agrupa por evento e lista cada ocorrência com o motivo · filtra pela métrica do detector e pela janela padrão de 30 dias · não corta por data quando a janela é  … |
| `src/components/win-loss/ExportPdfButton.test.tsx` | 7 | ExportPdfButton · abre a URL assinada quando o relatório foi para o storage · baixa o PDF que veio no payload quando não há URL assinada · avisa o erro quando a function não devolve nem URL nem arquivo … |
| `src/contexts/GamificationProvider.test.tsx` | 7 | GamificationProvider · avisa o XP ganho e recarrega o progresso · ignora XP zero ou invalido · nao celebra quando o nivel nao subiu … |
| `src/hooks/useCriticalMoments.test.tsx` | 7 | useCriticalMoments · entrega o momento com gravação, vendedor e estado de leitura resolvidos · ignora alerta pendente de outro destinatário na contagem do admin · conta no aviso apenas os alertas realmente gravados … |
| `src/hooks/useLeadRoutingEngine.test.ts` | 7 | regras de roteamento — RLS não pode passar por sucesso · criar regra barrada pela RLS (0 linhas) acusa falta de permissão · criar regra com permissão devolve o id e avisa que já vale · desligar regra barrada pela RLS acusa em vez de dizer  … |
| `src/hooks/usePermissions.test.ts` | 7 | usePermissions · sem papel em user_roles devolve zero permissões (fail-closed) · lê a concessão do banco, não o JSON do papel · papel com zero linhas no banco perde o acesso (a matriz passa a valer) … |
| `src/hooks/usePushNotifications.test.ts` | 7 | usePushNotifications.subscribe · sem chave VAPID no servidor: falha explícita, nada de  · pushManager.subscribe que lança: erro ao usuário e isSubscribed falso · caminho feliz: inscrição criada e gravada deixa isSubscribed verdadeiro … |
| `src/hooks/useTheme.test.tsx` | 7 | useTheme · lê o tema que já está aplicado no documento · setTheme aplica a classe no <html> e persiste · duas instâncias ficam em sincronia — era o bug … |
| `src/hooks/admin/rankingApiCatalog.test.ts` | 7 | catálogo da ranking-api · cobre exatamente as rotas registradas no handler · marca como exclusiva de time toda rota que devolve 400 sem team_id · montagem da requisição … |
| `src/hooks/automation/useAutomationWorkflows.test.tsx` | 7 | useUpdateWorkflow · atualiza o mesmo registro com os campos do construtor · mostra toast de erro quando o banco recusa · trata UPDATE sem linha afetada (RLS) como erro de permissão, não sucesso … |
| `src/hooks/cadences/useCadenceReport.test.tsx` | 7 | aggregateCadenceReport · sem linhas devolve zeros (sem número inventado) · pondera resposta/conversão pelo número de inscritos de cada cadência · useCadenceChannelExecution … |
| `src/hooks/comercial/useComercialPoliticas.test.ts` | 7 | política de frete — escolha da regra · cliente paga até 2.999,99 · Promo assume teto de 150 entre 3.000 e 4.999,99 · Promo paga a partir de 10.000 … |
| `src/hooks/customer-success/useOnboardingJourneys.test.tsx` | 7 | useOnboardingJourneys · ordena etapas por order_index e calcula o progresso real · useStartOnboarding · cria a jornada com dono e o roteiro padrão de 6 etapas … |
| `src/hooks/customer-success/useProductUsage.test.ts` | 7 | agruparAdocaoPorConta · agrupa por conta e feature, contando eventos, usuários distintos e último uso · sem eventos devolve lista vazia · trackProductUsage … |
| `src/hooks/dashboard/__tests__/useDashboardKPIs.contract.test.ts` | 7 | get_dashboard_kpis RPC contract · returns a fully-shaped KPI payload for authorized callers · surfaces  · returns zeroed metrics for a salesperson with no own sales (RLS scoping) … |
| `src/hooks/intelligence/useClientIntelligenceAlerts.test.ts` | 7 | montarAlertas · nao devolve alerta nenhum sem medicao · todo numero do alerta vem da linha medida · omite a parte do intervalo ou do limite quando o motor nao mediu … |
| `src/hooks/race/rivalidades.test.ts` | 7 | rivalidadePorVendedor · um par vale para os dois lados · para cada vendedor fica a disputa mais acirrada · empate na contagem decide pela ultrapassagem mais recente … |
| `src/hooks/race/useCalmMode.test.tsx` | 7 | useCalmMode · lê a preferência salva na montagem · assume desligado quando não há preferência ou o valor é inválido · alterna, grava e sincroniza as outras instâncias pela mesma fonte … |
| `src/hooks/reports/salesReportHelpers.ponderado.test.ts` | 7 | buildKpis markup ponderado · markup do período = margem total sobre custo total · sem custo visível (vendedor) mantém a média simples · buildMarkupRanking ponderado … |
| `src/hooks/sequences/scheduleOptimalSendOwner.test.ts` | 7 | decidirDonoDoAgendamento · dono da venda agenda e o registro fica no nome dele · quem só enxerga a venda (closer/SDR designado) não agenda por ela · gestor agenda em venda de terceiro, mas atribuída ao dono da venda … |
| `src/hooks/win-loss/useNextBestWinLossDeal.test.ts` | 7 | STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR · nao recomenda negocio fechado nem cancelado · mantem as etapas abertas elegiveis · montarProximoMelhorNegocio … |
| `src/hooks/win-loss/useWinLossAggregations.test.ts` | 7 | aggregateBySalesperson (usa lib winRate) · calcula winRate = wins/(wins+losses) por vendedor · vendedor sem deals decididos não aparece (sale_id sem mapa é ignorado) · 0 wins e 0 losses → winRate 0 … |
| `src/lib/customerSuccess/saudeDoClienteV2.test.ts` | 7 | faixaDeSaude · segue os limiares da função do banco · lerSaudeV2 · aceita array de uma linha ou objeto … |
| `src/lib/notifications/janelaDeEnvioDeAlertas.test.ts` | 7 | janela de envio do e-mail de alertas · diário: espera o horário preferido no fuso de São Paulo · diário: não repete no mesmo dia e volta no dia seguinte · diário: usa o dia de São Paulo, não o de UTC, na virada … |
| `src/lib/pipeline/bantDoHandoff.test.ts` | 7 | lerBantDoHandoff · traduz os códigos gravados pelo formulário do SDR · código desconhecido é exibido como veio, sem sumir · ignora as chaves do fluxo de enriquecimento e campo vazio … |
| `src/lib/reports/serieMensalDeVendas.test.ts` | 7 | rotuloDoMes · formata YYYY-MM e preserva valor inesperado · montarSerieMensal · ordena por mês, limita à janela e calcula taxa de ganho … |
| `src/lib/winloss/severityFromScore.test.ts` | 7 | severityFromScore · classifica critical em score >= 80 · classifica high entre 65 e 79 · classifica medium entre 50 e 64 … |
| `src/pages/AccountBasedSelling.test.tsx` | 7 | AccountBasedSelling — editar/excluir conta · vendedor (dono) vê Editar mas não vê Excluir · dono edita a conta: envia id e campos do formulário · admin/gestor vê Excluir, com aviso da cascata, e confirma a exclusão … |
| `src/pages/ROIDashboard.test.tsx` | 7 | ROIDashboard · falha de leitura avisa em vez de mostrar ROI zerado · sucesso mostra o painel de ROI · nao avisa nada quando toda comissao veio da regra vigente … |
| `src/pages/RaceSpectator.test.tsx` | 7 | RaceSpectator — canais de tempo real liberados (etapa 138) · remove o canal ao desmontar a tela · RaceSpectator — diz o que esta acontecendo (etapa 114) · sem sessao, pista vazia NAO afirma que nao ha piloto … |
| `src/pages/admin/AdminCalendarioFeriadosPage.test.tsx` | 7 | AdminCalendarioFeriadosPage · lista os feriados do ano separando nacional de UF · avisa quando o ano não tem feriado cadastrado · importa os 13 feriados nacionais pela RPC com a origem do calendário base … |
| `src/pages/admin/AdminCoachingConfigPage.test.tsx` | 7 | AdminCoachingConfigPage · mostra os pesos configurados e libera salvar quando somam 100 · bloqueia salvar quando a soma não fecha 100 · estado vazio dos pesos explica o que fazer … |
| `src/pages/admin/AdminCreditAnalysisPage.test.tsx` | 7 | AdminCreditAnalysisPage — fila de crédito da 1ª venda (#761) · mostra erro na tela, e n?o fila vazia nem zero, quando a consulta falha (E442) · lista pedido aguardando crédito com cliente, CNPJ e valor · sinaliza como  … |
| `src/components/activities/ActivityItemRow.test.tsx` | 6 | ActivityItemRow — exclusão · mantém o diálogo aberto com  · mantém o diálogo aberto e mostra o erro quando a exclusão falha · ActivityItemRow — histórico de alterações … |
| `src/components/activities/alertasSDR.test.tsx` | 6 | limiares de alerta do SDR saem da tela e chegam no painel · a tela de alertas carrega o limiar salvo em vez do literal de fábrica · salvar atualiza a linha existente pelo id, sem duplicar a métrica · falha de leitura não mostra limiar de fábrica como se fosse o salvo … |
| `src/components/admin/AdminQuickLinks.test.tsx` | 6 | AdminQuickLinks — telas de alerta de webhook (etapa 110) · leva às configurações de alerta de webhook · leva ao histórico de alertas de webhook · AdminQuickLinks — telas de conformidade (etapa 111) … |
| `src/components/admin/DeletedRecordsPanel.test.tsx` | 6 | DeletedRecordsPanel · avisa quando a lixeira da tabela está vazia · mostra o rótulo, quem apagou e o motivo, e restaura pelo id · cai para o id curto quando a RLS esconde o nome do registro … |
| `src/components/admin/PlatformDiagnosticsPanel.test.tsx` | 6 | PlatformDiagnosticsPanel · mostra tamanho do banco, job desligado e função para revisar · lista a consulta mais cara com média e pior tempo · mostra recado de permissão quando a RPC de consultas nega acesso … |
| `src/components/admin/QuoteToSaleInvariantsCard.test.tsx` | 6 | QuoteToSaleInvariantsCard · mostra carregando · mostra erro sem derrubar o painel · tudo ok mostra o selo e a sequence … |
| `src/components/admin/seguranca/FalhasDeLoginPanel.test.tsx` | 6 | FalhasDeLoginPanel · lista e-mails com falhas e a situação pela política · avisa quando não há falha na janela · mostra erro de leitura … |
| `src/components/admin/seguranca/SimuladorRateLimitCard.test.tsx` | 6 | SimuladorRateLimitCard · exige ação e identificador · simula com a ação escolhida · mostra o resultado da simulação … |
| `src/components/analytics/cohortChurnFalhaDeLeitura.test.tsx` | 6 | CohortAnalysis · ignora venda apagada ao medir retenção · falha de leitura avisa em vez de  · ChurnPredictionPanelConectado … |
| `src/components/cadences/CadenceVersionHistoryDialog.test.tsx` | 6 | resumirVersao · conta as etapas e a janela de envio do retrato gravado · aguenta retrato incompleto sem quebrar · horaParaInput … |
| `src/components/cadences/MergeTagPicker.test.tsx` | 6 | MergeTagPicker — aviso de variável desconhecida · avisa, sem abrir o popover, quando o template tem tag fora do catálogo · conta no plural e lista as tags erradas na dica · não avisa quando todas as variáveis existem … |
| `src/components/clients/Client360View.filtro30dias.test.tsx` | 6 | Client360View — filtro rápido  · recorta o histórico na janela de 30 dias ao clicar no chip · outro chip rápido não herda a janela de 30 dias · filterOrders — recorte por data … |
| `src/components/clients/clientInteractionsEscritor.guard.test.ts` | 6 | send-quote-to-client: registro da proposta na timeline do cliente · grava apenas colunas que existem em client_interactions · preenche  · não volta a usar os nomes errados que quebraram o registro … |
| `src/components/coaching/opportunities/CoachingTeamBenchmarksCard.test.tsx` | 6 | CoachingTeamBenchmarksCard · mostra média, top 25% e amostra vindos de coaching_skill_benchmarks · falha de leitura avisa em vez de dizer que a régua não foi calculada · sem linha nenhuma mostra o estado vazio de verdade … |
| `src/components/comercial/HistoricoDaExcecao.test.tsx` | 6 | HistoricoDaExcecao · mostra quem decidiu e o que mudou · esconde campo que não mudou · não quebra a trilha quando o nome do autor não resolve … |
| `src/components/competitive/PrizeWheel.test.tsx` | 6 | PrizeWheel · com prêmios configurados libera o giro ao vendedor com saldo · sem prêmios configurados bloqueia o giro e explica · enquanto carrega os prêmios não deixa girar nem acusa erro … |
| `src/components/conversational/audioSeek.test.ts` | 6 | irParaSegundo · move o tempo e dá play no trecho pedido · não quebra quando ainda não há áudio montado · não deixa o tempo sair da faixa da gravação … |
| `src/components/dashboard/IntegrationStatusPanel.test.tsx` | 6 | IntegrationStatusPanel · nao consulta o banco nem renderiza para quem nao le os logs de email · le os logs reais de email em vez da tabela sem produtor · mostra o evento de email gravado pelo servidor … |
| `src/components/deal-intelligence/committee/CommitteeExtractionHistory.test.tsx` | 6 | CommitteeExtractionHistory · lê committee_extraction_runs da venda, da mais recente para a mais antiga · mostra extraídos, criados, atualizados, confiança e a gravação de origem · abre a saída bruta da IA para reconferência … |
| `src/components/deal-workspace/InspecoesDePipelineCard.test.tsx` | 6 | InspecoesDePipelineCard · lista o histórico com snapshot, variação e próximos passos · mostra o estado vazio · mostra o erro da consulta … |
| `src/components/engagement/MoodTrackerWidget.test.tsx` | 6 | MoodTrackerWidget · mostra que está verificando, sem dizer que já registrou · sem vendedor, avisa do cadastro e não consulta nem grava · com a consulta falhando, mostra o erro e permite tentar de novo … |
| … +430 linhas — lista completa em `context.json` | | |

## L. Eventos de webhook tratados (contratos com sistemas externos)

| Evento | Arquivo |
|---|---|
| `SKIP_WAITING` | `public/sw.js` |
| `stealth` | `src/components/activities/ArenaPulseFeed.tsx` |
| `victory` | `src/components/activities/ArenaPulseFeed.tsx` |
| `activity` | `src/components/pipeline/DealTimeline.tsx` |
| `chat` | `src/components/pipeline/DealTimeline.tsx` |
| `outcome` | `src/components/pipeline/DealTimeline.tsx` |
| `stage_change` | `src/components/pipeline/DealTimeline.tsx` |
| `task_completed` | `src/components/pipeline/DealTimeline.tsx` |
| `removed` | `src/hooks/useQueryPerformance.ts` |
| `cliente.email` | `src/lib/mergeTags.ts` |
| `cliente.empresa` | `src/lib/mergeTags.ts` |
| `cliente.nome` | `src/lib/mergeTags.ts` |
| `cliente.telefone` | `src/lib/mergeTags.ts` |
| `data.amanha` | `src/lib/mergeTags.ts` |
| `data.hoje` | `src/lib/mergeTags.ts` |
| `negocio.categoria` | `src/lib/mergeTags.ts` |
| `negocio.estagio` | `src/lib/mergeTags.ts` |
| `negocio.fonte` | `src/lib/mergeTags.ts` |
| `negocio.valor` | `src/lib/mergeTags.ts` |
| `singu.noticia_empresa` | `src/lib/mergeTags.ts` |
| `singu.primeira_frase` | `src/lib/mergeTags.ts` |
| `singu.tecnologias` | `src/lib/mergeTags.ts` |
| `vendedor.email` | `src/lib/mergeTags.ts` |
| `vendedor.nome` | `src/lib/mergeTags.ts` |

## M. Efeitos colaterais (e-mail, SMS, cobrança, fila — não são idempotentes por padrão)

| Chamada | Arquivo |
|---|---|
| `invoke(` | `src/components/admin/BackendAutomationMonitor.tsx` |
| `invoke(` | `src/components/admin/ExternalDBSettings.tsx` |
| `invoke(` | `src/components/admin/connections/EdgeRetryThresholdCard.tsx` |
| `invoke(` | `src/components/analytics/CoachingComparison.tsx` |
| `.add('printing-briefings'` | `src/components/assistant/BriefingHistoryTimeline.tsx` |
| `invoke(` | `src/components/cadences/EnrollmentRulesDialog.tsx` |
| `invoke(` | `src/components/cadences/TodaysCadenceTasks.tsx` |
| `invoke(` | `src/components/customer-success/HelpdeskConnectorPanel.tsx` |
| `invoke(` | `src/components/customer-success/SurveyTriggerDialog.tsx` |
| `invoke(` | `src/components/dashboard/PredictiveRevenueForecast.tsx` |
| `invoke(` | `src/components/debug/WebhookSimulationPanel.tsx` |
| `invoke(` | `src/components/gamification/DailyChallengesCard.tsx` |
| `invoke(` | `src/components/map/ClientsMap.tsx` |
| `notify_sales_email` | `src/components/notifications/NotificationCenter.tsx` |
| `notify_sales_in_app` | `src/components/notifications/NotificationCenter.tsx` |
| `invoke(` | `src/components/notifications/NotificationPreferenceCard.tsx` |
| `notify_at_risk_goals` | `src/components/notifications/NotificationPreferenceCard.tsx` |
| `notify_inactive_clients` | `src/components/notifications/NotificationPreferenceCard.tsx` |
| `notify_stagnant_deals` | `src/components/notifications/NotificationPreferenceCard.tsx` |
| `invoke(` | `src/components/quotes/QuoteCard.tsx` |
| `notify_at_risk_goals` | `src/components/reports/EmailReportConfig.tsx` |
| `notify_inactive_clients` | `src/components/reports/EmailReportConfig.tsx` |
| `notify_stagnant_deals` | `src/components/reports/EmailReportConfig.tsx` |
| `invoke(` | `src/components/sales/AIEmailDialog.tsx` |
| `sendEmail` | `src/components/sales/AIEmailDialog.tsx` |
| `notify_email` | `src/components/sales/cadence/CadenceFunnelConfig.tsx` |
| `notify_push` | `src/components/sales/cadence/CadenceFunnelConfig.tsx` |
| `invoke(` | `src/components/sdr/TestSDRAlertButton.tsx` |
| `invoke(` | `src/components/security/PasswordResetApproval.tsx` |
| `invoke(` | `src/components/settings/AccessDeniedLogs.tsx` |
| `invoke(` | `src/components/win-loss/ExportPdfButton.tsx` |
| `notify_sales_email` | `src/contexts/AuthContext.tsx` |
| `notify_sales_in_app` | `src/contexts/AuthContext.tsx` |
| `invoke(` | `src/hooks/useBehavioralAnalysis.ts` |
| `sendPush` | `src/hooks/useCelebration.ts` |
| `invoke(` | `src/hooks/useCoachingIntelligence.ts` |
| `.add('high-contrast'` | `src/hooks/useCustomTheme.ts` |
| `.add('reduce-motion'` | `src/hooks/useCustomTheme.ts` |
| `invoke(` | `src/hooks/useDealProbability.ts` |
| `invoke(` | `src/hooks/useDemandForecast.ts` |
| `.add('focus-dim-inactive'` | `src/hooks/useFocusMode.ts` |
| `.add('focus-hide-gamification'` | `src/hooks/useFocusMode.ts` |
| `.add('focus-hide-notifications'` | `src/hooks/useFocusMode.ts` |
| `.add('focus-hide-sidebar'` | `src/hooks/useFocusMode.ts` |
| `.add('focus-mode'` | `src/hooks/useFocusMode.ts` |
| `invoke(` | `src/hooks/useLeadEnrichment.ts` |
| `invoke(` | `src/hooks/useMFA.ts` |
| `invoke(` | `src/hooks/useNextBestAction.ts` |
| `notify_at_risk_goals` | `src/hooks/useNotificationPreferences.ts` |
| `notify_inactive_clients` | `src/hooks/useNotificationPreferences.ts` |
| `notify_stagnant_deals` | `src/hooks/useNotificationPreferences.ts` |
| `invoke(` | `src/hooks/usePipelineCoverage.ts` |
| `invoke(` | `src/hooks/usePredictiveIntelligence.ts` |
| `invoke(` | `src/hooks/usePushNotifications.ts` |
| `invoke(` | `src/hooks/useQuotes.ts` |
| `notify` | `src/hooks/useQuotes.ts` |
| `invoke(` | `src/hooks/useRankingNotifications.ts` |
| `notify` | `src/hooks/useRankingNotifications.ts` |
| `invoke(` | `src/hooks/useStagnantTasks.ts` |
| `invoke(` | `src/hooks/useWebAuthn.ts` |
| `invoke(` | `src/hooks/useWebhooks.ts` |
| `invoke(` | `src/hooks/useWhatsApp.ts` |
| `invoke(` | `src/hooks/useWorkflows.ts` |
| `invoke(` | `src/hooks/admin/useIntegrationConnections.ts` |
| `invoke(` | `src/hooks/admin/useInviteUser.ts` |
| `invoke(` | `src/hooks/admin/useV4Callbacks.ts` |
| `notify` | `src/hooks/admin/useV4Callbacks.ts` |
| `invoke(` | `src/hooks/automation/useAutomationIntelligence.ts` |
| `invoke(` | `src/hooks/automation/useAutomationWorkflows.ts` |
| `notify_email` | `src/hooks/cadences/useCadenceQueries.ts` |
| `notify_push` | `src/hooks/cadences/useCadenceQueries.ts` |
| `invoke(` | `src/hooks/coaching/useCoachingImpact.ts` |
| `invoke(` | `src/hooks/coaching/useCoachingOpportunities.ts` |
| `invoke(` | `src/hooks/coaching/useCoachingSessions.ts` |
| `invoke(` | `src/hooks/coaching/useSkillGapAnalyzer.ts` |
| `invoke(` | `src/hooks/conversation-intelligence/useAnalyzeConversation.ts` |
| `invoke(` | `src/hooks/conversational/useCallRecordings.ts` |
| `invoke(` | `src/hooks/conversational/useCoachingActions.ts` |
| `invoke(` | `src/hooks/conversational/useCoachingScorecard.ts` |
| `invoke(` | `src/hooks/conversational/useCompetitorMentions.ts` |
| `invoke(` | `src/hooks/conversational/useConversationMetrics.ts` |
| `invoke(` | `src/hooks/conversational/useCriticalMoments.ts` |
| `invoke(` | `src/hooks/conversational/useDiarizeRecording.ts` |
| `invoke(` | `src/hooks/conversational/useObjectionAnalysis.ts` |
| `invoke(` | `src/hooks/conversational/useQuestionAnalysis.ts` |
| `invoke(` | `src/hooks/conversational/useSentimentTimeline.ts` |
| `invoke(` | `src/hooks/conversational/useSummarizeRecording.ts` |
| `invoke(` | `src/hooks/conversational/useTranscribeRecording.ts` |
| `invoke(` | `src/hooks/conversational/useUploadCallRecording.ts` |
| `invoke(` | `src/hooks/deal-intelligence/useAtRiskDeals.ts` |
| `invoke(` | `src/hooks/deal-intelligence/useCommitteeCoverage.ts` |
| `invoke(` | `src/hooks/deal-intelligence/useDealHealth.ts` |
| `invoke(` | `src/hooks/deal-intelligence/useDealStakeholders.ts` |
| `invoke(` | `src/hooks/deal-intelligence/useDealVelocity.ts` |
| `invoke(` | `src/hooks/deal-intelligence/useStageConversion.ts` |
| `invoke(` | `src/hooks/deal-intelligence/useWinLoss.ts` |
| `invoke(` | `src/hooks/dialer/useClickToCall.ts` |
| `invoke(` | `src/hooks/dialer/usePowerDialer.ts` |
| `invoke(` | `src/hooks/email/useComposeEmail.ts` |
| `invoke(` | `src/hooks/email/useFailedDrafts.ts` |
| `invoke(` | `src/hooks/engagement/useAccountEngagement.ts` |
| `invoke(` | `src/hooks/engagement/useBulkComposer.ts` |
| `invoke(` | `src/hooks/engagement/useEmailEngagementScore.ts` |
| `invoke(` | `src/hooks/engagement/useEngagementScore.ts` |
| `invoke(` | `src/hooks/engagement/useSendTimeOptimization.ts` |
| `invoke(` | `src/hooks/executive-briefing/useGenerateBriefing.ts` |
| `invoke(` | `src/hooks/forecast/useRevenueForecast.ts` |
| `sendPush` | `src/hooks/gamification/useLevelUpCelebration.ts` |
| `invoke(` | `src/hooks/multichannel/useChannelCredentials.ts` |
| `invoke(` | `src/hooks/nlq/useNLQ.ts` |
| `invoke(` | `src/hooks/pipeline-pulse/usePipelinePulse.ts` |
| `invoke(` | `src/hooks/pipeline-pulse/useQuickAction.ts` |
| `invoke(` | `src/hooks/purchase-intelligence/usePurchaseIntelligence.ts` |
| `invoke(` | `src/hooks/race/useRaceCommentary.ts` |
| `invoke(` | `src/hooks/race/useRacePowerups.ts` |
| `invoke(` | `src/hooks/race/useRaceTrigger.ts` |
| `notify` | `src/hooks/race/useSessionDuration.ts` |
| `invoke(` | `src/hooks/race/useStartRaceSeason.ts` |
| `invoke(` | `src/hooks/reporting/useReportExecution.ts` |
| `invoke(` | `src/hooks/reporting/useReportSchedules.ts` |
| `invoke(` | `src/hooks/reporting/useTriggerScheduledReport.ts` |
| `invoke(` | `src/hooks/revenue/useQuotaAttainment.ts` |
| `invoke(` | `src/hooks/revenue/useRevenueIntelligenceHub.ts` |
| `invoke(` | `src/hooks/revenue/useWinProbabilityCalibration.ts` |
| `invoke(` | `src/hooks/revenue-intelligence/useForecastAccuracy.ts` |
| `invoke(` | `src/hooks/revenue-intelligence/useRevenueForecast.ts` |
| `sendNotification` | `src/hooks/sales/useSalesEnablement.ts` |
| `notify_sales_email` | `src/hooks/sales/useSalespeople.ts` |
| `notify_sales_in_app` | `src/hooks/sales/useSalespeople.ts` |
| `invoke(` | `src/hooks/scoring/useExplainBatch.ts` |
| `invoke(` | `src/hooks/scoring/useLeadScoreExplanation.ts` |
| `invoke(` | `src/hooks/semantic/useIndexEntity.ts` |
| `invoke(` | `src/hooks/sequences/useAIEmailComposer.ts` |
| `invoke(` | `src/hooks/sequences/useEnrollContacts.ts` |
| `invoke(` | `src/hooks/sequences/usePromoteWinners.ts` |
| `invoke(` | `src/hooks/sequences/useSendTimeOptimization.ts` |
| `invoke(` | `src/hooks/voice/transcricaoNoServidor.ts` |
| `invoke(` | `src/hooks/win-loss/useAsyncReplayQueue.ts` |
| `invoke(` | `src/hooks/win-loss/useAtRiskFromPatterns.ts` |
| `invoke(` | `src/hooks/win-loss/useInsightExplanation.ts` |
| `invoke(` | `src/hooks/win-loss/useLossCoaching.ts` |
| `invoke(` | `src/hooks/win-loss/useRunWinLossAnalysis.ts` |
| `invoke(` | `src/hooks/win-loss/useWebhookDeadLetters.ts` |
| `invoke(` | `src/hooks/win-loss/useWebhookDeliveries.ts` |
| `invoke(` | `src/lib/security/ipGate.ts` |
| `invoke(` | `src/pages/AdminAlertasChurn.tsx` |
| `invoke(` | `src/pages/AdminFilaTarefasAutomaticas.tsx` |
| `invoke(` | `src/pages/AdminSaudeSecrets.tsx` |
| `invoke(` | `src/pages/Cadencias.tsx` |
| `sendWhatsApp` | `src/pages/FollowUpInteligente.tsx` |
| `invoke(` | `src/pages/HistoricoDesafiosDiarios.tsx` |
| `notifyingId` | `src/pages/InactivityTriggers.tsx` |
| `sendNotification` | `src/pages/InactivityTriggers.tsx` |
| `notify_at_risk_goals` | `src/pages/Notificacoes.tsx` |
| `notify_inactive_clients` | `src/pages/Notificacoes.tsx` |
| `notify_stagnant_deals` | `src/pages/Notificacoes.tsx` |
| `notify` | `src/pages/RaceArenaHub.tsx` |
| `invoke(` | `src/services/clientService.ts` |
| `invoke(` | `src/services/knownDeviceService.ts` |
| `notify` | `supabase/functions/_shared/canonical-hardening_contract_test.ts` |
| `notify` | `supabase/functions/_shared/contract-registry.ts` |
| `fcm.` | `supabase/functions/_shared/contratos-de-entrada_422_contract_test.ts` |
| `notify` | `supabase/functions/_shared/gate_de_autenticacao_contract_test.ts` |
| `notify` | `supabase/functions/_shared/operational-cron-auth_contract_test.ts` |
| `notify` | `supabase/functions/access-denied-alerts/index.ts` |
| `resend.emails.send` | `supabase/functions/access-denied-alerts/index.ts` |
| `notify_sales_email` | `supabase/functions/broadcast-sale-notification/index.ts` |
| `notify_sales_in_app` | `supabase/functions/broadcast-sale-notification/index.ts` |
| `resend.emails.send` | `supabase/functions/broadcast-sale-notification/index.ts` |
| `notifyError` | `supabase/functions/campaign-health-alert/index.ts` |
| `notifyEmail` | `supabase/functions/check-lead-sla/index.ts` |
| `resend.emails.send` | `supabase/functions/check-lead-sla/index.ts` |
| `notifyError` | `supabase/functions/check-quote-expiration/index.ts` |
| `notify_failed` | `supabase/functions/check-quote-expiration/index.ts` |
| `slack.attempted` | `supabase/functions/deal-risk-digest/index.ts` |
| `slack.error` | `supabase/functions/deal-risk-digest/index.ts` |
| `slack.ok` | `supabase/functions/deal-risk-digest/index.ts` |
| `notify` | `supabase/functions/detect-stuck-deals/cron-e-botoes-auth_test.ts` |
| `notify_sales_email` | `supabase/functions/detect-stuck-deals/cron-e-botoes-auth_test.ts` |
| `notify_sales_in_app` | `supabase/functions/detect-stuck-deals/cron-e-botoes-auth_test.ts` |
| `notify` | `supabase/functions/detect-stuck-deals/cron_e_botoes_auth_test.ts` |
| `notify_sales_email` | `supabase/functions/detect-stuck-deals/cron_e_botoes_auth_test.ts` |
| `notify_sales_in_app` | `supabase/functions/detect-stuck-deals/cron_e_botoes_auth_test.ts` |
| `.add('high'` | `supabase/functions/detect-winloss-at-risk/scenarios_test.ts` |
| `notify` | `supabase/functions/error-log-alerter/index.ts` |
| `notifyAuthUserId` | `supabase/functions/execute-workflow/actions.ts` |
| `notifyAuthUserId` | `supabase/functions/execute-workflow/index.ts` |
| `notify_sales_email` | `supabase/functions/external-db-bridge/index.ts` |
| `notify_sales_in_app` | `supabase/functions/external-db-bridge/index.ts` |
| `invoke(` | `supabase/functions/extract-committee-from-call/index.ts` |
| `invoke(` | `supabase/functions/mfa-sms-code/index.ts` |
| `invoke(` | `supabase/functions/mine-win-loss-patterns/index.ts` |
| `notify` | `supabase/functions/mine-win-loss-patterns/index.ts` |
| `resend.emails.send` | `supabase/functions/new-device-alert/index.ts` |
| `notify` | `supabase/functions/notify-critical-pattern/index.ts` |
| `notify_critical_pattern_failed` | `supabase/functions/notify-critical-pattern/index.ts` |
| `notify` | `supabase/functions/notify-quote-conversion/index.ts` |
| `notify` | `supabase/functions/notify-ranking-position/index.ts` |
| `notify` | `supabase/functions/notify-v4-quote-status/index.ts` |
| `enqueue(` | `supabase/functions/personal-assistant-stream/fallback.ts` |
| `enqueue(` | `supabase/functions/personal-assistant-stream/index.ts` |
| `invoke(` | `supabase/functions/process-cadence-tasks/index.ts` |
| `invoke(` | `supabase/functions/process-scheduled-sends/index.ts` |
| `notify` | `supabase/functions/publish-client-to-singu/index.ts` |
| `resend.emails.send` | `supabase/functions/sdr-consecutive-alerts/index.ts` |
| `sendNotification` | `supabase/functions/sdr-consecutive-alerts/index.ts` |
| `notify_at_risk_goals` | `supabase/functions/send-alert-notifications/index.ts` |
| `notify_inactive_clients` | `supabase/functions/send-alert-notifications/index.ts` |
| `notify_stagnant_deals` | `supabase/functions/send-alert-notifications/index.ts` |
| `resend.emails.send` | `supabase/functions/send-alert-notifications/index.ts` |
| `invoke(` | `supabase/functions/send-multichannel-message/authz_test.ts` |
| `resend.emails.send` | `supabase/functions/send-password-reset/index.ts` |
| `invoke(` | `supabase/functions/send-quote-to-client/index.ts` |
| `invoke(` | `supabase/functions/send-quote-to-client/regras_do_orcamento_test.ts` |
| `invoke(` | `supabase/functions/send-transactional-email/callers_test.ts` |
| `invoke(` | `supabase/functions/sequence-runner/index.ts` |
| `invoke(` | `supabase/functions/winloss-webhook-replay/index.ts` |
| `notify_at_risk_goals` | `supabase/migrations/20251213010319_3edab12d-13d1-46fb-bdb6-e1a8edac611a.sql` |
| `notify_inactive_clients` | `supabase/migrations/20251213010319_3edab12d-13d1-46fb-bdb6-e1a8edac611a.sql` |
| `notify_stagnant_deals` | `supabase/migrations/20251213010319_3edab12d-13d1-46fb-bdb6-e1a8edac611a.sql` |
| `notify_critical_moment_created` | `supabase/migrations/20260417202813_6803938d-e003-42c1-8b38-f8515132e8f5.sql` |
| `notify` | `supabase/migrations/20260420210849_5e5fd280-33bb-4015-9d44-9aea02b83b83.sql` |
| `notify_critical_winloss_pattern` | `supabase/migrations/20260420210849_5e5fd280-33bb-4015-9d44-9aea02b83b83.sql` |
| `notify_email` | `supabase/migrations/20260508141126_292b6f0c-6a25-4221-b648-8a5e4e4f3585.sql` |
| `notify_push` | `supabase/migrations/20260508141126_292b6f0c-6a25-4221-b648-8a5e4e4f3585.sql` |
| `notify_asset_ai_status` | `supabase/migrations/20260511193055_5e3b9a97-97de-4f2d-af49-4b5fc1d4672c.sql` |
| `notify_asset_influence_boost` | `supabase/migrations/20260511193055_5e3b9a97-97de-4f2d-af49-4b5fc1d4672c.sql` |
| `notify` | `supabase/migrations/20260512162448_b9eaf42a-cff1-4a89-97f7-ef4de13a96e7.sql` |
| `notify` | `supabase/migrations/20260512192519_769ada8c-cdd4-4329-a74f-b884464f38bf.sql` |
| `notify_sale_completion` | `supabase/migrations/20260512192519_769ada8c-cdd4-4329-a74f-b884464f38bf.sql` |
| `notify_sale_completion` | `supabase/migrations/20260512192535_e29eeb89-47d4-42fc-8bb8-1d358014d73d.sql` |
| `notify_sale_completion` | `supabase/migrations/20260512192603_9ecb3ed1-a9bf-4da5-8fbb-f5f524f305ba.sql` |
| `notify` | `supabase/migrations/20260512192931_a3224c81-646c-41f5-9efe-bf59c6850c9c.sql` |
| `notify_sale_completion` | `supabase/migrations/20260512192931_a3224c81-646c-41f5-9efe-bf59c6850c9c.sql` |
| `notify_sales_email` | `supabase/migrations/20260512213243_8e4190b5-be17-4171-bb9c-614b97b107a7.sql` |
| `notify_sales_in_app` | `supabase/migrations/20260512213243_8e4190b5-be17-4171-bb9c-614b97b107a7.sql` |
| `notify_asset_ai_status` | `supabase/migrations/20260513192607_6ac577a4-6ab2-4c3e-b5c7-656f81de14b1.sql` |
| `notify_critical_winloss_pattern` | `supabase/migrations/20260514211202_a6925846-148b-41a2-a354-f5391d6c5051.sql` |
| `notify_critical_moment_created` | `supabase/migrations/20260619143950_d6aae558-c974-4edc-b5e5-6e64b8ab8be0.sql` |
| `notify_critical_winloss_pattern` | `supabase/migrations/20260619143950_d6aae558-c974-4edc-b5e5-6e64b8ab8be0.sql` |
| `notify_salesperson_on_bonus_paid` | `supabase/migrations/20260723132212_21cd0f38-cda7-4ffd-9fff-31d375ce1722.sql` |
| `notify` | `supabase/migrations/20260723145549_1d9beb05-6f0b-4c9e-8f9f-985fc1c9d301.sql` |
| `notify` | `supabase/migrations/20260831170000_secure_operational_edge_crons.sql` |
| `notify` | `supabase/migrations/20260910153000_reconcile_operational_edge_crons.sql` |
| `notify` | `supabase/migrations/20261001144000_schedule_wal_and_webhook_health_crons.sql` |
| `notify` | `supabase/migrations/20261002010000_webvitals_regression_alert_cron.sql` |
| `notify` | `supabase/migrations/20261013120000_agenda_crons_maquina_vendas.sql` |
| `notify` | `supabase/migrations/20261013170000_bitrix24_sync_cron.sql` |
| `notify` | `supabase/migrations/20261014000000_gamificacao_server_side.sql` |
| `notify` | `supabase/migrations/20261014000001_fix_allowlist_bitrix24_gamificacao.sql` |
| `notify_sale_completion` | `supabase/migrations/20261027120000_sales_status_canonizacao_rpcs.sql` |
| `notify_sale_completion` | `supabase/migrations/20261027210000_r3_db_kpis_fixes.sql` |
| `notify` | `supabase/migrations/20261112224500_fix_agenda_crons_maquina_vendas.sql` |
| `notify` | `supabase/migrations/20261122000000_schedule_semantic_reindex_cron.sql` |
| `notify` | `supabase/migrations/20261124120000_retry_trigger_internal_edge_job.sql` |
| `notify` | `supabase/migrations/20261124130000_reconcilia_retry_edge_jobs.sql` |
| `notify` | `supabase/migrations/20261125110000_espalha_schedules_cron_evita_startup_timeout.sql` |
| `notify` | `supabase/migrations/20261126090000_champions_supply_outbox.sql` |
| `notify` | `supabase/migrations/20261128130000_analise_credito_primeira_venda.sql` |
| `notify` | `supabase/migrations/20261201234500_winloss_webhook_outbox.sql` |
| `notify` | `supabase/migrations/20261208460000_crons_customer_success.sql` |
| `notify` | `supabase/migrations/20261208530000_webhook_outbox_generico.sql` |
| `notify` | `supabase/migrations/20261209015000_allowlist_de_cron_vira_tabela.sql` |
| `notify_sale_completion` | `supabase/migrations/20261219110000_award_bonus_valida_trigger_condition_no_servidor.sql` |
| `notify` | `supabase/migrations/20261219650000_webhook_deliveries_reenvio.sql` |
| `notify` | `supabase/migrations/20261219731000_callback_v4_status_completos_para_o_gifts.sql` |
| `notify` | `supabase/migrations/20261219760000_v4_callback_no_contrato_do_gifts.sql` |
| `notify_sale_completion` | `supabase/migrations/20270248000000_religa_aviso_de_venda_fechada.sql` |
| `notify` | `supabase/migrations/20270292000000_auditoria_conversao_so_com_quote_existente.sql` |
| `notify_asset_ai_status` | `supabase/migrations/20270314000000_vendedor_ve_o_que_e_dele.sql` |
| `notify_asset_influence_boost` | `supabase/migrations/20270314000000_vendedor_ve_o_que_e_dele.sql` |
| `notify_rank_overtake` | `supabase/migrations/20270320000000_arena_metas_progressivas_e_ultrapassagem.sql` |
| `notify_rank_overtake` | `supabase/migrations/20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql` |
| `notify_sale_completion` | `supabase/migrations/20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao.sql` |
| `notify` | `tests/migrations/canonical_hardening_contract_test.ts` |

## N. Regras citadas em comentários do código

| Comentário | Arquivo |
|---|---|
| apenas quando o teste falha definitivamente (Playwright já descarta | `playwright.config.ts` |
| Page-level smoke tests — all pages must load with correct title/heading | `playwright.config.ts` |
| `vendor-????????.js` casa apenas o hash de 8 chars, excluindo os | `vite.config.ts` |
| sobrar no pacote publicado — e a remocao nao pode depender do token existir. | `vite.config.ts` |
| Somente exportações em PDF e o assistente de IA carregado via React.lazy() | `vite.config.ts` |
| regra o Rollup o alocava dentro de vendor-pdf, arrastando 591 KB de | `vite.config.ts` |
| shadcn/ui: primitivas geradas, sem lógica de negócio própria. | `vitest.config.ts` |
| // Registro do Service Worker (produção apenas — um SW em dev cacheia chunks | `public/register-sw.js` |
| Mesmas regras de validação do formulário de criação (ActivityLogForm). | `src/components/activities/ActivityEditDialog.tsx` |
| * Marca a taxa como fora do limite só depois de ler o limiar do usuário: | `src/components/activities/ActivityEffectiveness.tsx` |
| um limite que o gestor nunca configurou. | `src/components/activities/ActivityEffectiveness.tsx` |
| Falha de leitura NAO pode virar 0,0% em toda a coluna: o gestor avaliaria | `src/components/activities/ActivityEffectiveness.tsx` |
| Falha de leitura NAO pode virar 'Nenhuma atividade registrada': o | `src/components/activities/ActivityList.tsx` |
| Falha de leitura NAO pode virar nove cartoes com zero: o SDR concluiria | `src/components/activities/ActivityStats.tsx` |
| Regra real: gap entre líder e lanterna indica desempenho disperso | `src/components/activities/ArenaAITips.tsx` |
| Limiar não lido não pode virar limiar de fábrica na tela: o gestor acharia | `src/components/activities/SDRAlertSettings.tsx` |
| * Painel das entregas que o sistema deve ao mundo de fora. | `src/components/admin/AdminFilasTravadas.tsx` |
| Lê `rate_limit_logs` (RLS: só admin/gestor), que é onde `_shared/rate-limit.ts` | `src/components/admin/BloqueiosWebhookOrcamentos.tsx` |
| três primeiras devolvem vazio e as duas últimas devolvem erro de permissão. | `src/components/admin/PlatformDiagnosticsPanel.tsx` |
| chunked-in-safe: no máximo dois ids (vendedor e login) | `src/components/admin/churn/ChurnHistoryChart.tsx` |
| * Limite acima do qual o sistema deve alertar (rollbacks/min). */ | `src/components/admin/connections/DbRollbackRatePanel.tsx` |
| de exibicao) fora de ABCAnalysis, que ja opera no limite do ratchet de | `src/components/analytics/ABCMatrixShift.tsx` |
| Falha de leitura NAO pode virar 'nenhum cliente em risco de churn': o | `src/components/analytics/ChurnPredictionPanelConectado.tsx` |
| Venda apagada (soft delete) NAO pode contar como retencao: sem o | `src/components/analytics/CohortAnalysis.tsx` |
| causa de negocio que o time ja excluiu. | `src/components/analytics/CohortAnalysis.tsx` |
| Falha de leitura NAO pode virar 'Dados insuficientes': o dono | `src/components/analytics/CohortAnalysis.tsx` |
| Venda apagada (soft delete) NAO pode entrar no LTV: sem o filtro | `src/components/analytics/LTVBySegment.tsx` |
| segmento somavam negocio que o time ja excluiu. | `src/components/analytics/LTVBySegment.tsx` |
| Falha de leitura NAO pode virar 'Dados insuficientes': o dono | `src/components/analytics/LTVBySegment.tsx` |
| chunked-in-safe: leadIds já capados por .limit() upstream | `src/components/analytics/LeadSLAMonitor.tsx` |
| admin/manager) — o seletor espelha a mesma regra para não oferecer 403. | `src/components/assistant/SalesAssistantChat.tsx` |
| que o LIMIT 1 sem filtro que rodava antes. | `src/components/atoms/SystemHealthBadge.tsx` |
| * Admin, gestor ou Coordenador Comercial (decide desconto acima da alcada). */ | `src/components/auth/ProtectedRoute.tsx` |
| SessionManager, que aparece apenas na tela de Segurança, então quem não | `src/components/auth/SessionIdleGuard.tsx` |
| Daily Required */} | `src/components/bi/BIProjectionCard.tsx` |
| Ranking completo para exportação (sem limite) | `src/components/bi/ChurnOverdueRankingCard.tsx` |
| Validation before save | `src/components/cadences/CadenceStepRow.tsx` |
| Ancora do prazo: do envio do orcamento ou do vencimento da proposta | `src/components/cadences/CadenceStepRow.tsx` |
| Push/e-mail do template ligado à regra. Destinatário, texto e janela são | `src/components/cadences/TodaysCadenceTasks.tsx` |
| resolvidos no servidor a partir da tarefa; falha aqui não desfaz a regra. | `src/components/cadences/TodaysCadenceTasks.tsx` |
| Filtra apenas cadências de quote_followup ativas | `src/components/cadences/quote/EnrollQuoteCadenceDialog.tsx` |
| Extracted to keep the main component below the 400-LoC limit. | `src/components/clients/Client360ViewHelpers.ts` |
| O bloco de totais mostrava "Subtotal Bruto", "Desconto de | `src/components/clients/OrderDetailsDialog.tsx` |
| carregam apenas a média, e só das três piores métricas de cada vendedor. | `src/components/coaching/opportunities/CoachingTeamBenchmarksCard.tsx` |
| * Orçamento, cliente e valor a que a exceção se refere (só existe em pedido mínimo). */ | `src/components/comercial/FilaDeExcecoesDeFrete.tsx` |
| trilha: aprovar ou recusar uma exceção de prazo não deixava rastro visível de quem | `src/components/comercial/HistoricoDaExcecao.tsx` |
| * Market Intel da Arena: mostra apenas dados reais de concorrentes | `src/components/competitive/FeatureComparison.tsx` |
| objecao, inclusive prazo e concorrencia (N006 da auditoria de 05/12). | `src/components/conversational/NeuralSentimentTimeline.tsx` |
| * Escolhe a mencao a concorrente que o cartao de battle card deve usar numa | `src/components/conversational/intentHelpers.ts` |
| * Regra: entre as mencoes que tem battle_card_id, vence a mais proxima do | `src/components/conversational/intentHelpers.ts` |
| Era "Validar Health Score": não existe validação de health de conta | `src/components/customer-success/CustomerSuccessHub.tsx` |
| e a validação de intervalo viviam duplicadas dentro do componente; aqui têm | `src/components/customer-success/cs360HubUtils.ts` |
| a mesma regra (início nunca depois do fim) não precise ser relida no meio do | `src/components/customer-success/cs360HubUtils.ts` |
| * Regra única de "este pedido aparece no modal de status?": pertence ao bucket | `src/components/customer-success/cs360HubUtils.ts` |
| envio de email estava parado. Sem permissao de leitura, nao ha o que exibir. | `src/components/dashboard/IntegrationStatusPanel.tsx` |
| Enquanto o papel nao resolve, e para quem nao pode ler os logs, nao renderiza | `src/components/dashboard/IntegrationStatusPanel.tsx` |
| Falha de leitura NAO pode virar "sem telemetria": a serie | `src/components/dashboard/PeriodTrendChart.tsx` |
| (probabilidade 1) e cancelled, inflando a projeção com negócio já fechado. | `src/components/dashboard/salesForecast.ts` |
| * Workspace de um negócio: comitê, qualificação MQL, inspeções, sinais de risco e insights de IA. */ | `src/components/deal-workspace/DealWorkspacePanel.tsx` |
| * Escolha do negócio + workspace dele (entrada da aba "Workspace do deal" em Inteligência de Deals). */ | `src/components/deal-workspace/DealWorkspaceSelector.tsx` |
| passa do limite ou não mudou nada (nesses casos não há o que salvar). | `src/components/filters/nomeDoFiltro.ts` |
| Generate 7-day mini heatmap data (must be before early returns) | `src/components/gamification/StreakWidget.tsx` |
| * Quando a tela PODE celebrar — e quando não pode. | `src/components/gamification/decidirCelebracao.ts` |
| `payload.old` **somente a chave primária** — `total_xp` vem `undefined`. | `src/components/gamification/decidirCelebracao.ts` |
| * Mesma regra de falha fechada do level-up: sem o valor antigo (REPLICA | `src/components/gamification/decidirCelebracao.ts` |
| * Coordenação sem o menu de gestão: a fila de pedido abaixo do mínimo. */ | `src/components/layout/sidebar/sidebarMenuData.ts` |
| * Criar e editar regra de roteamento de lead. | `src/components/lead-routing/RoutingRuleDialog.tsx` |
| Sem regra, `auto_assign_lead` não tem o que aplicar e o roteamento | `src/components/lead-routing/RoutingRuleDialog.tsx` |
| valor fá-la-ia levantar "Estratégia de regra não suportada". | `src/components/lead-routing/RoutingRuleDialog.tsx` |
| guarda UF do cliente, então regra com UF preenchida não casa com nada | `src/components/lead-routing/RoutingRuleDialog.tsx` |
| (migration 20261202060000). Oferecer o campo seria oferecer uma regra morta. | `src/components/lead-routing/RoutingRuleDialog.tsx` |
| * Quando informada, o diálogo edita esta regra em vez de criar uma nova. */ | `src/components/lead-routing/RoutingRuleDialog.tsx` |
| Valor ou percentual: o barramento do Financeiro só leva o percentual (mesma regra do banco). | `src/components/orders/CondicoesDoFinanceiroCard.tsx` |
| máximo. `deriveTrackingStages` devolve um índice por chave, sem rótulo nem | `src/components/orders/OrderTrackingBoard.tsx` |
| * O que entra aqui cai na fila de /politica-prazo ou /politica-frete, onde a | `src/components/orders/PedirExcecaoComercial.tsx` |
| gestão comercial aprova ou recusa; exceção de prazo passa a contar no painel | `src/components/orders/PedirExcecaoComercial.tsx` |
| Preferência salva só vale se o papel atual tiver permissão para o modo. | `src/components/organisms/AppSidebar.tsx` |
| validação final é do banco (bulk_transition_sale_status), que devolve o que | `src/components/pipeline/BulkStageBar.tsx` |
| negócio de outro vendedor e redução de valor acima da alçada. | `src/components/pipeline/DealCard.tsx` |
| Date + historico do negocio. A timeline so consulta o banco quando | `src/components/pipeline/DealCard.tsx` |
| * Negócio que acabou de ir para "Perdido"; `null` fecha o diálogo. */ | `src/components/pipeline/MotivoDePerdaDialog.tsx` |
| falha (sem permissão, rede): aí não dá para prender a pessoa numa tela que | `src/components/pipeline/MotivoDePerdaDialog.tsx` |
| A RLS filtra a linha sem devolver erro: zero linhas é falta de permissão, ou outra pessoa definiu antes. | `src/components/pipeline/VendedorDaVendaDialog.tsx` |
| * Venda sem vendedor não pode ser ganha: a tela pergunta quem vendeu antes de mudar a etapa. */ | `src/components/pipeline/VendedorDaVendaDialog.tsx` |
| * Este módulo é a regra de negócio do registro: vocabulário dos motivos, | `src/components/pipeline/motivoDePerda.ts` |
| validação, e a montagem da atualização. Puro, para ter teste próprio. | `src/components/pipeline/motivoDePerda.ts` |
| concorrente que levou o negócio e a observação continuam opcionais. | `src/components/pipeline/motivoDePerda.ts` |
| * Quem levou o negócio, quando se sabe. Opcional. */ | `src/components/pipeline/motivoDePerda.ts` |
| de destino é a do cartão solto — a versão vai sempre do negócio ARRASTADO, | `src/components/pipeline/useBoardDrag.ts` |
| * Sensor + drag/drop + negócio ativo do board, num lugar só. | `src/components/pipeline/useBoardInteractions.ts` |
| * KeyboardSensor junto do PointerSensor: sem ele, mover negócio de etapa só | `src/components/pipeline/useBoardSensors.ts` |
| funciona com mouse — e mover negócio de etapa é a ação central do pipeline. | `src/components/pipeline/useBoardSensors.ts` |
| TabsList escondida — usada apenas para a11y (linkagem tab↔panel) */} | `src/components/playbooks/PlaybooksManager.tsx` |
| * Win-rate medido na faixa de ~0% de desconto (0-1). */ | `src/components/pricing/DiscountOptimizer.tsx` |
| * Variação de win-rate por ponto percentual de desconto (slope medido). */ | `src/components/pricing/DiscountOptimizer.tsx` |
| Desconto que maximiza lucro esperado sob o modelo medido | `src/components/pricing/DiscountOptimizer.tsx` |
| * Diz, no detalhe do orcamento, se o desconto cabe na alcada do vendedor que | `src/components/quotes/AvaliacaoDaAlcadaDoDesconto.tsx` |
| * Limite conhecido, que esta no banco e nao aqui: o gatilho | `src/components/quotes/AvaliacaoDaAlcadaDoDesconto.tsx` |
| `quotes_trava_desconto_acima_da_alcada` perdoa o desconto ja aprovado | `src/components/quotes/AvaliacaoDaAlcadaDoDesconto.tsx` |
| * Percentual de desconto do orcamento (0–100). */ | `src/components/quotes/AvaliacaoDaAlcadaDoDesconto.tsx` |
| A RPC recusa percentual fora de 0–100 (`percentual_invalido`), e desconto | `src/components/quotes/AvaliacaoDaAlcadaDoDesconto.tsx` |
| domain-boundary-ok: mesmo pedido de exceção que o pedido já usa para frete e prazo. | `src/components/quotes/ExcecaoDePedidoMinimo.tsx` |
| * Orçamento abaixo do pedido mínimo: diz a regra e, quando ela barra, abre o pedido de | `src/components/quotes/ExcecaoDePedidoMinimo.tsx` |
| * Recusa pela regra do orçamento (pedido mínimo), antes de tentar os canais. */ | `src/components/quotes/QuoteCard.tsx` |
| Barrado pelo mínimo: o banco já abriu a solicitação. | `src/components/quotes/QuoteCard.tsx` |
| Aparece somente se houver eventos. Posicionado no rodapé, acima do MiniMap. | `src/components/race/BroadcastOverlay.tsx` |
| * Limite máximo (em fração) para exibir o badge — padrão 5%. */ | `src/components/race/LeaderGapIndicator.tsx` |
| * Nome do piloto em pit (mostra apenas o primeiro). */ | `src/components/race/PitLane.tsx` |
| ===== Número do piloto (renderizado apenas quando explicitamente passado > 0) ===== */} | `src/components/race/RaceCar.tsx` |
| * Memoizado com comparator custom: re-renderiza apenas quando props visualmente | `src/components/race/RaceCar.tsx` |
| eventos da corrida. Cada item entra com fade + slide e expira após 12s. | `src/components/race/RaceEventTicker.tsx` |
| ---------- Parser mínimo + amostragem De Casteljau ---------- | `src/components/race/raceTrackHelpers.ts` |
| NÃO impede um carro de estar em duas equipes da mesma temporada: essa regra é | `src/components/race/admin/escuderias.ts` |
| borda branca fina visível (limite interno do curb) */} | `src/components/race/track/TrackAsphalt.tsx` |
| validação do formulário, cálculo de next_run_at e links internos. | `src/components/reporting/reportSchedulePure.ts` |
| Retorna null se a regra for inválida. | `src/components/reporting/reportSchedulePure.ts` |
| Base: apenas vendas ganhas com custo conhecido — vendedores sem custo não aparecem. | `src/components/reports/sales/SalesMarkupRankingTable.tsx` |
| * Correção de cliente e produto de um negócio da própria carteira. Grava pela | `src/components/sales/CorrigirNegocioDialog.tsx` |
| RPC update_own_sale, que recusa negócio de outro vendedor. | `src/components/sales/CorrigirNegocioDialog.tsx` |
| * Convite para criar a primeira passkey, exibido só depois do login e apenas | `src/components/security/PasskeyOnboardingPrompt.tsx` |
| Permission Denied Warning */} | `src/components/security/PushNotificationSettings.tsx` |
| public.mark_entity_for_reindex autoriza (os demais recebem 'forbidden'). | `src/components/semantic/ReindexEntityButton.tsx` |
| * Valor dos Selects quando a regra não restringe aquele campo. */ | `src/components/settings/FollowUpTerritoryRules.tsx` |
| * O curinga do admin não pode ser revogado por esta tela. | `src/components/settings/PermissionMatrix.tsx` |
| * `src/hooks/usePermissions.ts` lê a permissão `*` como acesso total; sem esta | `src/components/settings/PermissionMatrix.tsx` |
| Writes agregados em até 2 queries (evita N+1 por permissão). | `src/components/settings/PermissionMatrix.tsx` |
| A permissão curinga '*' (migration 20261202200000) é sentinela de | `src/components/settings/PermissionMatrix.tsx` |
| mecanismo, não uma permissão a conceder. Contá-la no total faria os | `src/components/settings/PermissionMatrix.tsx` |
| Grupo onde toda permissão é travada (o curinga do admin) não | `src/components/settings/PermissionMatrix.tsx` |
| Permissão curinga (`*`) cadastrada por | `src/components/settings/PermissionRoleCards.tsx` |
| consome: estágio, faixa de aviso, limite máximo e se está ativa (description | `src/components/sla/NovaPoliticaSLADialog.tsx` |
| o seletor espelha a mesma regra para não oferecer um responsável que dá erro. | `src/components/tasks/CreateTaskDialog.tsx` |
| busca/limite e age em lote: marcar como revisado ou gerar tarefa so dos | `src/components/tasks/ForgottenDealsInbox.tsx` |
| Validation: must have exactly 2 Closers | `src/components/teams/CreateTeamDialog.tsx` |
| * Percentual de comissão do vendedor (ex.: 5 para 5%). */ | `src/components/vendedor/RunRateProjectionCard.tsx` |
| Comissão projetada no bolso do vendedor */} | `src/components/vendedor/RunRateProjectionCard.tsx` |
| eventos de negócio da tela não tinham produtor nenhum, e só o "test.ping" | `src/components/webhooks/FilaDeEventos.tsx` |
| Severidade — qual regra acionou e qual matriz produziu a action */} | `src/components/win-loss/RiskDebugPanel.tsx` |
| Falha em um chart/painel não derruba a página inteira — apenas a seção. | `src/components/win-loss/WinLossErrorBoundary.tsx` |
| * Bloco visível APENAS na impressão (CSS @media print). | `src/components/win-loss/WinLossPrintLayout.tsx` |
| faixas (win_calibration_buckets) e desvio por negócio aberto | `src/components/winloss/CalibracaoPorEtapaPanel.tsx` |
| gate de complexidade do CI (`npm run lint:complexity`, máximo 20). | `src/components/workflows/InspetorDeNo.tsx` |
| * Intervalo entre geocodificações (ms) — respeita rate limit Nominatim */ | `src/config/constants.ts` |
| ===== VALIDAÇÃO ===== | `src/constants/index.ts` |
| constraint, so revenue/conversion logic must treat them uniformly. Single | `src/constants/index.ts` |
| banco — apenas 'won'/'lost'). Centraliza as comparações de resultado. | `src/constants/index.ts` |
| Portão de IP do login: usa a mesma regra de `is_ip_blocked`/`is_ip_whitelisted` | `src/contexts/AuthContext.tsx` |
| - Executa apenas quando o dashboard exibido pertence ao usuário autenticado | `src/hooks/useAutoAwardBonuses.ts` |
| Vendas barradas pela máquina de estados ou por permissão voltam em | `src/hooks/useBulkTransitionSales.ts` |
| obrigatoriedade é uma regra de negócio (não um CHECK no banco), o lote | `src/hooks/useBulkTransitionSales.ts` |
| Request notification permission on mount | `src/hooks/useCelebration.ts` |
| * Regra do bônus no momento da concessão (base do percentual). Opcional: awards antigos não têm. */ | `src/hooks/useCommissionBonusAwards.ts` |
| * Prazo por etapa ABERTA do pipeline, usado SO quando `sla_policies` nao | `src/hooks/useDealSLAs.ts` |
| * `won` e `lost` sairam daqui: negocio ganho ou perdido nao tem prazo a | `src/hooks/useDealSLAs.ts` |
| * Linha de `sla_policies` que o painel precisa para calcular o prazo. */ | `src/hooks/useDealSLAs.ts` |
| entao mudar o prazo na tela nao mudava nada no painel. | `src/hooks/useDealSLAs.ts` |
| (prazo zero faria o painel marcar 150% de uso em qualquer negocio). Sem | `src/hooks/useDealSLAs.ts` |
| * Status de SLA de cada negocio aberto. Negocio em etapa sem prazo | `src/hooks/useDealSLAs.ts` |
| RLS filtra a linha sem erro: nenhuma linha afetada = sem permissão | `src/hooks/useDigitalSignatures.ts` |
| RLS filtra a linha sem erro: nenhuma linha afetada = sem permissão | `src/hooks/useDigitalSignatures.ts` |
| Gera todos os dias do período no fuso do negócio, o mesmo de | `src/hooks/useEvolutionCurves.ts` |
| - `clearDraft()` deve ser chamado após submit bem-sucedido. | `src/hooks/useFormDraft.ts` |
| Estágios de prospecção que existiam na coluna mas não tinham regra: | `src/hooks/useInactiveDeals.ts` |
| Allowlist no lugar do NOT IN ("closed"): os estágios que têm regra de | `src/hooks/useInactiveDeals.ts` |
| 'archived' e qualquer status novo da coluna sem regra, e não trazia | `src/hooks/useInactiveDeals.ts` |
| SEM .limit deliberadamente: Estoque.tsx calcula criticalCount/lowCount/ | `src/hooks/useInventory.ts` |
| * Calcula somente uma sugestão para a interface. A atribuição persistente de | `src/hooks/useLeadAssignment.ts` |
| leads deve passar pela RPC `auto_assign_lead`, que serializa a estratégia | `src/hooks/useLeadAssignment.ts` |
| do cliente, então `auto_assign_lead` passou a NÃO casar regra com UF | `src/hooks/useLeadRoutingEngine.ts` |
| Deixar o campo na tela criaria regra que nunca roteia nada. | `src/hooks/useLeadRoutingEngine.ts` |
| zero linha: sem conferir, desligar uma regra sem permissão aparecia | `src/hooks/useLeadRoutingEngine.ts` |
| como sucesso e a regra continuava valendo. | `src/hooks/useLeadRoutingEngine.ts` |
| - `local`: cliente sem negocio para pontuar no servidor — estimativa local | `src/hooks/useLeadScoring.ts` |
| - `local-fallback`: havia negocio para o servidor pontuar, mas a chamada a | `src/hooks/useLeadScoring.ts` |
| Limit batch size | `src/hooks/useLeadScoring.ts` |
| Cliente que tem negocio para o servidor pontuar so cai aqui quando o | `src/hooks/useLeadScoring.ts` |
| servidor nao respondeu: e degradacao, nao falta de negocio. | `src/hooks/useLeadScoring.ts` |
| Contrato do webhook aceita no máximo 500 dealIds por chamada. | `src/hooks/useLeadScoring.ts` |
| do e-mail anterior não pode sobrescrever o status do e-mail atual. | `src/hooks/useLoginRateLimiter.ts` |
| e-mail — a resposta tardia da primeira não pode sobrescrever a segunda). | `src/hooks/useLoginRateLimiter.ts` |
| Falha de fetch não pode parecer "MFA inativo" — expõe o erro. | `src/hooks/useMFA.ts` |
| * Negócio que acabou de ir para "Perdido" e ainda não tem motivo. | `src/hooks/useMotivoDePerda.ts` |
| Venda apagada (soft delete) nao pode contar na receita/rank do | `src/hooks/usePerformanceComparison.ts` |
| Bitrix24 — e disparava comissão/XP/probabilidade de fechamento ao arquivar. | `src/hooks/usePipeline.ts` |
| QueryClient global nao pode servir dados da sessao anterior. | `src/hooks/usePipelineVelocity.ts` |
| verde "Configuração salva com sucesso" com a regra da empresa | `src/hooks/usePortfolioSettings.ts` |
| Request notification permission | `src/hooks/usePushNotifications.ts` |
| Permissão concedida NÃO é inscrição push ativa: converter a falha em | `src/hooks/usePushNotifications.ts` |
| Quem responde se há inscrição é o pushManager, não a permissão. | `src/hooks/usePushNotifications.ts` |
| payload de `send-push-notification` (`data.category`) e por isso não pode | `src/hooks/usePushPreferences.ts` |
| * Verdadeiro quando o envio deve ser suprimido pelas preferências do usuário. | `src/hooks/usePushPreferences.ts` |
| aplica a mesma regra no servidor (`_shared/push-preferences.ts`). Sem este | `src/hooks/usePushPreferences.ts` |
| sem limite, o teto de 1000 linhas do PostgREST truncava silencioso. | `src/hooks/useQuotes.ts` |
| Agora o pedido ao Coordenador Comercial (prazo de 2h uteis, calculado no | `src/hooks/useQuotes.ts` |
| a negócio SEMPRE terminava em erro vermelho na tela — embora a | `src/hooks/useQuotes.ts` |
| * Abaixo do mínimo: a solicitação foi aberta e nada foi convertido. */ | `src/hooks/useQuotes.ts` |
| A função no banco cuida de: lock, idempotência, autorização, validação | `src/hooks/useQuotes.ts` |
| Hook para gerenciar configurações de rate limit | `src/hooks/useRateLimit.ts` |
| Hook para logs de rate limit | `src/hooks/useRateLimit.ts` |
| Hook para estatísticas de rate limit | `src/hooks/useRateLimit.ts` |
| de 5 minutos — o cliente não pode mais fazer UPDATE direto na tabela. | `src/hooks/useReauthentication.ts` |
| Erro de banco sobe como veio (é falha de infraestrutura, não de permissão). | `src/hooks/useRegistrarPerda.ts` |
| Tests must reference these instead of duplicating literals. | `src/hooks/useRetryMutation.ts` |
| Comissão pessoal (opcional — só populado quando commissionRate > 0) | `src/hooks/useRunRateProjection.ts` |
| * Comissão como fração (0.05 = 5%). Se omitido, campos de comissão vêm zerados. */ | `src/hooks/useRunRateProjection.ts` |
| Request notification permission on mount | `src/hooks/useSDRAlertNotifications.ts` |
| a mesma regra que a edge function usa no envio pelo servidor. | `src/hooks/useSDRAlertNotifications.ts` |
| Limit to recent activities for speed | `src/hooks/useSDRMetrics.ts` |
| retorno de `.select('id')`: sem isso, salvar sem permissão aparecia como | `src/hooks/useSLATracking.ts` |
| RLS que nega o UPDATE devolve 0 linhas sem erro: não pode virar "atualizado". | `src/hooks/useSavedFilters.ts` |
| a mesma regra que a edge function usa no envio pelo servidor. | `src/hooks/useSecurityAlertNotifications.ts` |
| `ip-gate` e decide pela mesma regra do `checkIP`. | `src/hooks/useSecurityMonitoring.ts` |
| Atualizar atividade da sessão — throttle: no máximo 1x a cada 10s | `src/hooks/useSessionManagement.ts` |
| * F2403 — lista de deals esquecidos (parado alem do limite) sem criar nada. | `src/hooks/useStagnantTasks.ts` |
| renovacao de token e a cada foco) e nao pode capturar o estado da 1a render. | `src/hooks/useSyncedSetting.ts` |
| O cache de módulo não expira sozinho: no logout/troca de conta a | `src/hooks/useUnreadNotificationsCount.ts` |
| A escolha era feita por `.order('role').limit(1)` — ordem alfabética, que só | `src/hooks/useUserRoles.ts` |
| Coordenador Comercial gere a regra comercial (frete, prazo) e aprova desconto acima da alcada. | `src/hooks/useUserRoles.ts` |
| Coordenação do Financeiro: só decide pedido abaixo do mínimo. | `src/hooks/useUserRoles.ts` |
| Falha de listagem não pode parecer "nenhuma passkey" — expõe erro. | `src/hooks/useWebAuthn.ts` |
| verifyOtp falhando não pode ser tratado como login bem-sucedido. | `src/hooks/useWebAuthn.ts` |
| * Antes da migration 20261208210000 os nove eventos de negócio oferecidos na | `src/hooks/useWebhookOutbox.ts` |
| zeros: uma falha de permissao ou de rede aparecia na tela como 'semana sem | `src/hooks/useWeeklyComparison.ts` |
| falha aqui não pode virar "falha ao enviar" (provocaria reenvio). | `src/hooks/useWhatsApp.ts` |
| porta de entrada: todo envio morria em "permission denied for table | `src/hooks/admin/useApprovalWorkflows.ts` |
| ela grava requester_id = auth.uid() e o prazo de 7 dias no servidor. | `src/hooks/admin/useApprovalWorkflows.ts` |
| regra em si vive no banco (decide_approval_request), não aqui. | `src/hooks/admin/useApprovalWorkflows.ts` |
| * Lançado quando o fluxo tem solicitações vinculadas e não pode ser excluído. */ | `src/hooks/admin/useApprovalWorkflows.ts` |
| * Fila da análise de crédito da primeira venda (regra da #761). | `src/hooks/admin/useCreditAnalysis.ts` |
| (public.ve_demonstracao, na regra de acesso das tabelas); aqui só se liga, desliga e avisa. | `src/hooks/admin/useDemonstracao.ts` |
| `forbidden`. GRANT EXECUTE para `authenticated` (linha 298). | `src/hooks/admin/useJsonbPiiScan.ts` |
| * Texto das duas telas que trocavam dado pessoal: só o que é verdade hoje, sem prometer análise nem prazo. */ | `src/hooks/admin/useJsonbPiiScan.ts` |
| Cliente, venda, pedido, comissão, meta e ranking mudaram juntos. | `src/hooks/admin/useMarcaDeTeste.ts` |
| - Limite defensivo de 30 registros para não pesar o Hub. | `src/hooks/assistant/useBriefingHistory.ts` |
| - staleTime alto pois histórico muda no máximo 1x por dia. | `src/hooks/assistant/useBriefingHistory.ts` |
| * Limite defensivo: um vendedor não gera centenas de nudges em 30 dias. */ | `src/hooks/assistant/useNudgeFeedbackStats.ts` |
| * Função pura e exportada para permitir teste direto da regra de agregação, | `src/hooks/assistant/useNudgeFeedbackStats.ts` |
| Check if MFA upgrade is required (AAL1 → AAL2) | `src/hooks/auth/useAuthForm.ts` |
| * Decisao pura: o usuario deve ser levado ao cadastro de fator? | `src/hooks/auth/useMfaEnforcement.ts` |
| regra ("carregando nao exige", "rota de cadastro nunca redireciona") e o que | `src/hooks/auth/useMfaEnforcement.ts` |
| 'name:<nome>' quando a venda nao tem cadastro) — a mesma regra que o | `src/hooks/bi/useABCAnalysis.ts` |
| As duas janelas so ganham rotulo quando ambas tem dado — mesma regra | `src/hooks/bi/useABCAnalysis.ts` |
| Etapa 042 (A-122): estimar com a regra que o banco paga, nao com a taxa | `src/hooks/bi/useBICloser.ts` |
| digitada em `salespeople.commission_rate` (padrao 10 contra regra de 5). | `src/hooks/bi/useBICloser.ts` |
| * Minimo de empresas no ramo para a media setorial dizer algo. */ | `src/hooks/bi/useClientVsIndustry.ts` |
| * Minimo de empresas no ramo para a media setorial dizer algo. */ | `src/hooks/bi/useIndustryTrends.ts` |
| Fonte: view `sales_with_markup` (mascara custos absolutos conforme permissão). | `src/hooks/bi/useMarkupOverview.ts` |
| Janela de N dias corridos incluindo hoje (data local), mesma regra do | `src/hooks/cadences/useCadenceChannelStats.ts` |
| * RB-043: prazo em horas úteis desde a matrícula (null = passo em dia). */ | `src/hooks/cadences/useCadenceQueries.ts` |
| * De onde o passo conta: do envio do orçamento ou do vencimento da proposta. */ | `src/hooks/cadences/useCadenceQueries.ts` |
| tarefas com vencimento entre (hoje - dias + 1) e hoje, e quantas foram concluídas. | `src/hooks/cadences/useCadenceReport.ts` |
| Usa contagem exata (head) para não truncar no limite de linhas do PostgREST. | `src/hooks/cadences/useCadenceReport.ts` |
| `prazo_politica_avaliar` e `pedido_prazo_registrar` — ou seja, todo prazo em dias | `src/hooks/calendario/useCalendarioFeriados.ts` |
| calendário está vazio (prazo em dias úteis passa a contar feriado como dia útil). | `src/hooks/calendario/useCalendarioFeriados.ts` |
| * Alcada de desconto (TAREFA do coordenador 14/12/2026). | `src/hooks/comercial/useAlcadaDesconto.ts` |
| le e chama as RPCs — a regra (padrao 10%, excecao por vendedor, trava do | `src/hooks/comercial/useAlcadaDesconto.ts` |
| orcamento, prazo de 2h uteis, registro append-only) nao e reimplementada aqui. | `src/hooks/comercial/useAlcadaDesconto.ts` |
| * Linha em vigor ou agendada. `vigente` segue a regra do banco (CURRENT_DATE, UTC). */ | `src/hooks/comercial/useAlcadaDesconto.ts` |
| Sem linha de volta nao houve encerramento — o toast nao pode dizer que houve. | `src/hooks/comercial/useAlcadaDesconto.ts` |
| * Só na fila de pedido mínimo, que vem de `pedido_minimo_fila`. */ | `src/hooks/comercial/useComercialPoliticas.ts` |
| * Validade da proposta e pedido mínimo em vigor. Quem cobra a regra é o banco. */ | `src/hooks/comercial/useParametroOrcamento.ts` |
| pendente, as filas em /politica-prazo e /politica-frete decidem, o trigger | `src/hooks/comercial/usePedirExcecaoComercial.ts` |
| * `prazo` e `frete` nascem de um pedido; `pedido_minimo`, de um orçamento em rascunho. */ | `src/hooks/comercial/usePedirExcecaoComercial.ts` |
| útil ali — o que não pode é entrar na conta do dinheiro. | `src/hooks/crm/client360Ganhas.ts` |
| Próxima ação sugerida: regra estática baseada só nos dados reais do cliente | `src/hooks/crm/useClient360.ts` |
| lido da chave de persistência do Hub. A regra de intervalo válido fica em | `src/hooks/customer-success/useFiltroPeriodoCs360.ts` |
| uma regra de 5 — o vendedor via o dobro do que recebia. | `src/hooks/dashboard/useGoalsDashboard.ts` |
| * De onde veio a taxa acima: regra vigente no banco ou cadastro do vendedor. */ | `src/hooks/dashboard/useROIDashboard.ts` |
| Venda apagada (soft delete) NAO pode entrar no ROI: sem o filtro | `src/hooks/dashboard/useROIDashboard.ts` |
| somavam negocio que o time ja excluiu. Mesmo filtro da consulta de | `src/hooks/dashboard/useROIDashboard.ts` |
| Etapa 042 (A-122): a comissao que entra no custo do ROI passa a ser a taxa | `src/hooks/dashboard/useROIDashboard.ts` |
| regra de 5): custo, ROI, CAC e payback saiam do dobro da comissao real. | `src/hooks/dashboard/useROIDashboard.ts` |
| Fora do mapa = nenhuma regra ativa casa com o vendedor. Nao e 0%: | `src/hooks/dashboard/useROIDashboard.ts` |
| Quantos vendedores entraram no ROI com a taxa do cadastro em vez da regra | `src/hooks/dashboard/useROIDashboard.ts` |
| vigente, e se a leitura da regra falhou. A tela avisa em vez de deixar o | `src/hooks/dashboard/useROIDashboard.ts` |
| dono ler como "esta e a comissao que eu pago". | `src/hooks/dashboard/useROIDashboard.ts` |
| CAC R$ 0 e LTV R$ 0, numero que o dono usa para justificar comissao. | `src/hooks/dashboard/useROIDashboard.ts` |
| * Uma passagem de um negócio por uma etapa, como vem de `deal_stage_history`. */ | `src/hooks/dashboard/velocidadeDoFunil.ts` |
| * Dias em que o negócio ficou (ou está) na etapa. | `src/hooks/dashboard/velocidadeDoFunil.ts` |
| * Negócio que ainda não saiu conta o tempo até `agora`: a pergunta de negócio | `src/hooks/dashboard/velocidadeDoFunil.ts` |
| é "há quanto tempo o negócio está parado nesta etapa", e quem está parado | `src/hooks/dashboard/velocidadeDoFunil.ts` |
| limite de gargalo do projeto), o dobro do gargalo ou mais = 0. Assim a etapa | `src/hooks/dashboard/velocidadeDoFunil.ts` |
| * Dias entre criação e última atualização de um deal ganho (mínimo 1). */ | `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts` |
| venda tem no maximo 4 linhas de historico (medido | `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts` |
| * Insights de IA do negócio (somente leitura: a tabela não tem política de escrita para usuários). */ | `src/hooks/deal-workspace/useAiSalesInsights.ts` |
| * Qualificações do negócio, a mais recente primeiro. */ | `src/hooks/deal-workspace/useMqlQualification.ts` |
| RLS filtra silenciosamente: 0 linhas = sem permissão ou fila inexistente. | `src/hooks/dialer/usePowerDialer.ts` |
| * Número máximo de tentativas automáticas — espelha MAX_RETRIES do backend. */ | `src/hooks/email/failedDraftsHelpers.ts` |
| `public.normalize_bulk_failure_reason`; aqui apenas traduzimos os códigos | `src/hooks/email/recoveryRateHelpers.ts` |
| * Limite (%) abaixo do qual uma falha transitória indica problema operacional. */ | `src/hooks/email/recoveryRateHelpers.ts` |
| * Limite de risco (%) acima do qual a campanha deve ser revisada. */ | `src/hooks/email/useCampaignOptOutRates.ts` |
| * Limite defensivo para não trazer páginas gigantes ao cliente. */ | `src/hooks/email/useEmailOptOutMetrics.ts` |
| * Sinaliza se o engajamento do negócio subiu, caiu ou ficou estável na janela. */ | `src/hooks/engagement/useEmailEngagementScore.ts` |
| * Histórico de pontuação de e-mail de UM negócio. O dado é gravado pelo trigger | `src/hooks/engagement/useEmailEngagementScore.ts` |
| * Ganhas / (ganhas + perdidas) em %, ou null sem negócio fechado. */ | `src/hooks/forecast/useScenarioBaseline.ts` |
| ativa e (meta batida OU prazo vencido) = pendente de liquidação; | `src/hooks/gamification/apostasHelpers.ts` |
| meta batida tem prioridade sobre prazo vencido. | `src/hooks/gamification/apostasHelpers.ts` |
| Falha de leitura não pode virar "sem liga" nem "0 badges". | `src/hooks/gamification/useGamifiedProfile.ts` |
| * Vendedores inscritos: liga com gente não pode ser apagada (o banco recusa). */ | `src/hooks/gamification/useLeagues.ts` |
| RLS bloqueia sem erro: 0 linhas afetadas = sem permissão. | `src/hooks/gamification/useWeeklyChallenges.ts` |
| … +758 linhas — lista completa em `context.json` | |
