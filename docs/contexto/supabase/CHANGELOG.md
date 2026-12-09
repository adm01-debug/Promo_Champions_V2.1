# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-09 02:31 UTC

- **colunas** adicionado (10): `public.prize_wheel_prizes.color`, `public.prize_wheel_prizes.created_at`, `public.prize_wheel_prizes.id`, `public.prize_wheel_prizes.is_active`, `public.prize_wheel_prizes.label`, `public.prize_wheel_prizes.prize_type`, `public.prize_wheel_prizes.prize_value`, `public.prize_wheel_prizes.probability`, `public.prize_wheel_prizes.sort_order`, `public.prize_wheel_prizes.updated_at`
- **constraints** adicionado (6): `public.prize_wheel_prizes.prize_wheel_prizes_color_check`, `public.prize_wheel_prizes.prize_wheel_prizes_label_check`, `public.prize_wheel_prizes.prize_wheel_prizes_pkey`, `public.prize_wheel_prizes.prize_wheel_prizes_prize_type_check`, `public.prize_wheel_prizes.prize_wheel_prizes_probability_check`, `public.prize_wheel_prizes.prize_wheel_prizes_value_range`
- **functions** adicionado (1): `private.indice_do_premio_da_roleta(p_label text, p_type text, p_value integer)`
- **functions** alterado (15): `private.award_achievement_if_not_exists(p_salesperson_id uuid, p_type text)`, `public.add_league_weekly_xp(p_salesperson_id uuid, p_xp integer)`, `public.calculate_deal_health(_sale_id uuid)`, `public.get_current_salesperson_id()`, `public.get_dashboard_kpis(start_date date, end_date date)`, `public.has_role(_user_id uuid, _role app_role)`, `public.increment_combo(p_salesperson_id uuid)`, `public.increment_goal_progress(p_goal_id uuid, p_increment integer)`, `public.increment_sales_streak(p_salesperson_id uuid)`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.spin_prize_wheel(p_request_id uuid)`, `public.trigger_internal_edge_job(p_function_name text)`, `public.update_client_total_value()`, `public.update_updated_at_column()`
- **grants** adicionado (2): `public.prize_wheel_prizes:authenticated`, `public.prize_wheel_prizes:service_role`
- **grants** removido (9): `public.order_items:anon`, `public.order_status_events:anon`, `public.orders:anon`, `public.quote_conversion_audit:anon`, `public.quote_items:anon`, `public.quote_sync_inbound_log:anon`, `public.quotes:anon`, `public.quotes_inbound:anon`, `public.report_embed_tokens:anon`
- **indexes** adicionado (2): `public.idx_prize_wheel_prizes_ativos`, `public.prize_wheel_prizes_pkey`
- **lints** adicionado (1): `policy_auth_fn_not_wrapped:public.prize_wheel_prizes.Admin gerencia premios da roleta`
- **migrations** adicionado (4): `20261211090000_20261211090000_remove_reconcile_forecast_accuracy_quebrada`, `20261212130000_20261212130000_revoke_anon_orcamento_pedido`, `20261214090000_20261214090000_limpa_territorios_de_residuo_de_teste`, `20261214130000_20261214130000_premios_da_roleta_configuraveis`
- **policies (RLS)** adicionado (2): `public.prize_wheel_prizes.Admin gerencia premios da roleta`, `public.prize_wheel_prizes.Autenticado le premios da roleta`
- **tabelas** adicionado (1): `public.prize_wheel_prizes`
- **triggers** adicionado (1): `public.prize_wheel_prizes.update_prize_wheel_prizes_updated_at`

## 2026-12-08 16:24 UTC

- **functions** removido (10): `public.aggregate_sales_stats(user_id uuid, start_date date, end_date date)`, `public.archive_old_data(days_old integer)`, `public.calculate_deal_health_score(p_deal_id uuid)`, `public.calculate_deal_probability(deal_id uuid)`, `public.calculate_team_performance(p_team_id uuid, p_start_date timestamp without time zone, p_end_date timestamp without time zone)`, `public.cleanup_deleted_records()`, `public.generate_sales_forecast(p_user_id uuid, p_periods integer)`, `public.log_soft_delete()`, `public.reconcile_forecast_accuracy(_days integer)`, `public.update_client_score(client_id uuid)`
- **functions** alterado (14): `private.check_is_first_activation(p_client_id uuid, p_sale_id uuid)`, `private.handle_sale_commissions()`, `private.handle_territory_conquest()`, `private.sincronizar_territorio(p_territory_id uuid)`, `public.add_league_weekly_xp(p_salesperson_id uuid, p_xp integer)`, `public.audit_log_row_change()`, `public.enroll_quote_in_cadence(_quote_id uuid, _cadence_id uuid)`, `public.get_current_salesperson_id()`, `public.increment_combo(p_salesperson_id uuid)`, `public.increment_goal_progress(p_goal_id uuid, p_increment integer)`, `public.increment_sales_streak(p_salesperson_id uuid)`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.update_lead_score(client_id uuid)`
- **migrations** adicionado (4): `20261211160000_20261211160000_soft_delete_usa_audit_canonico`, `20261212040000_20261212040000_comissao_idempotente_na_reabertura`, `20261214110000_20261214110000_conquista_delega_e_para_de_contar_em_dobro`, `20261214120000_20261214120000_resgate_funcoes_mortas_e_guarda_gamificacao`
- **triggers** adicionado (3): `public.products.audit_business_changes`, `public.suppliers.audit_business_changes`, `public.teams.audit_business_changes`
- **triggers** removido (3): `public.products.audit_soft_delete_products`, `public.suppliers.audit_soft_delete_suppliers`, `public.teams.audit_soft_delete_teams`

## 2026-12-07 19:48 UTC

- **colunas** adicionado (11): `public.sales_outbox.attempts`, `public.sales_outbox.created_at`, `public.sales_outbox.delivered_at`, `public.sales_outbox.event`, `public.sales_outbox.id`, `public.sales_outbox.last_error`, `public.sales_outbox.next_attempt_at`, `public.sales_outbox.order_id`, `public.sales_outbox.payload`, `public.sales_outbox.status`, `public.sales_outbox.updated_at`
- **constraints** adicionado (4): `public.sales_outbox.sales_outbox_order_event_key`, `public.sales_outbox.sales_outbox_order_id_fkey`, `public.sales_outbox.sales_outbox_pkey`, `public.sales_outbox.sales_outbox_status_check`
- **constraints** alterado (1): `public.win_loss_patterns.win_loss_patterns_pattern_type_check`
- **cron jobs** adicionado (2): `275:analyze-win-loss-daily`, `276:mine-win-loss-patterns-daily`
- **functions** adicionado (2): `public.tg_sales_outbox_from_order()`, `public.tg_sales_outbox_touch_updated_at()`
- **functions** alterado (6): `public.audit_log_row_change()`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.log_soft_delete()`, `public.transition_sale_status(p_sale_id uuid, p_new_status text, p_pipeline_id uuid, p_expected_version integer)`, `public.trigger_internal_edge_job(p_function_name text)`
- **grants** adicionado (2): `public.sales_outbox:authenticated`, `public.sales_outbox:service_role`
- **indexes** adicionado (3): `public.idx_sales_outbox_due`, `public.sales_outbox_order_event_key`, `public.sales_outbox_pkey`
- **lints** adicionado (1): `policy_auth_fn_not_wrapped:public.sales_outbox.sales_outbox_admin_read`
- **migrations** adicionado (3): `20261211120000_20261211120000_sales_outbox_para_finance`, `20261211130000_20261211130000_semear_internal_secrets_p0_r1`, `20261211140000_20261211140000_padroes_winloss_reais`
- **policies (RLS)** adicionado (1): `public.sales_outbox.sales_outbox_admin_read`
- **tabelas** adicionado (1): `public.sales_outbox`
- **triggers** adicionado (2): `public.orders.trg_sales_outbox_from_order`, `public.sales_outbox.trg_sales_outbox_updated_at`

## 2026-12-07 11:15 UTC

- **functions** alterado (10): `public.admin_top_queries(_limit integer)`, `public.anonymize_jsonb_pii(p_subject_email text, p_subject_id uuid, p_phone text, p_ip text, p_dry_run boolean)`, `public.fn_admin_security_definer_exposure()`, `public.fn_admin_wal_health()`, `public.fn_list_cron_jobs()`, `public.get_current_salesperson_id()`, `public.get_deleted_records(p_table_name text, p_limit integer)`, `public.increment_goal_progress(p_goal_id uuid, p_increment integer)`, `public.restore_deleted_record(p_table_name text, p_record_id uuid, p_user_id uuid)`, `public.update_own_profile(p_name text, p_avatar_url text)`

## 2026-12-06 20:53 UTC

- **functions** removido (1): `public.actor_autenticado()`
- **functions** alterado (2): `public.fn_admin_reset_circuit(_circuit_name text, _reason text)`, `public.transition_commission_status(p_commission_id uuid, p_new_status text, p_actor uuid, p_payment_notes text)`
- **grants** removido (1): `public.race_rivalries_view:anon`
- **grants** alterado (1): `public.race_rivalries_view:authenticated`
- **migrations** adicionado (2): `20261210090000_20261210090000_comissao_usa_auth_uid_sem_funcao_auxiliar`, `20261210110000_20261210110000_rivalidades_leem_a_chave_que_o_sistema_grava`
- **views** alterado (1): `public.race_rivalries_view`

## 2026-12-06 11:43 UTC

- **functions** alterado (7): `private.handle_territory_conquest()`, `private.sincronizar_territorio(p_territory_id uuid)`, `public.calculate_asset_efficiency(_asset_id uuid)`, `public.get_bulk_job_summary(_job_id uuid)`, `public.get_historical_benchmark(p_salesperson_id uuid, p_start_date timestamp with time zone, p_end_date timestamp with time zone)`, `public.mfa_sms_status()`, `public.update_own_sale(p_sale_id uuid, p_client_name text, p_product_name text, p_category text, p_source text)`
- **migrations** adicionado (1): `20261209050000_20261209050000_conquista_e_conversao_usam_deal_status`
- **triggers** alterado (1): `public.sales.tr_territory_conquest`

## 2026-12-05 20:24 UTC

- **colunas** adicionado (3): `public.internal_edge_job_allowlist.created_at`, `public.internal_edge_job_allowlist.function_name`, `public.internal_edge_job_allowlist.note`
- **constraints** adicionado (1): `public.internal_edge_job_allowlist.internal_edge_job_allowlist_pkey`
- **cron jobs** removido (3): `264:winloss-webhook-dispatcher-5min`, `274:qbr-scheduler-weekly`, `48:bitrix24-sync-hourly`
- **functions** adicionado (5): `private.refresh_ranking_after_sales_change()`, `private.sync_client_total_value()`, `public.actor_autenticado()`, `public.gerar_codigo_sms_mfa()`, `public.mfa_sms_status()`
- **functions** alterado (19): `private.auto_enroll_in_cadence()`, `private.refresh_competitive_ranking()`, `private.update_territory_conquests()`, `public.create_activities_from_action_items(_recording_id uuid)`, `public.handle_client_ltv_update()`, `public.handle_stock_management()`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.manage_stock_on_sale()`, `public.merge_clients(target_id uuid, duplicate_ids uuid[], preferred_fields jsonb)`, `public.record_login_attempt(p_email text, p_ip_address inet, p_success boolean)`, `public.transition_commission_status(p_commission_id uuid, p_new_status text, p_actor uuid, p_payment_notes text)`, `public.trg_refresh_ranking_on_sale()`, `public.trigger_internal_edge_job(p_function_name text)`, `public.update_client_ltv_on_sale()`, `public.update_client_total_value()`, `public.update_product_stock()`, `public.verify_and_enable_totp(p_token text)`, `public.verify_mfa_code(p_code text, p_method text)`
- **grants** adicionado (1): `public.internal_edge_job_allowlist:service_role`
- **grants** alterado (2): `public.available_spins:anon`, `public.available_spins:authenticated`
- **indexes** adicionado (1): `public.internal_edge_job_allowlist_pkey`
- **lints** adicionado (3): `policy_auth_fn_not_wrapped:public.internal_edge_job_allowlist.internal_edge_job_allowlist_admin_all`, `policy_auth_fn_not_wrapped:public.internal_edge_job_allowlist.internal_edge_job_allowlist_read`, `policy_auth_fn_not_wrapped:public.page_analytics.Admins can view all analytics`
- **lints** removido (3): `policy_auth_fn_not_wrapped:public.available_spins.Users can view their own spins`, `realtime_replica_identity:public.sales_streaks`, `realtime_replica_identity:public.salesperson_xp`
- **migrations** adicionado (13): `20261202100000_`, `20261202140000_`, `20261202150000_`, `20261202160000_`, `20261202180000_`, `20261209010000_20261209010000_mfa_sms_entrega_real`, `20261209011000_20261209011000_profiling_sales_triggers_redundantes`, `20261209012000_20261209012000_auto_enroll_sem_regra_vira_log`, `20261209013000_20261209013000_bitrix24_sai_do_cron`, `20261209015000_20261209015000_allowlist_de_cron_vira_tabela`, `20261209020000_20261209020000_estoque_merge_e_comissao`, `20261209030000_20261209030000_cron_nao_chama_rota_de_evento`, `20261209040000_20261209040000_qbr_scheduler_um_job_so`
- **policies (RLS)** adicionado (3): `public.internal_edge_job_allowlist.internal_edge_job_allowlist_admin_all`, `public.internal_edge_job_allowlist.internal_edge_job_allowlist_read`, `public.page_analytics.Admins can view all analytics`
- **policies (RLS)** removido (2): `public.available_spins.Own spins manage`, `public.available_spins.Users can view their own spins`
- **tabelas** adicionado (1): `public.internal_edge_job_allowlist`
- **tabelas** alterado (4): `public.available_spins`, `public.page_analytics`, `public.sales_streaks`, `public.salesperson_xp`
- **triggers** adicionado (2): `public.sales.tr_sync_client_total_value`, `public.sales.trg_refresh_ranking_apos_venda`
- **triggers** removido (4): `public.sales.tr_update_client_ltv`, `public.sales.tr_update_client_total_value`, `public.sales.tr_update_client_value`, `public.sales.trg_refresh_ranking_on_sale_change`

## 2026-12-05 11:45 UTC

- Snapshot inicial.

