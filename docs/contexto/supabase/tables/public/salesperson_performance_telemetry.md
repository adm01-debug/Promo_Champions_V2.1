# public.salesperson_performance_telemetry

> Tabela public.salesperson_performance_telemetry. Estrutura registrada no catálogo do PostgreSQL: id uuid NOT NULL DEFAULT gen_random_uuid(), salesperson_id uuid NOT NULL, metric_type text NULLABLE, metric_value integer NULLABLE, captured_at timestamp with time zone NULLABLE DEFAULT now().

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.salesperson_performance_telemetry. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `salesperson_id` | `uuid` | não |  |  | Coluna salesperson_id da tabela public.salesperson_performance_telemetry. Tipo PostgreSQL: uuid. Não aceita NULL. |
| 3 | `metric_type` | `text` | sim |  |  | Coluna metric_type da tabela public.salesperson_performance_telemetry. Tipo PostgreSQL: text. Aceita NULL. |
| 4 | `metric_value` | `integer` | sim |  |  | Coluna metric_value da tabela public.salesperson_performance_telemetry. Tipo PostgreSQL: integer. Aceita NULL. |
| 5 | `captured_at` | `timestamp with time zone` | sim | `now()` |  | Coluna captured_at da tabela public.salesperson_performance_telemetry. Tipo PostgreSQL: timestamp with time zone. Aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| salesperson_performance_telemetry_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_sp_perf_telemetry_captured_at | btree | captured_at | não | sim |  | `CREATE INDEX idx_sp_perf_telemetry_captured_at ON public.salesperson_performance_telemetry USING btree (captured_at)` |
| idx_sp_perf_telemetry_salesperson_captured | btree | salesperson_id, captured_at | não | sim |  | `CREATE INDEX idx_sp_perf_telemetry_salesperson_captured ON public.salesperson_performance_telemetry USING btree (salesperson_id, captured_at DESC)` |
| salesperson_performance_telemetry_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX salesperson_performance_telemetry_pkey ON public.salesperson_performance_telemetry USING btree (id)` |


## Policies (RLS)

### `Own telemetry or admin can read`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(is_admin_or_manager(auth.uid()) OR (salesperson_id = get_current_salesperson_id()))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
