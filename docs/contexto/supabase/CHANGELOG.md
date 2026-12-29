# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-29 15:22 UTC

- **colunas** adicionado (290): `private.alteracao_pedido_aprovador_previsto.area`, `private.alteracao_pedido_aprovador_previsto.email`, `private.alteracao_pedido_aprovador_previsto.registrado_em`, `private.alteracao_pedido_aprovador_previsto.registrado_por`, `private.marca_de_teste_correcao.transacao`, `private.marca_de_teste_historico.client_id`, `private.marca_de_teste_historico.de_teste`, `private.marca_de_teste_historico.efeito`, `private.marca_de_teste_historico.feito_em`, `private.marca_de_teste_historico.feito_por`, `private.marca_de_teste_historico.id`, `private.marca_de_teste_historico.motivo`, `private.orders_visiveis.cancellation_reason`, `private.orders_visiveis.client_id`, `private.orders_visiveis.cliente_cnpj`, `private.orders_visiveis.cliente_inscricao_estadual`, `private.orders_visiveis.cliente_razao_social`, `private.orders_visiveis.condicao_pagamento`, `private.orders_visiveis.created_at`, `private.orders_visiveis.credit_decided_at`, `private.orders_visiveis.credit_limit_approved`, `private.orders_visiveis.credit_max_installments`, `private.orders_visiveis.credit_notes`, `private.orders_visiveis.credit_status`, `private.orders_visiveis.data_evento`, `private.orders_visiveis.eh_teste`, `private.orders_visiveis.entregas`, `private.orders_visiveis.etapa`, `private.orders_visiveis.etapa_em`, `private.orders_visiveis.id`, `private.orders_visiveis.inicio_contagem`, `private.orders_visiveis.metadata`, `private.orders_visiveis.notes`, `private.orders_visiveis.order_number`, `private.orders_visiveis.prazo_avaliacao_id`, `private.orders_visiveis.prazo_prometido`, `private.orders_visiveis.prioridade_producao`, `private.orders_visiveis.quote_id`, `private.orders_visiveis.salesperson_id`, `private.orders_visiveis.shipping` … (+250)
- **constraints** adicionado (13): `private.alteracao_pedido_aprovador_previsto.alteracao_pedido_aprovador_previsto_area_check`, `private.alteracao_pedido_aprovador_previsto.alteracao_pedido_aprovador_previsto_email_check`, `private.alteracao_pedido_aprovador_previsto.alteracao_pedido_aprovador_previsto_pkey`, `private.alteracao_pedido_aprovador_previsto.alteracao_pedido_aprovador_previsto_registrado_por_fkey`, `private.marca_de_teste_correcao.marca_de_teste_correcao_pkey`, `private.marca_de_teste_historico.marca_de_teste_historico_motivo_check`, `private.marca_de_teste_historico.marca_de_teste_historico_pkey`, `public.orcamento_mudanca.orcamento_mudanca_canal_check`, `public.orcamento_mudanca.orcamento_mudanca_pkey`, `public.orcamento_mudanca.orcamento_mudanca_quote_id_fkey`, `public.orcamento_mudanca.orcamento_mudanca_registrado_por_fkey`, `public.orcamento_mudanca.orcamento_mudanca_task_id_fkey`, `public.orcamento_mudanca.orcamento_mudanca_texto_check`
- **functions** adicionado (14): `private.marca_de_teste_em_correcao()`, `private.pedidos_sem_envio(p_pedidos uuid[])`, `private.tg_aprovador_previsto_chegou()`, `private.tg_mudanca_resolvida_no_envio()`, `private.tg_mudanca_segura_o_vencimento()`, `public.admin_marca_de_teste_clientes()`, `public.admin_marca_de_teste_definir(p_client_id uuid, p_de_teste boolean, p_motivo text)`, `public.admin_marca_de_teste_historico()`, `public.cadencia_e_de_teste(p_sale_id uuid, p_quote_id uuid)`, `public.jsonb_pii_com_separadores(p_alvo text)`, `public.orcamento_registrar_mudanca(p_quote_id uuid, p_texto text, p_canal text)`, `public.ranking_com_demonstracao()`, `public.ve_demonstracao()`, `public.vendedor_e_de_teste(p_vendedor uuid)`
- **functions** alterado (80): `private.alteracao_pedido_areas_de(p_user uuid)`, `private.alteracao_pedido_avisar(p_users uuid[], p_order_id uuid, p_titulo text, p_texto text)`, `private.auto_victory_post()`, `private.badges_desde()`, `private.champions_fato_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `private.check_is_first_activation(p_client_id uuid, p_sale_id uuid)`, `private.cnpj_limpo(p text)`, `private.compute_cohort_retention(_cohort_id uuid, _periods integer)`, `private.conceder_badges(p_salesperson_id uuid, p_condicao text, p_valor bigint)`, `private.conceder_badges_ranking_mensal(p_mes date)`, `private.dp_tratar_evento(p_evento_id uuid)`, `private.entregas_limpas(p jsonb)`, `private.fn_commission_rule_for(p_salesperson_id uuid, p_category text, p_amount numeric, p_month date)`, `private.follow_up_rotina_diaria(p_agora timestamp with time zone)`, `private.handle_performance_update()`, `private.handle_sale_commissions()`, `private.notify_rank_overtake()`, `private.orcamento_e_de_teste(p_client_id uuid, p_vendedor uuid, p_client_name text)`, `private.pedido_de_teste_avisar_gestao(p_order_id uuid)`, `private.pedido_e_de_teste(p_order_id uuid)`, `private.pedido_etapa_calcular(p_order_id uuid)`, `private.pedido_etapa_ordem(p_etapa text)`, `private.pedido_formalizado_montar(p_order_id uuid)`, `private.pedido_formalizado_publicar(p_order_id uuid)`, `private.pedido_retorno_avisar_gestao(p_evento_id uuid, p_tipo text, p_erro text)`, `private.pedido_retorno_origem(p_tipo text)`, `private.pedido_tratar_retorno(p_evento_id uuid)`, `private.refresh_monthly_sales_summary(p_month text)`, `private.sincronizar_territorio(p_territory_id uuid)`, `private.tg_sales_herda_marca_de_teste()`, `private.trg_badges_venda()`, `private.update_performance_bet_progress()`, `private.update_territory_conquests()`, `public.alteracao_pedido_aprovador_definir(p_area text, p_email text, p_ativo boolean)`, `public.alteracao_pedido_aprovadores()`, `public.alteracao_pedido_listar(p_order_id uuid)`, `public.anonymize_jsonb_pii(p_subject_email text, p_subject_id uuid, p_phone text, p_ip text, p_dry_run boolean)`, `public.aplicar_decisao_credito(p_order_id uuid, p_decisao text, p_limite numeric, p_parcelas integer, p_parecer text)`, `public.auto_assign_lead(_sale_id uuid)`, `public.auto_victory_post()` … (+40)
- **grants** adicionado (2): `public.orcamento_mudanca:authenticated`, `public.orcamento_mudanca:service_role`
- **grants** alterado (1): `public.competitive_ranking:authenticated`
- **indexes** adicionado (7): `private.alteracao_pedido_aprovador_previsto_pkey`, `private.idx_marca_de_teste_historico_cliente`, `private.marca_de_teste_correcao_pkey`, `private.marca_de_teste_historico_pkey`, `public.idx_orcamento_mudanca_aberta`, `public.idx_orcamento_mudanca_quote`, `public.orcamento_mudanca_pkey`
- **lints** adicionado (3): `fk_without_index:private.alteracao_pedido_aprovador_previsto.alteracao_pedido_aprovador_previsto_registrado_por_fkey`, `fk_without_index:public.orcamento_mudanca.orcamento_mudanca_registrado_por_fkey`, `fk_without_index:public.orcamento_mudanca.orcamento_mudanca_task_id_fkey`
- **migrations** adicionado (4): `20270348000000_20270348000000_telas_mostram_so_dado_real_e_chave_de_demonstracao`, `20270349000000_20270349000000_cliente_pediu_mudanca_no_orcamento`, `20270350000000_20270350000000_administrador_corrige_marca_de_teste`, `20270351000000_20270351000000_aprovador_previsto_antes_da_conta`
- **policies (RLS)** adicionado (9): `public.clients.So dado real, salvo demonstracao ligada`, `public.commissions.So dado real, salvo demonstracao ligada`, `public.orcamento_mudanca.Quem ve o orcamento ve a mudanca pedida`, `public.orders.So dado real, salvo demonstracao ligada`, `public.prospect_cadences.So dado real, salvo demonstracao ligada`, `public.quotes.So dado real, salvo demonstracao ligada`, `public.sales.So dado real, salvo demonstracao ligada`, `public.sales_goals.So dado real, salvo demonstracao ligada`, `public.salespeople.So dado real, salvo demonstracao ligada`
- **tabelas** adicionado (5): `private.alteracao_pedido_aprovador_previsto`, `private.marca_de_teste_correcao`, `private.marca_de_teste_historico`, `private.territorios_antes_20270348`, `public.orcamento_mudanca`
- **triggers** adicionado (3): `auth.users.trg_aprovador_previsto_chegou`, `public.quotes.trg_a_mudanca_resolvida_no_envio`, `public.quotes.trg_quotes_a_mudanca_segura_o_vencimento`
- **triggers** alterado (7): `public.sales.tr_notify_sale_completion`, `public.sales.tr_notify_sale_victory`, `public.sales.tr_victory_sale`, `public.sales.trg_auto_assign_lead_on_sale`, `public.sales.trg_badges_venda`, `public.sales.trg_broadcast_sale_completed`, `public.sales.trg_process_race_event_on_sale`
- **views** adicionado (6): `private.orders_visiveis`, `private.prospect_cadences_visiveis`, `private.quotes_reais`, `private.quotes_visiveis`, `private.sales_reais`, `private.sales_visiveis`
- **views** alterado (3): `public.competitive_ranking`, `public.mv_competitive_ranking`, `public.race_leaderboard_view`

## 2026-12-29 14:39 UTC

- **functions** adicionado (1): `public.jsonb_pii_tem_alvo(p_valor jsonb, p_alvos text[])`
- **functions** alterado (2): `private.handle_territory_conquest()`, `public.anonymize_jsonb_pii(p_subject_email text, p_subject_id uuid, p_phone text, p_ip text, p_dry_run boolean)`
- **triggers** alterado (1): `public.sales.tr_territory_conquest`

## 2026-12-29 12:55 UTC

- **functions** alterado (3): `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.process_weekly_league_reset()`
- **migrations** adicionado (1): `20270347100000_20270347100000_rotina_das_ligas_volta_a_fechar_a_semana`

## 2026-12-29 00:50 UTC

- **colunas** adicionado (5): `private.marca_de_teste_aplicada.marcado_em`, `private.marca_de_teste_aplicada.registro`, `private.marca_de_teste_aplicada.tabela`, `public.commissions.eh_teste`, `public.sales.eh_teste`
- **constraints** adicionado (1): `private.marca_de_teste_aplicada.marca_de_teste_aplicada_pkey`
- **functions** adicionado (4): `private.tg_commissions_de_teste()`, `private.tg_sales_herda_marca_de_teste()`, `private.tg_sales_marca_a_comissao()`, `private.venda_e_de_teste(p_sale_id uuid)`
- **functions** alterado (17): `private.check_is_first_activation(p_client_id uuid, p_sale_id uuid)`, `private.fn_comissao_motivo_de_nao_firmar(p_comissao_id uuid)`, `private.fn_commission_rule_for(p_salesperson_id uuid, p_category text, p_amount numeric, p_month date)`, `private.fn_email_corporativo(p_email text)`, `private.handle_sale_commissions()`, `private.orcamento_e_de_teste(p_client_id uuid, p_vendedor uuid, p_client_name text)`, `private.pedido_e_de_teste(p_order_id uuid)`, `private.progressive_goal_apply(p_salesperson_id uuid, p_delta numeric)`, `private.progressive_goal_from_sale()`, `public.award_bonus_if_eligible(_bonus_id uuid, _computed_amount numeric, _bonus_kind text)`, `public.award_sale_xp(p_sale_id uuid)`, `public.enqueue_webhook_event(p_event text, p_source_table text, p_source_id uuid, p_payload jsonb)`, `public.get_current_salesperson_id()`, `public.indicadores_360_champions(p_chave text)`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.tg_winloss_enqueue_from_sale()`
- **indexes** adicionado (2): `private.marca_de_teste_aplicada_pkey`, `public.idx_sales_reais`
- **migrations** adicionado (1): `20270347000000_20270347000000_venda_de_teste_fora_da_comissao_e_da_meta`
- **tabelas** adicionado (1): `private.marca_de_teste_aplicada`
- **triggers** adicionado (3): `public.commissions.trg_commissions_de_teste`, `public.sales.trg_sales_herda_marca_de_teste`, `public.sales.trg_sales_marca_a_comissao`
- **triggers** alterado (2): `public.sales.trg_meta_progressiva_venda`, `public.sales.trg_winloss_enqueue_from_sale`

## 2026-12-28 22:25 UTC

- **colunas** adicionado (36): `public.evento_inbox.motivo`, `public.evento_inbox_sem_tratador.mais_antigo`, `public.evento_inbox_sem_tratador.mais_recente`, `public.evento_inbox_sem_tratador.origem`, `public.evento_inbox_sem_tratador.quantidade`, `public.evento_inbox_sem_tratador.tipo`, `public.order_items.eh_frete`, `public.order_items.fornecimento`, `public.order_items.gifts_produto_id`, `public.order_items.gifts_variante_id`, `public.order_items.ncm`, `public.order_items.tamanho`, `public.orders.cliente_cnpj`, `public.orders.cliente_inscricao_estadual`, `public.orders.cliente_razao_social`, `public.orders.condicao_pagamento`, `public.orders.entregas`, `public.orders.etapa`, `public.orders.etapa_em`, `public.orders.tipo_pedido`, `public.pedido_fato.criado_em`, `public.pedido_fato.detalhe`, `public.pedido_fato.etapa`, `public.pedido_fato.evento_id`, `public.pedido_fato.id`, `public.pedido_fato.ocorrido_em`, `public.pedido_fato.order_id`, `public.pedido_fato.order_item_id`, `public.pedido_fato.quantidade`, `public.pedido_fato.referencia`, `public.pedido_fato.tipo`, `public.pedido_fato.titulo`, `public.quote_items.color_name`, `public.quote_items.gifts_item_id`, `public.quotes.dados_pedido`, `public.salespeople.eh_teste`
- **constraints** adicionado (10): `public.order_items.order_items_fornecimento_check`, `public.orders.orders_entregas_check`, `public.orders.orders_tipo_pedido_check`, `public.orders.trg_publica_pedido_formalizado`, `public.pedido_fato.pedido_fato_etapa_check`, `public.pedido_fato.pedido_fato_order_id_fkey`, `public.pedido_fato.pedido_fato_order_item_id_fkey`, `public.pedido_fato.pedido_fato_pkey`, `public.pedido_fato.pedido_fato_quantidade_check`, `public.pedido_fato.pedido_fato_uma_vez`
- **cron jobs** adicionado (1): `318:pedido-formalizado-pendentes-30min`
- **functions** adicionado (22): `private.cnpj_limpo(p text)`, `private.entregas_limpas(p jsonb)`, `private.orcamento_e_de_teste(p_client_id uuid, p_vendedor uuid, p_client_name text)`, `private.pedido_de_teste_avisar_gestao(p_order_id uuid)`, `private.pedido_e_de_teste(p_order_id uuid)`, `private.pedido_etapa_calcular(p_order_id uuid)`, `private.pedido_etapa_ordem(p_etapa text)`, `private.pedido_formalizado_montar(p_order_id uuid)`, `private.pedido_formalizado_publicar(p_order_id uuid)`, `private.pedido_formalizado_tentar_pendentes(p_limite integer)`, `private.pedido_retorno_avisar_gestao(p_evento_id uuid, p_tipo text, p_erro text)`, `private.pedido_retorno_origem(p_tipo text)`, `private.pedido_setores_pode(p_order_id uuid)`, `private.pedido_tratar_retorno(p_evento_id uuid)`, `private.tg_fila_vendedor_e_teste()`, `private.tg_inbox_erro_de_pedido()`, `private.tg_order_items_linha_do_gifts()`, `private.tg_order_items_setores()`, `private.tg_orders_copia_dados_setores()`, `public.eventos_reprocessar_sem_tratador(p_tipo text, p_desde timestamp with time zone, p_limite integer)`, `public.pedido_setores_gravar(p_order_id uuid, p_dados jsonb)`, `public.pedido_setores_ler(p_order_id uuid)`
- **functions** alterado (13): `private.champions_fato_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.aplicar_decisao_credito(p_order_id uuid, p_decisao text, p_limite numeric, p_parcelas integer, p_parecer text)`, `public.convert_quote_to_order()`, `public.evento_inbox_processar(p_evento_id uuid, p_processar text)`, `public.eventos_tratador_do_sistema(p_evento_id uuid)`, `public.fn_convert_quote_to_sale(_quote_id uuid)`, `public.fn_itens_do_orcamento_para_item(p_order_id uuid, p_product_name text, p_quantity integer, p_unit_price numeric, p_gifts_item_id uuid)`, `public.is_valid_status_transition(p_entity text, p_origem text, p_destino text)`, `public.pode_aprovar_comercial()`, `public.sync_quote_from_webhook(p_external_quote_id text, p_quote_number text, p_title text, p_description text, p_client_name text, p_client_email text, p_client_phone text, p_seller_name text, p_external_seller_id text, p_status text, p_pipeline_status text, p_total_value numeric, p_subtotal numeric, p_discount_percent numeric, p_discount_amount numeric, p_items jsonb, p_valid_until timestamp with time zone, p_notes text, p_sent_at timestamp with time zone, p_approved_at timestamp with time zone, p_rejected_at timestamp with time zone, p_quote_created_at timestamp with time zone, p_sale_product_name text)`, `public.tg_orders_herda_marca_de_teste()`, `public.tg_publica_pedido_formalizado()`, `public.tg_quotes_herda_marca_de_teste()`
- **grants** adicionado (3): `public.evento_inbox_sem_tratador:service_role`, `public.pedido_fato:authenticated`, `public.pedido_fato:service_role`
- **indexes** adicionado (6): `public.evento_inbox_motivo_idx`, `public.pedido_fato_item_idx`, `public.pedido_fato_order_idx`, `public.pedido_fato_pkey`, `public.pedido_fato_referencia_idx`, `public.pedido_fato_uma_vez`
- **migrations** adicionado (5): `20270342000000_20270342000000_barramento_kit_0231`, `20270343000000_20270343000000_pedido_completo_para_os_setores`, `20270344000000_20270344000000_conversao_confirma_pedido_do_gifts`, `20270345000000_20270345000000_etapas_do_pedido_pelos_setores`, `20270346000000_20270346000000_vendedor_de_verdade_e_pedido_de_teste`
- **policies (RLS)** adicionado (1): `public.pedido_fato.pedido_fato_le_quem_le_o_pedido`
- **tabelas** adicionado (1): `public.pedido_fato`
- **triggers** adicionado (7): `public.credit_outbox.trg_credit_outbox_vendedor`, `public.evento_inbox_erros.trg_inbox_erro_de_pedido`, `public.order_items.trg_order_items_linha_do_gifts`, `public.order_items.trg_order_items_setores`, `public.orders.trg_orders_copia_dados_setores`, `public.sales_outbox.trg_sales_outbox_vendedor`, `public.supply_outbox.trg_supply_outbox_vendedor`
- **triggers** alterado (3): `public.orders.trg_orders_herda_marca_de_teste`, `public.orders.trg_publica_pedido_formalizado`, `public.quotes.trg_quotes_herda_marca_de_teste`
- **views** adicionado (1): `public.evento_inbox_sem_tratador`
- **views** alterado (1): `public.evento_fila_motivos`

## 2026-12-27 22:40 UTC

- **colunas** alterado (3): `private.comissao_percentual_dp.ocorrido_em`, `private.comissao_percentual_dp.percentual`, `private.comissao_percentual_dp.vigencia_inicio`
- **constraints** adicionado (1): `private.comissao_percentual_dp.comissao_percentual_dp_completo_check`
- **functions** adicionado (1): `private.tg_quotes_moeda_da_integracao()`
- **functions** alterado (35): `private.champions_falha_republicada_entrega()`, `private.champions_fato_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `private.champions_outbox_enfileirar_sem_entrega(p_tipo text, p_desde timestamp with time zone, p_limite integer)`, `private.dp_tratar_evento(p_evento_id uuid)`, `private.fn_commission_rule_for(p_salesperson_id uuid, p_category text, p_amount numeric, p_month date)`, `private.pedido_minimo_liberado(p_quote_id uuid, p_valor numeric)`, `private.tg_quotes_pedido_minimo()`, `private.valor_em_reais(p_valor numeric, p_moeda text, p_taxa numeric)`, `public.aplicar_decisao_credito(p_order_id uuid, p_decisao text, p_limite numeric, p_parcelas integer, p_parecer text)`, `public.comercial_parametro_orcamento_vigente()`, `public.evento_inbox_ao_receber()`, `public.evento_inbox_processar(p_evento_id uuid, p_processar text)`, `public.eventos_cron_valido(p_token text)`, `public.eventos_destino_ativar(p_nome text, p_ativo boolean)`, `public.eventos_destino_salvar(p_nome text, p_url text, p_tipos text[], p_segredo_env text, p_ativo boolean, p_max_tentativas integer)`, `public.eventos_finalizar(p_evento_id uuid, p_destino text, p_ok boolean, p_erro text)`, `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.eventos_receber(p_evento_id uuid, p_tipo text, p_origem text, p_ocorrido_em timestamp with time zone, p_ids jsonb, p_dados jsonb, p_processar text)`, `public.eventos_reenfileirar(p_evento_id uuid, p_destino text)`, `public.eventos_reenviar_janela(p_destino text, p_de timestamp with time zone, p_ate timestamp with time zone)`, `public.eventos_reprocessar_entrada(p_evento_id uuid)`, `public.eventos_republicar_sem_destino(p_tipo text, p_limite integer)`, `public.eventos_reservar_lote(p_limite integer)`, `public.eventos_rota_testar(p_origem text, p_destino text)`, `public.eventos_segredo_destino(p_nome text)`, `public.eventos_tratador_do_sistema(p_evento_id uuid)`, `public.fn_itens_do_orcamento_para_item(p_order_id uuid, p_product_name text, p_quantity integer, p_unit_price numeric, p_gifts_item_id uuid)`, `public.has_role(_user_id uuid, _role app_role)`, `public.is_valid_status_transition(p_entity text, p_origem text, p_destino text)`, `public.pode_aprovar_comercial()`, `public.sync_quote_to_sale_status()`, `public.tg_orders_herda_marca_de_teste()`, `public.tg_publica_pedido_formalizado()`, `public.tg_quotes_herda_marca_de_teste()`, `public.upsert_client_from_quote(p_name text, p_email text, p_phone text, p_company text)`
- **migrations** adicionado (1): `20270341000000_20270341000000_regras_do_pedido_moeda_encerramento_e_cobranca`
- **triggers** adicionado (1): `public.quotes.trg_quotes_moeda_da_integracao`

## 2026-12-27 21:32 UTC

- **colunas** adicionado (19): `private.comissao_percentual_dp.dp_colaborador_id`, `private.comissao_percentual_dp.evento_id`, `private.comissao_percentual_dp.ocorrido_em`, `private.comissao_percentual_dp.origem`, `private.comissao_percentual_dp.percentual`, `private.comissao_percentual_dp.recebido_em`, `private.comissao_percentual_dp.regra`, `private.comissao_percentual_dp.vigencia_fim`, `private.comissao_percentual_dp.vigencia_inicio`, `private.vendedor_dp.dp_colaborador_id`, `private.vendedor_dp.evento_id`, `private.vendedor_dp.ocorrido_em`, `private.vendedor_dp.salesperson_id`, `private.vendedor_dp.vinculado_em`, `public.alteracao_pedido.cobrada_em`, `public.alteracao_pedido.prazo_em`, `public.comercial_excecao.valor_referencia`, `public.comercial_parametro_orcamento.alteracao_aprovacao_horas`, `public.comercial_parametro_orcamento.alteracao_aprovacao_modo`
- **colunas** alterado (1): `public.salespeople.commission_rate`
- **constraints** adicionado (6): `private.comissao_percentual_dp.comissao_percentual_dp_faixa_check`, `private.comissao_percentual_dp.comissao_percentual_dp_pkey`, `private.vendedor_dp.vendedor_dp_pkey`, `private.vendedor_dp.vendedor_dp_salesperson_id_fkey`, `public.comercial_parametro_orcamento.comercial_parametro_orcamento_aprovacao_horas_check`, `public.comercial_parametro_orcamento.comercial_parametro_orcamento_aprovacao_modo_check`
- **constraints** alterado (1): `public.comercial_excecao.comercial_excecao_tipo_check`
- **cron jobs** adicionado (1): `317:alteracao-pedido-cobrar-30min`
- **cron jobs** alterado (2): `256:generate-executive-briefing-daily`, `289:winloss-webhook-dispatcher-5min`
- **functions** adicionado (11): `private.alteracao_pedido_cobrar_atraso(p_agora timestamp with time zone)`, `private.dp_tratar_evento(p_evento_id uuid)`, `private.fn_trava_percentual_comissao_fechada()`, `private.pedido_minimo_avisar(p_menos uuid, p_titulo text, p_texto text, p_url text, p_rotulo text, p_metadata jsonb)`, `private.pedido_minimo_liberado(p_quote_id uuid, p_valor numeric)`, `private.tg_alteracao_pedido_prazo()`, `private.tg_excecao_pedido_minimo_avisa()`, `private.tg_excecao_pedido_minimo_confere()`, `private.tg_orders_pedido_minimo()`, `private.valor_em_reais(p_valor numeric, p_moeda text, p_taxa numeric)`, `public.comercial_parametro_orcamento_definir(p_validade_dias integer, p_pedido_minimo numeric, p_pedido_minimo_modo text, p_motivo text, p_alteracao_aprovacao_horas integer, p_alteracao_aprovacao_modo text)`
- **functions** removido (1): `public.comercial_parametro_orcamento_definir(p_validade_dias integer, p_pedido_minimo numeric, p_pedido_minimo_modo text, p_motivo text)`
- **functions** alterado (16): `private.alteracao_pedido_avisar(p_users uuid[], p_order_id uuid, p_titulo text, p_texto text)`, `private.fn_commission_rule_for(p_salesperson_id uuid, p_category text, p_amount numeric, p_month date)`, `private.tg_quotes_motivo_de_perda_da_lista()`, `private.tg_quotes_pedido_minimo()`, `public.alteracao_pedido_decidir(p_id uuid, p_area text, p_aprovar boolean, p_observacao text)`, `public.alteracao_pedido_listar(p_order_id uuid)`, `public.comercial_horas_uteis_somar(p_base timestamp with time zone, p_horas numeric)`, `public.comercial_parametro_orcamento_vigente()`, `public.eh_dia_util(_data date, _uf text)`, `public.eventos_tratador_do_sistema(p_evento_id uuid)`, `public.get_current_salesperson_id()`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.orcamento_preparar_envio(p_quote_id uuid)`, `public.pode_aprovar_comercial()`, `public.sync_quote_to_sale_status()`
- **indexes** adicionado (5): `private.comissao_percentual_dp_colaborador_idx`, `private.comissao_percentual_dp_pkey`, `private.vendedor_dp_colaborador_idx`, `private.vendedor_dp_pkey`, `public.comercial_excecao_minimo_uma_pendente`
- **migrations** adicionado (6): `20270334000000_20270334000000_pausa_rotinas_que_so_recusam`, `20270335000000_20270335000000_excecao_de_pedido_minimo`, `20270336000000_20270336000000_prazo_das_aprovacoes_de_alteracao`, `20270337000000_20270337000000_comissao_unica_de_4_por_cento`, `20270338000000_20270338000000_comissao_com_percentual_do_dp`, `20270339000000_20270339000000_orcamento_vencido_sai_com_motivo`
- **tabelas** adicionado (2): `private.comissao_percentual_dp`, `private.vendedor_dp`
- **triggers** adicionado (5): `public.alteracao_pedido.trg_alteracao_pedido_prazo`, `public.comercial_excecao.trg_comercial_excecao_minimo_avisa`, `public.comercial_excecao.trg_comercial_excecao_minimo_confere`, `public.commissions.trg_trava_percentual_comissao_fechada`, `public.orders.trg_confere_minimo_na_confirmacao`
- **triggers** alterado (1): `public.quotes.trg_quotes_pedido_minimo`

## 2026-12-27 13:29 UTC

- **functions** alterado (59): `private.alteracao_pedido_areas_de(p_user uuid)`, `private.alteracao_pedido_avisar(p_users uuid[], p_order_id uuid, p_titulo text, p_texto text)`, `private.badges_desde()`, `private.bloquear_giro_direto()`, `private.conceder_badges(p_salesperson_id uuid, p_condicao text, p_valor bigint)`, `private.conceder_badges_ranking_mensal(p_mes date)`, `private.eh_motivo_de_perda(p_motivo text)`, `private.fixar_data_atividade()`, `private.follow_up_marca_ativacao()`, `private.follow_up_rotina_diaria(p_agora timestamp with time zone)`, `private.lancar_ajuste_de_xp()`, `private.notify_rank_overtake()`, `private.pedido_envio_parcial_conferir(p_order_id uuid, p_itens jsonb)`, `private.progressive_goal_apply(p_salesperson_id uuid, p_delta numeric)`, `private.progressive_goal_from_sale()`, `private.tg_order_items_guarda_formalizado()`, `private.tg_orders_guarda_formalizado()`, `private.tg_quotes_motivo_de_perda_da_lista()`, `private.tg_quotes_pedido_minimo()`, `private.tg_quotes_validade_da_proposta()`, `private.tg_sales_motivo_de_perda_da_lista()`, `private.trg_badges_atividade()`, `private.trg_badges_duelo()`, `private.trg_badges_liga()`, `private.trg_badges_missao()`, `private.trg_badges_reacao()`, `private.trg_badges_roleta()`, `private.trg_badges_venda()`, `public.add_league_weekly_xp(p_salesperson_id uuid, p_xp integer)`, `public.alteracao_pedido_aprovador_definir(p_area text, p_email text, p_ativo boolean)`, `public.alteracao_pedido_aprovadores()`, `public.alteracao_pedido_cancelar(p_id uuid)`, `public.alteracao_pedido_confirmar_cliente(p_id uuid, p_prova_id uuid)`, `public.alteracao_pedido_decidir(p_id uuid, p_area text, p_aprovar boolean, p_observacao text)`, `public.alteracao_pedido_listar(p_order_id uuid)`, `public.alteracao_pedido_solicitar(p_order_id uuid, p_itens jsonb, p_motivo text, p_prazo_novo date, p_outras_mudancas text)`, `public.audit_log_row_change()`, `public.bi_vendas_ganhas_por_cliente(p_desde timestamp with time zone, p_ate timestamp with time zone, p_statuses text[])`, `public.bi_vendas_por_status(p_salesperson_ids uuid[], p_desde timestamp with time zone, p_ate timestamp with time zone, p_statuses text[])`, `public.comercial_horas_uteis_somar(p_base timestamp with time zone, p_horas numeric)` … (+19)

## 2026-12-26 22:38 UTC

- **colunas** adicionado (44): `public.alteracao_pedido.aprovada_em`, `public.alteracao_pedido.encerrada_em`, `public.alteracao_pedido.encerrada_por`, `public.alteracao_pedido.id`, `public.alteracao_pedido.itens`, `public.alteracao_pedido.motivo`, `public.alteracao_pedido.order_id`, `public.alteracao_pedido.outras_mudancas`, `public.alteracao_pedido.prazo_anterior`, `public.alteracao_pedido.prazo_novo`, `public.alteracao_pedido.prova_cliente_id`, `public.alteracao_pedido.solicitado_em`, `public.alteracao_pedido.solicitado_por`, `public.alteracao_pedido.status`, `public.alteracao_pedido.valor_anterior`, `public.alteracao_pedido.valor_novo`, `public.alteracao_pedido_aprovador.alterado_em`, `public.alteracao_pedido_aprovador.alterado_por`, `public.alteracao_pedido_aprovador.area`, `public.alteracao_pedido_aprovador.ativo`, `public.alteracao_pedido_aprovador.user_id`, `public.alteracao_pedido_decisao.alteracao_id`, `public.alteracao_pedido_decisao.aprovador`, `public.alteracao_pedido_decisao.aprovou`, `public.alteracao_pedido_decisao.area`, `public.alteracao_pedido_decisao.decidido_em`, `public.alteracao_pedido_decisao.observacao`, `public.comercial_parametro_orcamento.criado_em`, `public.comercial_parametro_orcamento.criado_por`, `public.comercial_parametro_orcamento.id`, `public.comercial_parametro_orcamento.motivo`, `public.comercial_parametro_orcamento.pedido_minimo`, `public.comercial_parametro_orcamento.pedido_minimo_modo`, `public.comercial_parametro_orcamento.validade_dias`, `public.pedido_envio_parcial.decidido_em`, `public.pedido_envio_parcial.decidido_por`, `public.pedido_envio_parcial.id`, `public.pedido_envio_parcial.itens`, `public.pedido_envio_parcial.motivo`, `public.pedido_envio_parcial.observacao` … (+4)
- **constraints** adicionado (28): `public.alteracao_pedido.alteracao_pedido_aplicada_tem_prova_check`, `public.alteracao_pedido.alteracao_pedido_encerrada_por_fkey`, `public.alteracao_pedido.alteracao_pedido_order_id_fkey`, `public.alteracao_pedido.alteracao_pedido_pkey`, `public.alteracao_pedido.alteracao_pedido_prova_cliente_id_fkey`, `public.alteracao_pedido.alteracao_pedido_solicitado_por_fkey`, `public.alteracao_pedido.alteracao_pedido_status_check`, `public.alteracao_pedido.alteracao_pedido_valor_check`, `public.alteracao_pedido_aprovador.alteracao_pedido_aprovador_alterado_por_fkey`, `public.alteracao_pedido_aprovador.alteracao_pedido_aprovador_area_check`, `public.alteracao_pedido_aprovador.alteracao_pedido_aprovador_pkey`, `public.alteracao_pedido_aprovador.alteracao_pedido_aprovador_user_id_fkey`, `public.alteracao_pedido_decisao.alteracao_pedido_decisao_alteracao_id_fkey`, `public.alteracao_pedido_decisao.alteracao_pedido_decisao_aprovador_fkey`, `public.alteracao_pedido_decisao.alteracao_pedido_decisao_area_check`, `public.alteracao_pedido_decisao.alteracao_pedido_decisao_pkey`, `public.alteracao_pedido_decisao.alteracao_pedido_decisao_uma_por_pessoa`, `public.comercial_parametro_orcamento.comercial_parametro_orcamento_criado_por_fkey`, `public.comercial_parametro_orcamento.comercial_parametro_orcamento_minimo_check`, `public.comercial_parametro_orcamento.comercial_parametro_orcamento_modo_check`, `public.comercial_parametro_orcamento.comercial_parametro_orcamento_pkey`, `public.comercial_parametro_orcamento.comercial_parametro_orcamento_validade_check`, `public.pedido_envio_parcial.pedido_envio_parcial_decidido_por_fkey`, `public.pedido_envio_parcial.pedido_envio_parcial_itens_check`, `public.pedido_envio_parcial.pedido_envio_parcial_order_id_fkey`, `public.pedido_envio_parcial.pedido_envio_parcial_pkey`, `public.pedido_envio_parcial.pedido_envio_parcial_solicitado_por_fkey`, `public.pedido_envio_parcial.pedido_envio_parcial_status_check`
- **functions** adicionado (24): `private.alteracao_pedido_areas_de(p_user uuid)`, `private.alteracao_pedido_avisar(p_users uuid[], p_order_id uuid, p_titulo text, p_texto text)`, `private.eh_motivo_de_perda(p_motivo text)`, `private.pedido_envio_parcial_conferir(p_order_id uuid, p_itens jsonb)`, `private.tg_order_items_guarda_formalizado()`, `private.tg_orders_guarda_formalizado()`, `private.tg_quotes_motivo_de_perda_da_lista()`, `private.tg_quotes_pedido_minimo()`, `private.tg_quotes_validade_da_proposta()`, `private.tg_sales_motivo_de_perda_da_lista()`, `public.alteracao_pedido_aprovador_definir(p_area text, p_email text, p_ativo boolean)`, `public.alteracao_pedido_aprovadores()`, `public.alteracao_pedido_cancelar(p_id uuid)`, `public.alteracao_pedido_confirmar_cliente(p_id uuid, p_prova_id uuid)`, `public.alteracao_pedido_decidir(p_id uuid, p_area text, p_aprovar boolean, p_observacao text)`, `public.alteracao_pedido_listar(p_order_id uuid)`, `public.alteracao_pedido_solicitar(p_order_id uuid, p_itens jsonb, p_motivo text, p_prazo_novo date, p_outras_mudancas text)`, `public.comercial_parametro_orcamento_definir(p_validade_dias integer, p_pedido_minimo numeric, p_pedido_minimo_modo text, p_motivo text)`, `public.comercial_parametro_orcamento_vigente()`, `public.orcamento_preparar_envio(p_quote_id uuid)`, `public.pedido_envio_parcial_cancelar(p_id uuid)`, `public.pedido_envio_parcial_decidir(p_id uuid, p_autorizar boolean, p_observacao text)`, `public.pedido_envio_parcial_fila()`, `public.pedido_envio_parcial_solicitar(p_order_id uuid, p_itens jsonb, p_motivo text)`
- **functions** alterado (6): `public.fn_marcar_dados_de_teste_existentes()`, `public.get_current_salesperson_id()`, `public.has_role(_user_id uuid, _role app_role)`, `public.increment_sales_streak(p_salesperson_id uuid)`, `public.log_rate_limit(p_identifier text, p_identifier_type text, p_action text, p_blocked boolean)`, `public.pode_aprovar_comercial()`
- **grants** adicionado (7): `public.alteracao_pedido:service_role`, `public.alteracao_pedido_aprovador:service_role`, `public.alteracao_pedido_decisao:service_role`, `public.comercial_parametro_orcamento:authenticated`, `public.comercial_parametro_orcamento:service_role`, `public.pedido_envio_parcial:authenticated`, `public.pedido_envio_parcial:service_role`
- **indexes** adicionado (12): `public.alteracao_pedido_aprovador_pkey`, `public.alteracao_pedido_aprovador_user_idx`, `public.alteracao_pedido_decisao_pkey`, `public.alteracao_pedido_decisao_uma_por_pessoa`, `public.alteracao_pedido_order_idx`, `public.alteracao_pedido_pkey`, `public.alteracao_pedido_uma_aberta`, `public.comercial_parametro_orcamento_criado_por_idx`, `public.comercial_parametro_orcamento_pkey`, `public.pedido_envio_parcial_order_idx`, `public.pedido_envio_parcial_pkey`, `public.pedido_envio_parcial_um_pendente`
- **lints** adicionado (10): `fk_without_index:public.alteracao_pedido.alteracao_pedido_encerrada_por_fkey`, `fk_without_index:public.alteracao_pedido.alteracao_pedido_prova_cliente_id_fkey`, `fk_without_index:public.alteracao_pedido.alteracao_pedido_solicitado_por_fkey`, `fk_without_index:public.alteracao_pedido_aprovador.alteracao_pedido_aprovador_alterado_por_fkey`, `fk_without_index:public.alteracao_pedido_decisao.alteracao_pedido_decisao_aprovador_fkey`, `fk_without_index:public.pedido_envio_parcial.pedido_envio_parcial_decidido_por_fkey`, `fk_without_index:public.pedido_envio_parcial.pedido_envio_parcial_solicitado_por_fkey`, `rls_no_policies:public.alteracao_pedido`, `rls_no_policies:public.alteracao_pedido_aprovador`, `rls_no_policies:public.alteracao_pedido_decisao`
- **migrations** adicionado (4): `20270330000000_sete_motivos_de_perda_no_banco`, `20270331000000_validade_e_pedido_minimo_do_orcamento`, `20270332000000_envio_parcial_autorizado_pelo_coordenador`, `20270333000000_alteracao_de_pedido_formalizado`
- **policies (RLS)** adicionado (2): `public.comercial_parametro_orcamento.comercial_parametro_orcamento_select`, `public.pedido_envio_parcial.pedido_envio_parcial_select`
- **tabelas** adicionado (5): `public.alteracao_pedido`, `public.alteracao_pedido_aprovador`, `public.alteracao_pedido_decisao`, `public.comercial_parametro_orcamento`, `public.pedido_envio_parcial`
- **triggers** adicionado (6): `public.order_items.trg_order_items_guarda_formalizado`, `public.orders.trg_orders_guarda_formalizado`, `public.quotes.trg_quotes_motivo_de_perda_da_lista`, `public.quotes.trg_quotes_pedido_minimo`, `public.quotes.trg_quotes_validade_da_proposta`, `public.sales.trg_sales_motivo_de_perda_da_lista`

## 2026-12-26 14:06 UTC

- **colunas** adicionado (8): `private.progressive_goal_sales.amount`, `private.progressive_goal_sales.created_at`, `private.progressive_goal_sales.sale_id`, `private.progressive_goal_sales.salesperson_id`, `private.progressive_goal_sales.updated_at`, `public.follow_up_settings.auto_reactivate_since`, `public.follow_up_settings.cadence_alerts_enabled`, `public.follow_up_settings.cadence_alerts_since`
- **colunas** alterado (1): `public.price_alerts.alert_type`
- **constraints** adicionado (2): `private.progressive_goal_sales.progressive_goal_sales_pkey`, `private.progressive_goal_sales.progressive_goal_sales_salesperson_id_fkey`
- **constraints** alterado (1): `public.price_alerts.price_alerts_alert_type_check`
- **cron jobs** adicionado (2): `315:follow-up-rotina-diaria`, `316:conceder-badges-ranking-mensal`
- **functions** adicionado (18): `private.badges_desde()`, `private.bloquear_giro_direto()`, `private.conceder_badges(p_salesperson_id uuid, p_condicao text, p_valor bigint)`, `private.conceder_badges_ranking_mensal(p_mes date)`, `private.fixar_data_atividade()`, `private.follow_up_marca_ativacao()`, `private.follow_up_rotina_diaria(p_agora timestamp with time zone)`, `private.lancar_ajuste_de_xp()`, `private.notify_rank_overtake()`, `private.progressive_goal_apply(p_salesperson_id uuid, p_delta numeric)`, `private.progressive_goal_from_sale()`, `private.trg_badges_atividade()`, `private.trg_badges_duelo()`, `private.trg_badges_liga()`, `private.trg_badges_missao()`, `private.trg_badges_reacao()`, `private.trg_badges_roleta()`, `private.trg_badges_venda()`
- **functions** alterado (16): `public.audit_log_row_change()`, `public.auto_enroll_quote_cadence()`, `public.check_price_threats()`, `public.enroll_quote_in_cadence(_quote_id uuid, _cadence_id uuid, _prioridade text)`, `public.fn_marcar_dados_de_teste_existentes()`, `public.get_current_salesperson_id()`, `public.handle_updated_at()`, `public.increment_sales_streak(p_salesperson_id uuid)`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.log_rate_limit(p_identifier text, p_identifier_type text, p_action text, p_blocked boolean)`, `public.notify_asset_ai_status()`, `public.notify_asset_influence_boost()`, `public.process_audit_log()`, `public.process_lead_intent_event(p_prospect_cadence_id uuid, p_event_type text, p_details jsonb)`, `public.validate_mood_value()`
- **grants** alterado (1): `public.salesperson_badges:authenticated`
- **indexes** adicionado (2): `private.idx_progressive_goal_sales_salesperson_id`, `private.progressive_goal_sales_pkey`
- **lints** removido (4): `policy_auth_fn_not_wrapped:public.combo_tracking.Users can insert own combo_tracking`, `policy_auth_fn_not_wrapped:public.combo_tracking.Users can update own combo_tracking`, `policy_auth_fn_not_wrapped:public.league_members.Users can insert own league_members`, `rpc_anon_executable:public.fn_marcar_dados_de_teste_existentes()`
- **migrations** adicionado (8): `20270310000000_20270310000000_combo_e_liga_sem_escrita_direta_do_vendedor`, `20270311000000_funcoes_internas_sem_execute_para_usuario`, `20270312000000_20270312000000_xp_do_admin_chega_ao_vendedor`, `20270313000000_20270313000000_gravacoes_que_sempre_falham`, `20270314000000_20270314000000_vendedor_ve_o_que_e_dele`, `20270317000000_follow_up_alertas_e_reativacao_classe_a`, `20270319000000_concede_badges_colecionaveis`, `20270320000000_arena_metas_progressivas_e_ultrapassagem`
- **policies (RLS)** removido (2): `public.combo_tracking.Users can insert own combo_tracking`, `public.combo_tracking.Users can update own combo_tracking`
- **policies (RLS)** alterado (4): `public.client_churn_alerts_state.Users can view their own churn alert state`, `public.league_members.Users can insert own league_members`, `public.whatsapp_conversations.Users can log WhatsApp messages`, `public.whatsapp_conversations.Users can view WhatsApp conversations for their sales`
- **tabelas** adicionado (1): `private.progressive_goal_sales`
- **triggers** adicionado (15): `private.progressive_goal_sales.set_updated_at`, `public.activities.trg_badges_atividade`, `public.activities.trg_fixar_data_atividade`, `public.daily_challenge_progress.trg_badges_missao`, `public.feed_reactions.trg_badges_reacao`, `public.follow_up_settings.tr_follow_up_marca_ativacao`, `public.league_members.trg_badges_liga`, `public.prize_wheel_spins.trg_badges_roleta`, `public.prize_wheel_spins.trg_bloquear_giro_direto`, `public.sales.trg_badges_venda`, `public.sales.trg_meta_progressiva_venda`, `public.sales.trg_ultrapassagem_ranking_ins`, `public.sales.trg_ultrapassagem_ranking_upd`, `public.weekly_matchups.trg_badges_duelo`, `public.xp_adjustments.tr_lancar_ajuste_de_xp`
- **triggers** alterado (1): `public.api_tokens.trg_audit_api_tokens`

## 2026-12-26 06:19 UTC

- **functions** alterado (1): `public.bi_vendas_ganhas_por_cliente(p_desde timestamp with time zone, p_ate timestamp with time zone, p_statuses text[])`

## 2026-12-25 23:46 UTC

- **colunas** adicionado (31): `public.contratos_produzidos.chave_negocio`, `public.contratos_produzidos.criado_em`, `public.contratos_produzidos.dono`, `public.contratos_produzidos.tipo`, `public.contratos_produzidos.versao`, `public.evento_fila_motivos.destino`, `public.evento_fila_motivos.mais_antiga`, `public.evento_fila_motivos.motivo`, `public.evento_fila_motivos.quantidade`, `public.evento_inbox_erros.erro`, `public.evento_inbox_erros.evento_id`, `public.evento_inbox_erros.primeiro_em`, `public.evento_inbox_erros.resolvido_em`, `public.evento_inbox_erros.tentativas`, `public.evento_inbox_erros.tipo`, `public.evento_inbox_erros.ultimo_em`, `public.evento_publicacao_falha.dados`, `public.evento_publicacao_falha.ids`, `public.evento_publicacao_falha.republicado_em`, `public.evento_publicacao_falha.versao`, `public.evento_rota_entrada.origem`, `public.evento_rota_entrada.testes_recebidos`, `public.evento_rota_entrada.ultimo_teste_recebido_em`, `public.evento_rota_saude.ativo`, `public.evento_rota_saude.destino`, `public.evento_rota_saude.situacao`, `public.evento_rota_saude.ultima_entrega_real_em`, `public.evento_rota_saude.ultimo_teste_em`, `public.evento_rota_saude.ultimo_teste_entregue_em`, `public.evento_rota_saude.ultimo_teste_erro`, `public.evento_rota_saude.ultimo_teste_status`
- **constraints** adicionado (5): `public.contratos_produzidos.contratos_produzidos_pkey`, `public.contratos_produzidos.contratos_produzidos_tipo_check`, `public.contratos_produzidos.contratos_produzidos_versao_check`, `public.evento_inbox_erros.evento_inbox_erros_evento_id_fkey`, `public.evento_inbox_erros.evento_inbox_erros_pkey`
- **functions** adicionado (13): `private.champions_falha_republicada_entrega()`, `private.champions_fato_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `private.champions_outbox_enfileirar_sem_entrega(p_tipo text, p_desde timestamp with time zone, p_limite integer)`, `public.evento_inbox_ao_receber()`, `public.evento_inbox_processar(p_evento_id uuid, p_processar text)`, `public.eventos_cron_valido(p_token text)`, `public.eventos_destino_ativar(p_nome text, p_ativo boolean)`, `public.eventos_destino_salvar(p_nome text, p_url text, p_tipos text[], p_segredo_env text, p_ativo boolean, p_max_tentativas integer)`, `public.eventos_receber(p_evento_id uuid, p_tipo text, p_origem text, p_ocorrido_em timestamp with time zone, p_ids jsonb, p_dados jsonb, p_processar text)`, `public.eventos_republicar_sem_destino(p_tipo text, p_limite integer)`, `public.eventos_rota_testar(p_origem text, p_destino text)`, `public.eventos_segredo_destino(p_nome text)`, `public.eventos_tratador_do_sistema(p_evento_id uuid)`
- **functions** removido (2): `public.evento_inbox_ligacao_hello()`, `public.eventos_receber(p_evento_id uuid, p_tipo text, p_origem text, p_ocorrido_em timestamp with time zone, p_ids jsonb, p_dados jsonb)`
- **functions** alterado (8): `public.eventos_finalizar(p_evento_id uuid, p_destino text, p_ok boolean, p_erro text)`, `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.eventos_reenfileirar(p_evento_id uuid, p_destino text)`, `public.eventos_reenviar_janela(p_destino text, p_de timestamp with time zone, p_ate timestamp with time zone)`, `public.eventos_reprocessar_entrada(p_evento_id uuid)`, `public.eventos_reservar_lote(p_limite integer)`, `public.tg_publica_pedido_formalizado()`, `public.tg_publica_status_do_pedido()`
- **grants** adicionado (5): `public.contratos_produzidos:service_role`, `public.evento_fila_motivos:service_role`, `public.evento_inbox_erros:service_role`, `public.evento_rota_entrada:service_role`, `public.evento_rota_saude:service_role`
- **indexes** adicionado (5): `public.contratos_produzidos_pkey`, `public.evento_inbox_erros_abertos_idx`, `public.evento_inbox_erros_pkey`, `public.evento_publicacao_falha_aberta_idx`, `public.outbox_entregas_destino_idx`
- **lints** removido (2): `fk_without_index:public.outbox_entregas.outbox_entregas_destino_fkey`, `view_security_definer:public.evento_fila_saude`
- **migrations** adicionado (3): `20270297000000_20270297000000_sales_outbox_constraint_quarentena_e_historico`, `20270299000000_20270299000000_barramento_kit_0207`, `20270300000000_20270300000000_destinos_saem_do_placeholder`
- **policies (RLS)** adicionado (2): `public.contratos_produzidos.contratos_produzidos_service_role`, `public.evento_inbox_erros.evento_inbox_erros_service_role`
- **tabelas** adicionado (2): `public.contratos_produzidos`, `public.evento_inbox_erros`
- **triggers** adicionado (2): `public.evento_inbox.trg_evento_inbox_processar`, `public.evento_publicacao_falha.trg_champions_falha_republicada_entrega`
- **triggers** removido (1): `public.evento_inbox.trg_evento_inbox_ligacao_hello`
- **views** adicionado (3): `public.evento_fila_motivos`, `public.evento_rota_entrada`, `public.evento_rota_saude`
- **views** alterado (1): `public.evento_fila_saude`

## 2026-12-25 20:07 UTC

- **functions** adicionado (1): `public.indicadores_360_champions(desde timestamp with time zone)`
- **functions** alterado (1): `public.indicadores_360_champions(p_chave text)`
- **lints** adicionado (1): `rpc_anon_executable:public.indicadores_360_champions(desde timestamp with time zone)`
- **lints** removido (1): `rpc_anon_executable:public.indicadores_360_champions(p_chave text)`
- **migrations** adicionado (1): `20270295000000_20270295000000_porta_360_no_contrato`

## 2026-12-25 16:46 UTC

- **cron jobs** alterado (6): `11:gc-call-recording-ingest-jobs`, `14:purge-rollback-snapshots-daily`, `15:purge_old_telemetry_daily`, `294:csp-reports-purge-diario`, `7:cleanup-stale-logs-daily`, `8:purge-telemetry-retention-daily`
- **migrations** adicionado (1): `20270294000000_20270294000000_pausa_rotinas_de_expurgo`

## 2026-12-25 14:54 UTC

- **colunas** alterado (4): `public.external_seller_map.external_source`, `public.integration_connections.kind`, `public.quote_sync_inbound_log.source`, `public.quotes_inbound.source`
- **constraints** alterado (3): `public.external_seller_map.chk_external_seller_map_source_allowed`, `public.quote_sync_inbound_log.chk_qs_inbound_log_source_allowed`, `public.quotes_inbound.chk_quotes_inbound_source_allowed`
- **migrations** adicionado (2): `20270278000000_integration_kind_sem_bitrix`, `20270296000000_comentarios_sem_bitrix`
- **types/enums** alterado (1): `public.integration_kind`

## 2026-12-25 13:38 UTC

- **functions** alterado (3): `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.process_weekly_league_reset()`

## 2026-12-25 12:23 UTC

- **functions** alterado (6): `public.award_bonus_if_eligible(_bonus_id uuid, _computed_amount numeric, _bonus_kind text)`, `public.decide_approval_request(p_request_id uuid, p_decision text, p_comments text)`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.pode_aprovar_comercial()`, `public.purge_old_telemetry(_retention_days integer)`
- **migrations** adicionado (2): `20270281000000_funcoes_divergentes_reaplicadas`, `20270293000000_20270293000000_saved_filters_nao_dispara_duas_vezes`

## 2026-12-25 02:57 UTC

- **migrations** adicionado (1): `20270292000000_20270292000000_auditoria_conversao_so_com_quote_existente`

## 2026-12-25 01:43 UTC

- **functions** alterado (1): `public.fn_record_conversion_attempt(_quote_id uuid, _sale_id uuid, _order_id uuid, _order_number text, _previous_status text, _new_status text, _reused_order boolean, _idempotent boolean, _success boolean, _error_code text, _error_message text, _latency_ms integer, _request_id text)`

## 2026-12-24 17:09 UTC

- **constraints** adicionado (2): `public.quote_conversion_audit.quote_conversion_audit_quote_id_fkey`, `public.sales.sales_status_check`
- **constraints** alterado (3): `public.quote_conversion_audit.quote_conversion_audit_order_id_fkey`, `public.quote_conversion_audit.quote_conversion_audit_sale_id_fkey`, `public.quotes.quotes_status_check`
- **cron jobs** adicionado (1): `314:expire-pending-approval-requests`
- **cron jobs** removido (1): `290:expire-pending-approval-requests`
- **functions** alterado (6): `public.award_bonus_if_eligible(_bonus_id uuid, _computed_amount numeric, _bonus_kind text)`, `public.decide_approval_request(p_request_id uuid, p_decision text, p_comments text)`, `public.expire_pending_approval_requests()`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.pode_aprovar_comercial()`
- **migrations** adicionado (8): `20270284000000_20270284000000_award_bonus_valida_trigger_condition_no_servidor`, `20270285000000_20270285000000_separa_arquivado_de_ganho`, `20270286000000_20270286000000_aplica_quorum_e_prazo_de_aprovacao`, `20270287000000_20270287000000_fk_quote_conversion_audit`, `20270288000000_20270288000000_remove_indices_exatamente_duplicados`, `20270289000000_20270289000000_remove_gatilhos_duplicados_updated_at`, `20270290000000_20270290000000_check_is_first_activation_ignora_venda_excluida`, `20270291000000_20270291000000_threshold_alert_sdr_para_numeric`

## 2026-12-24 15:42 UTC

- **functions** alterado (1): `public.ensure_single_default_filter()`
- **migrations** adicionado (1): `20270283000000_saved_filters_nao_dispara_duas_vezes`
- **triggers** removido (1): `public.saved_filters.ensure_single_default_filter_trigger`

## 2026-12-24 13:14 UTC

- **functions** alterado (3): `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.process_weekly_league_reset()`
- **migrations** adicionado (1): `20270280000000_20270280000000_process_weekly_league_reset_so_gestor`

## 2026-12-24 11:06 UTC

- **migrations** adicionado (2): `20270271000000_sales_outbox_constraint_quarentena_e_historico`, `20270279000000_sales_outbox_constraint_quarentena_e_historico`

## 2026-12-24 09:52 UTC

- **functions** alterado (5): `public.get_current_salesperson_id()`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.tg_orders_copia_data_evento()`, `public.tg_quotes_propaga_data_evento()`
- **migrations** adicionado (1): `20270269000000_20270269000000_data_do_evento_do_cliente`

## 2026-12-24 07:48 UTC

- **colunas** removido (12): `public.bitrix24_sync_logs.companies_from_bitrix`, `public.bitrix24_sync_logs.companies_to_bitrix`, `public.bitrix24_sync_logs.created_at`, `public.bitrix24_sync_logs.deals_from_bitrix`, `public.bitrix24_sync_logs.deals_to_bitrix`, `public.bitrix24_sync_logs.duration_ms`, `public.bitrix24_sync_logs.error_message`, `public.bitrix24_sync_logs.id`, `public.bitrix24_sync_logs.status`, `public.bitrix24_sync_logs.sync_type`, `public.bitrix24_sync_logs.triggered_by`, `public.icp_data.bitrix_id`
- **constraints** removido (1): `public.bitrix24_sync_logs.bitrix24_sync_logs_pkey`
- **functions** alterado (2): `public.purge_old_telemetry(_retention_days integer)`, `public.update_updated_at_column()`
- **grants** removido (2): `public.bitrix24_sync_logs:authenticated`, `public.bitrix24_sync_logs:service_role`
- **indexes** removido (4): `public.bitrix24_sync_logs_pkey`, `public.idx_bitrix24_sync_logs_created_at`, `public.idx_icp_data_bitrix_id`, `public.ux_icp_data_bitrix_id`
- **lints** removido (1): `policy_auth_fn_not_wrapped:public.bitrix24_sync_logs.Admins and managers can view sync logs`
- **migrations** adicionado (1): `20270277000000_bitrix_fora_de_verdade`
- **policies (RLS)** removido (1): `public.bitrix24_sync_logs.Admins and managers can view sync logs`
- **tabelas** removido (1): `public.bitrix24_sync_logs`
- **triggers** removido (1): `public.bitrix24_sync_logs.trg_bitrix24_sync_logs_updated_at`

## 2026-12-24 05:57 UTC

- **functions** alterado (1): `public.decide_commercial_approval(p_request_id uuid, p_status text, p_justification text)`
- **migrations** adicionado (1): `20270275000000_aprovacao_so_marca_com_efeito`

## 2026-12-24 05:07 UTC

- **functions** alterado (1): `public.decide_commercial_approval(p_request_id uuid, p_status text, p_justification text)`

## 2026-12-24 04:12 UTC

- **functions** alterado (6): `public.dias_uteis_entre(_de date, _ate date, _uf text)`, `public.fn_marcar_dados_de_teste_existentes()`, `public.is_admin_or_manager()`, `public.is_admin_or_manager(_user_id uuid)`, `public.tg_orders_herda_marca_de_teste()`, `public.tg_quotes_herda_marca_de_teste()`
- **migrations** adicionado (2): `20270273000000_20270273000000_comissao_regra_da_taxa_cadastrada`, `20270274000000_deal_health_scores_compara_com_o_vendedor`
- **policies (RLS)** alterado (1): `public.deal_health_scores.Users see own deal health`
- **vault secrets (nomes)** adicionado (2): `promo_url_inbox_singu`, `promo_url_inbox_zapp`

## 2026-12-24 00:48 UTC

- **functions** alterado (1): `public.prazo_pontualidade_painel(_dias integer)`
- **migrations** adicionado (1): `20270268000000_painel_de_prazo_sem_venda_de_teste`

## 2026-12-23 21:33 UTC

- **functions** alterado (1): `public.indicadores_360_champions(p_chave text)`

## 2026-12-23 20:17 UTC

- **colunas** adicionado (31): `public.clients.eh_teste`, `public.orders.eh_teste`, `public.quotes.eh_teste`, `public.vw_pedidos_reais.cancellation_reason`, `public.vw_pedidos_reais.client_id`, `public.vw_pedidos_reais.created_at`, `public.vw_pedidos_reais.credit_decided_at`, `public.vw_pedidos_reais.credit_limit_approved`, `public.vw_pedidos_reais.credit_max_installments`, `public.vw_pedidos_reais.credit_notes`, `public.vw_pedidos_reais.credit_status`, `public.vw_pedidos_reais.data_evento`, `public.vw_pedidos_reais.eh_teste`, `public.vw_pedidos_reais.id`, `public.vw_pedidos_reais.inicio_contagem`, `public.vw_pedidos_reais.metadata`, `public.vw_pedidos_reais.notes`, `public.vw_pedidos_reais.order_number`, `public.vw_pedidos_reais.prazo_avaliacao_id`, `public.vw_pedidos_reais.prazo_prometido`, `public.vw_pedidos_reais.prioridade_producao`, `public.vw_pedidos_reais.quote_id`, `public.vw_pedidos_reais.salesperson_id`, `public.vw_pedidos_reais.shipping`, `public.vw_pedidos_reais.singu_contato_id`, `public.vw_pedidos_reais.singu_empresa_id`, `public.vw_pedidos_reais.status`, `public.vw_pedidos_reais.subtotal`, `public.vw_pedidos_reais.total`, `public.vw_pedidos_reais.updated_at`, `public.vw_pedidos_reais.user_id`
- **functions** adicionado (3): `public.fn_marcar_dados_de_teste_existentes()`, `public.tg_orders_herda_marca_de_teste()`, `public.tg_quotes_herda_marca_de_teste()`
- **grants** adicionado (2): `public.vw_pedidos_reais:authenticated`, `public.vw_pedidos_reais:service_role`
- **indexes** adicionado (2): `public.idx_orders_eh_teste`, `public.idx_quotes_eh_teste`
- **lints** adicionado (1): `rpc_anon_executable:public.fn_marcar_dados_de_teste_existentes()`
- **migrations** adicionado (1): `20270267000000_marca_de_venda_de_teste`
- **triggers** adicionado (2): `public.orders.trg_orders_herda_marca_de_teste`, `public.quotes.trg_quotes_herda_marca_de_teste`
- **views** adicionado (1): `public.vw_pedidos_reais`

## 2026-12-23 19:39 UTC

- **colunas** adicionado (2): `public.orders.data_evento`, `public.quotes.data_evento`
- **functions** adicionado (2): `public.tg_orders_copia_data_evento()`, `public.tg_quotes_propaga_data_evento()`
- **indexes** adicionado (1): `public.idx_orders_data_evento`
- **migrations** adicionado (1): `20270266000000_data_do_evento_do_cliente`
- **triggers** adicionado (2): `public.orders.trg_orders_copia_data_evento`, `public.quotes.trg_quotes_propaga_data_evento`

## 2026-12-23 18:39 UTC

- **colunas** adicionado (7): `public.indicadores_360_chaves.ativo`, `public.indicadores_360_chaves.chave_hash`, `public.indicadores_360_chaves.criado_em`, `public.indicadores_360_chaves.empresa_id`, `public.indicadores_360_chaves.expira_em`, `public.indicadores_360_chaves.id`, `public.indicadores_360_chaves.nome`
- **constraints** adicionado (2): `public.indicadores_360_chaves.indicadores_360_chaves_chave_hash_key`, `public.indicadores_360_chaves.indicadores_360_chaves_pkey`
- **functions** adicionado (1): `public.indicadores_360_champions(p_chave text)`
- **grants** adicionado (1): `public.indicadores_360_chaves:service_role`
- **indexes** adicionado (2): `public.indicadores_360_chaves_chave_hash_key`, `public.indicadores_360_chaves_pkey`
- **lints** adicionado (2): `rls_no_policies:public.indicadores_360_chaves`, `rpc_anon_executable:public.indicadores_360_champions(p_chave text)`
- **migrations** adicionado (1): `20270265000000_porta_indicadores_360_champions`
- **tabelas** adicionado (1): `public.indicadores_360_chaves`

## 2026-12-23 17:04 UTC

- **functions** alterado (2): `public.aplicar_decisao_credito(p_order_id uuid, p_decisao text, p_limite numeric, p_parcelas integer, p_parecer text)`, `public.tg_supply_outbox_vinculo_singu()`
- **migrations** adicionado (1): `20270264000000_sales_outbox_constraint_quarentena_e_historico`

## 2026-12-23 11:27 UTC

- **functions** adicionado (1): `public.tg_supply_outbox_vinculo_singu()`
- **migrations** adicionado (1): `20270263000000_supply_outbox_leva_empresa_do_singu`
- **triggers** adicionado (1): `public.supply_outbox.trg_supply_outbox_vinculo_singu`

## 2026-12-23 00:30 UTC

- **functions** alterado (1): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`
- **migrations** adicionado (1): `20270262000000_evento_sem_destino_fica_na_outbox`

## 2026-12-22 22:11 UTC

- **constraints** alterado (3): `public.cadence_ab_assignments.cadence_ab_assignments_prospect_cadence_id_fkey`, `public.cadence_tasks.cadence_tasks_prospect_cadence_id_fkey`, `public.quote_client_approval_evidence.quote_client_approval_evidence_quote_id_fkey`
- **migrations** adicionado (1): `20270261000000_apagar_orcamento_leva_prova_e_cadencia`

## 2026-12-22 21:10 UTC

- Snapshot inicial.

