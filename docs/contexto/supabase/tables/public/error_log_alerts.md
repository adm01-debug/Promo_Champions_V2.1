# public.error_log_alerts

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `error_log_id` | `uuid` | não |  |  |  |
| 3 | `severity` | `text` | sim |  |  |  |
| 4 | `category` | `text` | sim |  |  |  |
| 5 | `component` | `text` | sim |  |  |  |
| 6 | `notified_admin_count` | `integer` | não | `0` |  |  |
| 7 | `alerted_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| error_log_alerts_error_log_id_fkey | FOREIGN KEY | `FOREIGN KEY (error_log_id) REFERENCES error_logs(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| error_log_alerts_error_log_id_key | UNIQUE | `UNIQUE (error_log_id)` |  |  | sim |
| error_log_alerts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| error_log_alerts_error_log_id_key | btree | error_log_id | sim | sim |  | `CREATE UNIQUE INDEX error_log_alerts_error_log_id_key ON public.error_log_alerts USING btree (error_log_id)` |
| error_log_alerts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX error_log_alerts_pkey ON public.error_log_alerts USING btree (id)` |
| idx_error_log_alerts_alerted_at | btree | alerted_at | não | sim |  | `CREATE INDEX idx_error_log_alerts_alerted_at ON public.error_log_alerts USING btree (alerted_at DESC)` |


## Policies (RLS)

### `Admins can view error log alerts`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
