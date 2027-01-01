# public.rate_limit_logs

> Eventos de contagem e bloqueio gerados pelo controle de taxa de requisições.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.v_rate_limit_blocked_sellers |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Identificador único do evento de limite. |
| 2 | `identifier` | `text` | não |  |  | Identificador avaliado pelo limite, como endereço IP ou usuário. |
| 3 | `identifier_type` | `text` | não | `'ip'::text` |  | Tipo do identificador avaliado. |
| 4 | `action` | `text` | não |  |  | Ação ou endpoint submetido ao limite. |
| 5 | `request_count` | `integer` | sim | `1` |  | Quantidade de requisições contabilizada na janela. |
| 6 | `window_start` | `timestamp with time zone` | sim | `now()` |  | Início da janela de contagem. |
| 7 | `window_end` | `timestamp with time zone` | sim |  |  | Término da janela de contagem. |
| 8 | `blocked` | `boolean` | sim | `false` |  | Indica se a requisição ou identificador foi bloqueado. |
| 9 | `created_at` | `timestamp with time zone` | sim | `now()` |  | Data e hora de registro do evento. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| rate_limit_logs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_rate_limit_identifier | btree | identifier, action | não | sim |  | `CREATE INDEX idx_rate_limit_identifier ON public.rate_limit_logs USING btree (identifier, action)` |
| idx_rate_limit_logs_identifier_action_created | btree | identifier, action, created_at | não | sim |  | `CREATE INDEX idx_rate_limit_logs_identifier_action_created ON public.rate_limit_logs USING btree (identifier, action, created_at)` |
| idx_rate_limit_window | btree | window_start, window_end | não | sim |  | `CREATE INDEX idx_rate_limit_window ON public.rate_limit_logs USING btree (window_start, window_end)` |
| rate_limit_logs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX rate_limit_logs_pkey ON public.rate_limit_logs USING btree (id)` |


## Policies (RLS)

### `Admins can read rate_limit_logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |

### `Admins can view rate_limit_logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_rate_limit_logs_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
