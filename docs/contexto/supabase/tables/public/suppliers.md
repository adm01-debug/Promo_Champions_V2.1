# public.suppliers

> Cadastro de fornecedores, informações de contato, condições comerciais e avaliação operacional.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.v_active_suppliers |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Identificador único do fornecedor. |
| 2 | `name` | `text` | não |  |  | Nome do fornecedor. |
| 3 | `contact_name` | `text` | sim |  |  | Nome da pessoa de contato do fornecedor, quando informado. |
| 4 | `email` | `text` | sim |  |  | E-mail de contato do fornecedor, quando informado. |
| 5 | `phone` | `text` | sim |  |  | Telefone de contato do fornecedor, quando informado. |
| 6 | `address` | `text` | sim |  |  | Endereço do fornecedor, quando informado. |
| 7 | `city` | `text` | sim |  |  | Cidade do fornecedor, quando informada. |
| 8 | `state` | `text` | sim |  |  | Estado ou região do fornecedor, quando informado. |
| 9 | `country` | `text` | sim | `'Brasil'::text` |  | País do fornecedor. |
| 10 | `cnpj` | `text` | sim |  |  | CNPJ do fornecedor, quando informado. |
| 11 | `category` | `text` | sim | `'geral'::text` |  | Categoria comercial do fornecedor, quando informada. |
| 12 | `payment_terms` | `text` | sim | `'30 dias'::text` |  | Condições ou prazo de pagamento acordado, quando informado. |
| 13 | `lead_time_days` | `integer` | sim | `7` |  | Prazo estimado de entrega em dias, quando informado. |
| 14 | `reliability_score` | `numeric(3,2)` | sim | `0.85` |  | Pontuação de confiabilidade do fornecedor; a escala é definida pela aplicação. |
| 15 | `is_active` | `boolean` | sim | `true` |  | Indica se o fornecedor está ativo. |
| 16 | `notes` | `text` | sim |  |  | Observações sobre o fornecedor. |
| 17 | `created_at` | `timestamp with time zone` | não | `now()` |  | Data e hora de criação do cadastro. |
| 18 | `updated_at` | `timestamp with time zone` | não | `now()` |  | Data e hora da última atualização do cadastro. |
| 19 | `deleted_at` | `timestamp with time zone` | sim |  |  | Soft delete: preenchido marca o registro como excluído sem remoção física. |
| 20 | `deleted_by` | `uuid` | sim |  |  | Usuário que marcou o fornecedor como excluído. |
| 21 | `delete_reason` | `text` | sim |  |  | Motivo informado para marcar o fornecedor como excluído. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| suppliers_deleted_by_fkey | FOREIGN KEY | `FOREIGN KEY (deleted_by) REFERENCES auth.users(id)` | NO ACTION | NO ACTION | sim |
| suppliers_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.price_alerts | price_alerts_supplier_id_fkey | supplier_id | CASCADE |
| public.price_history | price_history_supplier_id_fkey | supplier_id | CASCADE |
| public.supplier_orders | supplier_orders_supplier_id_fkey | supplier_id | CASCADE |
| public.supplier_products | supplier_products_supplier_id_fkey | supplier_id | CASCADE |
| public.supplier_risk_assessments | supplier_risk_assessments_supplier_id_fkey | supplier_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_suppliers_active | btree | id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_suppliers_active ON public.suppliers USING btree (id) WHERE (deleted_at IS NULL)` |
| idx_suppliers_category | btree | category | não | sim |  | `CREATE INDEX idx_suppliers_category ON public.suppliers USING btree (category)` |
| idx_suppliers_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_suppliers_deleted ON public.suppliers USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_suppliers_deleted_by_fk | btree | deleted_by | não | sim |  | `CREATE INDEX idx_suppliers_deleted_by_fk ON public.suppliers USING btree (deleted_by)` |
| idx_suppliers_is_active | btree | is_active | não | sim |  | `CREATE INDEX idx_suppliers_is_active ON public.suppliers USING btree (is_active)` |
| suppliers_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX suppliers_pkey ON public.suppliers USING btree (id)` |
| ux_suppliers_cnpj_ativo | btree | cnpj | sim | sim | `((cnpj IS NOT NULL) AND (cnpj <> ''::text) AND (deleted_at IS NULL))` | `CREATE UNIQUE INDEX ux_suppliers_cnpj_ativo ON public.suppliers USING btree (cnpj) WHERE ((cnpj IS NOT NULL) AND (cnpj <> ''::text) AND (deleted_at IS NULL))` |
| ux_suppliers_email_ativo | btree |  | sim | sim | `((email IS NOT NULL) AND (email <> ''::text) AND (deleted_at IS NULL))` | `CREATE UNIQUE INDEX ux_suppliers_email_ativo ON public.suppliers USING btree (lower(email)) WHERE ((email IS NOT NULL) AND (email <> ''::text) AND (deleted_at IS NULL))` |


## Policies (RLS)

### `Admin and managers can read suppliers`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |

### `Admins and managers can insert suppliers`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | public |
| USING |  |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |

### `Admins and managers can update suppliers`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | public |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |

### `admin_delete_suppliers`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| audit_business_changes | AFTER | DELETE OR UPDATE | ROW | enabled | public.audit_log_row_change |
| set_updated_at | BEFORE | UPDATE | ROW | enabled | public.handle_updated_at |
| update_suppliers_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
