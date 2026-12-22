# public.lead_source_configs

> Configuração de orçamento e custo-alvo por origem de lead.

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


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Identificador único da configuração de origem. |
| 2 | `source_name` | `text` | não |  |  | Nome único da origem de lead. |
| 3 | `monthly_budget` | `numeric(12,2)` | sim | `0` |  | Orçamento mensal atribuído à origem, em BRL. |
| 4 | `target_cpl` | `numeric(12,2)` | sim | `0` |  | Custo-alvo por lead para a origem, em BRL. |
| 5 | `is_active` | `boolean` | sim | `true` |  | Indica se a configuração da origem está ativa. |
| 6 | `created_at` | `timestamp with time zone` | sim | `now()` |  | Data e hora de criação da configuração. |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  | Data e hora da última alteração do orçamento da origem (trigger). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| lead_source_configs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| lead_source_configs_source_name_key | UNIQUE | `UNIQUE (source_name)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| lead_source_configs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX lead_source_configs_pkey ON public.lead_source_configs USING btree (id)` |
| lead_source_configs_source_name_key | btree | source_name | sim | sim |  | `CREATE UNIQUE INDEX lead_source_configs_source_name_key ON public.lead_source_configs USING btree (source_name)` |


## Policies (RLS)

### `Allow read for all authenticated users`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.role() = 'authenticated'::text)` |
| WITH CHECK |  |

### `lead_source_configs_delete_admin_gestor`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |

### `lead_source_configs_insert_admin_gestor`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |

### `lead_source_configs_update_admin_gestor`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| set_updated_at_lead_source_configs | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
