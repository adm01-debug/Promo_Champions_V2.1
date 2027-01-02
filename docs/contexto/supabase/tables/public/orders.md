# public.orders

> Tabela public.orders. Estrutura registrada no catálogo do PostgreSQL: id uuid NOT NULL DEFAULT gen_random_uuid(), user_id uuid NULLABLE, order_number text NOT NULL, status text NOT NULL DEFAULT 'pending'::text, subtotal numeric(12,2) NOT NULL DEFAULT 0, shipping numeric(12,2) NOT NULL DEFAULT 0, total numeric(12,2) NOT NULL DEFAULT 0, cancellation_reason text NULLABLE, created_at timestamp with time zone NOT NULL DEFAULT now(), updated_at timestamp with time zone NOT NULL DEFAULT now(), quote_id uuid NULLABLE, client_id uuid NULLABLE, salesperson_id uuid NULLABLE, notes text NULLABLE, metadata jsonb NULLABLE DEFAULT '{}'::jsonb. Relacionamentos FK: client_id → public.clients(id); quote_id → public.quotes(id); salesperson_id → public.salespeople(id).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | private.orders_visiveis, public.v_quote_to_sale_invariants, public.vw_pedidos_reais |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.orders. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `user_id` | `uuid` | sim |  |  | Coluna user_id da tabela public.orders. Tipo PostgreSQL: uuid. Aceita NULL. |
| 3 | `order_number` | `text` | não |  |  | Coluna order_number da tabela public.orders. Tipo PostgreSQL: text. Não aceita NULL. |
| 4 | `status` | `text` | não | `'pending'::text` |  | Coluna status da tabela public.orders. Tipo PostgreSQL: text. Não aceita NULL. Valor padrão: 'pending'::text. Validação CHECK: CHECK (status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'preparing'::text, 'shipped'::text, 'delivered'::text, 'cancelled'::text])). |
| 5 | `subtotal` | `numeric(12,2)` | não | `0` |  | Coluna subtotal da tabela public.orders. Tipo PostgreSQL: numeric(12,2). Não aceita NULL. Valor padrão: 0. |
| 6 | `shipping` | `numeric(12,2)` | não | `0` |  | Coluna shipping da tabela public.orders. Tipo PostgreSQL: numeric(12,2). Não aceita NULL. Valor padrão: 0. |
| 7 | `total` | `numeric(12,2)` | não | `0` |  | Coluna total da tabela public.orders. Tipo PostgreSQL: numeric(12,2). Não aceita NULL. Valor padrão: 0. Validação CHECK: CHECK (total IS NULL OR total >= 0::numeric) NOT VALID. |
| 8 | `cancellation_reason` | `text` | sim |  |  | Coluna cancellation_reason da tabela public.orders. Tipo PostgreSQL: text. Aceita NULL. |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  | Coluna created_at da tabela public.orders. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  | Coluna updated_at da tabela public.orders. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |
| 11 | `quote_id` | `uuid` | sim |  |  | Coluna quote_id da tabela public.orders. Tipo PostgreSQL: uuid. Aceita NULL. Referência FK: public.quotes(id). |
| 12 | `client_id` | `uuid` | sim |  |  | Coluna client_id da tabela public.orders. Tipo PostgreSQL: uuid. Aceita NULL. Referência FK: public.clients(id). |
| 13 | `salesperson_id` | `uuid` | sim |  |  | Coluna salesperson_id da tabela public.orders. Tipo PostgreSQL: uuid. Aceita NULL. Referência FK: public.salespeople(id). |
| 14 | `notes` | `text` | sim |  |  | Coluna notes da tabela public.orders. Tipo PostgreSQL: text. Aceita NULL. |
| 15 | `metadata` | `jsonb` | sim | `'{}'::jsonb` |  | Coluna metadata da tabela public.orders. Tipo PostgreSQL: jsonb. Aceita NULL. Valor padrão: '{}'::jsonb. |
| 16 | `credit_status` | `text` | não | `'nao_aplicavel'::text` |  |  |
| 17 | `credit_limit_approved` | `numeric(12,2)` | sim |  |  |  |
| 18 | `credit_max_installments` | `integer` | sim |  |  |  |
| 19 | `credit_notes` | `text` | sim |  |  |  |
| 20 | `credit_decided_at` | `timestamp with time zone` | sim |  |  |  |
| 21 | `prazo_prometido` | `date` | sim |  |  |  |
| 22 | `inicio_contagem` | `date` | sim |  |  |  |
| 23 | `prioridade_producao` | `text` | sim |  |  |  |
| 24 | `prazo_avaliacao_id` | `uuid` | sim |  |  |  |
| 25 | `singu_empresa_id` | `text` | sim |  |  | Id da empresa no Singu (dono do cadastro de clientes), copiado do orçamento de origem. |
| 26 | `singu_contato_id` | `text` | sim |  |  | Id do contato no Singu que pediu, copiado do orçamento de origem. |
| 27 | `data_evento` | `date` | sim |  |  | Copia da data do evento do orcamento, herdada na formalizacao. Quando o pedido nao veio de orcamento, o vendedor informa direto. |
| 28 | `eh_teste` | `boolean` | não | `false` |  | Pedido de teste/demonstracao. Fica fora de todo indicador de negocio. |
| 29 | `tipo_pedido` | `text` | sim |  |  | Tipo do pedido no contrato pedido.formalizado v2. Nulo: evento se ha data de evento, urgente se a producao e urgente, senao padrao. |
| 30 | `entregas` | `jsonb` | sim |  |  | Enderecos de entrega, no formato de dados.entregas do contrato pedido.formalizado v2. |
| 31 | `cliente_razao_social` | `text` | sim |  |  | Razao social de faturamento informada no pedido; nula: a do cadastro do cliente. |
| 32 | `cliente_cnpj` | `text` | sim |  |  | CNPJ de faturamento informado no pedido; nulo: o do cadastro do cliente. |
| 33 | `cliente_inscricao_estadual` | `text` | sim |  |  | Inscricao estadual de faturamento, ou ISENTO. |
| 34 | `condicao_pagamento` | `text` | sim |  |  | Condicao de pagamento como esta no aceite. |
| 35 | `etapa` | `text` | sim |  |  | Etapa em que todos os itens ja chegaram, calculada dos avisos em pedido_fato. Nula: nenhum aviso ainda. |
| 36 | `etapa_em` | `timestamp with time zone` | sim |  |  | Quando a etapa mudou pela ultima vez. |
| 37 | `sinal_percentual` | `numeric(5,2)` | sim |  |  | Sinal exigido, de 0 a 100. Definido pelo Financeiro na analise de credito. |
| 38 | `sinal_valor` | `numeric(12,2)` | sim |  |  | Valor do sinal, em reais, como o Financeiro calculou. |
| 39 | `modo_fiscal` | `text` | sim |  |  | Como a nota sai: remessa_e_venda_apos_entrega ou venda_na_saida. Definido pelo Financeiro. |
| 40 | `modo_fiscal_versao` | `integer` | sim |  |  | Versao do modo fiscal no Financeiro: 1 na aprovacao, mais 1 a cada mudanca. So sobe. |
| 41 | `modo_fiscal_em` | `timestamp with time zone` | sim |  |  |  |
| 42 | `modo_fiscal_motivo` | `text` | sim |  |  | Por que o modo fiscal mudou, nas palavras do Financeiro. Vazio enquanto vale o da aprovacao. |
| 43 | `credit_refusal_reason` | `text` | sim |  |  | Por que o Financeiro reprovou: credito, margem ou outro. |
| 44 | `modo_fiscal_a_conferir` | `text` | sim |  |  | Modo fiscal que o Financeiro mandou e o Champions nao conhece, como veio. Vazio quando modo_fiscal vale. |
| 45 | `sem_evento` | `boolean` | não | `false` |  | Pedido sem evento/data do cliente: dispensa a data do evento e segue para a logistica. |
| 46 | `sinal_pago_em` | `timestamp with time zone` | sim |  |  | Quando o Financeiro confirmou que o sinal caiu. Nulo = sinal cobrado e nao pago. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| orders_client_id_fkey | FOREIGN KEY | `FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| orders_credit_refusal_reason_check | CHECK | `CHECK (credit_refusal_reason = ANY (ARRAY['credito'::text, 'margem'::text, 'outro'::text]))` |  |  | sim |
| orders_credit_status_check | CHECK | `CHECK (credit_status = ANY (ARRAY['nao_aplicavel'::text, 'aguardando_credito'::text, 'aprovado'::text, 'reprovado'::text]))` |  |  | sim |
| orders_entregas_check | CHECK | `CHECK (jsonb_typeof(entregas) = 'array'::text)` |  |  | sim |
| orders_modo_fiscal_check | CHECK | `CHECK (modo_fiscal = ANY (ARRAY['remessa_e_venda_apos_entrega'::text, 'venda_na_saida'::text]))` |  |  | sim |
| orders_modo_fiscal_versao_check | CHECK | `CHECK (modo_fiscal_versao > 0)` |  |  | sim |
| orders_order_number_key | UNIQUE | `UNIQUE (order_number)` |  |  | sim |
| orders_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| orders_prazo_avaliacao_id_fkey | FOREIGN KEY | `FOREIGN KEY (prazo_avaliacao_id) REFERENCES comercial_politica_avaliacao(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| orders_quote_id_fkey | FOREIGN KEY | `FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| orders_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| orders_sinal_percentual_check | CHECK | `CHECK (sinal_percentual >= 0::numeric AND sinal_percentual <= 100::numeric)` |  |  | sim |
| orders_sinal_valor_check | CHECK | `CHECK (sinal_valor >= 0::numeric)` |  |  | sim |
| orders_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'preparing'::text, 'shipped'::text, 'delivered'::text, 'cancelled'::text]))` |  |  | sim |
| orders_tipo_pedido_check | CHECK | `CHECK (tipo_pedido = ANY (ARRAY['padrao'::text, 'evento'::text, 'urgente'::text, 'amostra'::text, 'reposicao'::text]))` |  |  | sim |
| orders_total_non_negative | CHECK | `CHECK (total IS NULL OR total >= 0::numeric)` |  |  | sim |
| trg_publica_pedido_formalizado | t | `TRIGGER DEFERRABLE INITIALLY DEFERRED` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| private.pedido_cancelamento | pedido_cancelamento_order_id_fkey | order_id | RESTRICT |
| private.pedido_teste_saida | pedido_teste_saida_order_id_fkey | order_id | RESTRICT |
| public.alteracao_pedido | alteracao_pedido_order_id_fkey | order_id | RESTRICT |
| public.commissions | commissions_pedido_id_fkey | pedido_id | SET NULL |
| public.credit_outbox | credit_outbox_order_id_fkey | order_id | CASCADE |
| public.devolucao_caso | devolucao_caso_order_id_fkey | order_id | RESTRICT |
| public.order_items | order_items_order_id_fkey | order_id | CASCADE |
| public.order_status_events | order_status_events_order_id_fkey | order_id | CASCADE |
| public.pedido_envio_parcial | pedido_envio_parcial_order_id_fkey | order_id | RESTRICT |
| public.pedido_fato | pedido_fato_order_id_fkey | order_id | CASCADE |
| public.quote_conversion_audit | quote_conversion_audit_order_id_fkey | order_id | SET NULL |
| public.sales_outbox | sales_outbox_order_id_fkey | order_id | CASCADE |
| public.supply_outbox | supply_outbox_order_id_fkey | order_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_orders_client_id | btree | client_id | não | sim |  | `CREATE INDEX idx_orders_client_id ON public.orders USING btree (client_id)` |
| idx_orders_credit_status | btree | credit_status | não | sim | `(credit_status = 'aguardando_credito'::text)` | `CREATE INDEX idx_orders_credit_status ON public.orders USING btree (credit_status) WHERE (credit_status = 'aguardando_credito'::text)` |
| idx_orders_data_evento | btree | data_evento | não | sim | `(data_evento IS NOT NULL)` | `CREATE INDEX idx_orders_data_evento ON public.orders USING btree (data_evento) WHERE (data_evento IS NOT NULL)` |
| idx_orders_eh_teste | btree | eh_teste | não | sim |  | `CREATE INDEX idx_orders_eh_teste ON public.orders USING btree (eh_teste)` |
| idx_orders_salesperson_id | btree | salesperson_id | não | sim |  | `CREATE INDEX idx_orders_salesperson_id ON public.orders USING btree (salesperson_id)` |
| idx_orders_singu_empresa_id | btree | singu_empresa_id | não | sim | `(singu_empresa_id IS NOT NULL)` | `CREATE INDEX idx_orders_singu_empresa_id ON public.orders USING btree (singu_empresa_id) WHERE (singu_empresa_id IS NOT NULL)` |
| idx_orders_status_created | btree | status, created_at | não | sim |  | `CREATE INDEX idx_orders_status_created ON public.orders USING btree (status, created_at DESC)` |
| idx_orders_user | btree | user_id | não | sim |  | `CREATE INDEX idx_orders_user ON public.orders USING btree (user_id)` |
| orders_order_number_key | btree | order_number | sim | sim |  | `CREATE UNIQUE INDEX orders_order_number_key ON public.orders USING btree (order_number)` |
| orders_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX orders_pkey ON public.orders USING btree (id)` |
| ux_orders_quote_id | btree | quote_id | sim | sim | `(quote_id IS NOT NULL)` | `CREATE UNIQUE INDEX ux_orders_quote_id ON public.orders USING btree (quote_id) WHERE (quote_id IS NOT NULL)` |


## Policies (RLS)

### `Admins and managers manage orders`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |

### `Salespeople view assigned orders`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((salesperson_id IS NOT NULL) AND (salesperson_id = get_current_salesperson_id()))` |
| WITH CHECK |  |

### `So dado real, salvo demonstracao ligada`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `((NOT eh_teste) OR ( SELECT ve_demonstracao() AS ve_demonstracao))` |
| WITH CHECK |  |

### `Users insert own orders`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | public |
| USING |  |
| WITH CHECK | `(auth.uid() = user_id)` |

### `Users view own orders`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| audit_business_changes | AFTER | DELETE OR UPDATE | ROW | enabled | public.audit_log_row_change |
| orders_campos_do_financeiro | BEFORE | INSERT OR UPDATE | ROW | enabled | private.tg_orders_so_o_financeiro_define |
| orders_exige_sinal_e_modo_fiscal | BEFORE | INSERT OR UPDATE | ROW | enabled | private.orders_exige_sinal_e_modo_fiscal |
| set_updated_at | BEFORE | UPDATE | ROW | enabled | public.handle_updated_at |
| trg_confere_minimo_na_confirmacao | BEFORE | INSERT OR UPDATE | ROW | enabled | private.tg_orders_pedido_minimo |
| trg_credit_enqueue_from_order | AFTER | INSERT | ROW | enabled | public.tg_credit_enqueue_from_order |
| trg_estorno_comissao_no_cancelamento | AFTER | UPDATE | ROW | enabled | public.tg_estorno_comissao_no_cancelamento |
| trg_log_order_creation | AFTER | INSERT | ROW | enabled | private.log_order_creation |
| trg_log_order_status_change | BEFORE | UPDATE | ROW | enabled | private.log_order_status_change |
| trg_order_marca_primeira_venda | BEFORE | INSERT | ROW | enabled | public.tg_order_marca_primeira_venda |
| trg_orders_copia_dados_setores | BEFORE | INSERT OR UPDATE | ROW | enabled | private.tg_orders_copia_dados_setores |
| trg_orders_copia_data_evento | BEFORE | INSERT OR UPDATE | ROW | enabled | public.tg_orders_copia_data_evento |
| trg_orders_copia_vinculo_singu | BEFORE | INSERT OR UPDATE | ROW | enabled | public.tg_orders_copia_vinculo_singu |
| trg_orders_guarda_formalizado | BEFORE | UPDATE | ROW | enabled | private.tg_orders_guarda_formalizado |
| trg_orders_herda_marca_de_teste | BEFORE | INSERT OR UPDATE | ROW | enabled | public.tg_orders_herda_marca_de_teste |
| trg_orders_so_o_financeiro_define | BEFORE | INSERT OR UPDATE | ROW | enabled | private.tg_orders_so_o_financeiro_define |
| trg_provisao_comissao_na_formalizacao | AFTER | INSERT OR UPDATE | ROW | enabled | public.tg_provisao_comissao_na_formalizacao |
| trg_publica_pedido_formalizado | AFTER | INSERT OR UPDATE | ROW | enabled | public.tg_publica_pedido_formalizado |
| trg_publica_status_do_pedido | AFTER | INSERT OR UPDATE | ROW | enabled | public.tg_publica_status_do_pedido |
| trg_sales_outbox_from_order | AFTER | INSERT OR UPDATE | ROW | enabled | public.tg_sales_outbox_from_order |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
