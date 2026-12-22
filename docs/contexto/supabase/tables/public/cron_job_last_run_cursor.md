# public.cron_job_last_run_cursor

> Ultimo runid de cron.job_run_details incorporado a public.cron_job_last_run. Permite leitura incremental via pkey em vez de seq scan.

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
| 1 | `id` | `boolean` | não | `true` |  | Coluna id da tabela public.cron_job_last_run_cursor. Tipo PostgreSQL: boolean. Participa da chave primária. Não aceita NULL. Valor padrão: true. Validação CHECK: CHECK (id). |
| 2 | `last_runid` | `bigint` | não | `0` |  | Coluna last_runid da tabela public.cron_job_last_run_cursor. Tipo PostgreSQL: bigint. Não aceita NULL. Valor padrão: 0. |
| 3 | `updated_at` | `timestamp with time zone` | não | `now()` |  | Coluna updated_at da tabela public.cron_job_last_run_cursor. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cron_job_last_run_cursor_id_check | CHECK | `CHECK (id)` |  |  | sim |
| cron_job_last_run_cursor_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cron_job_last_run_cursor_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX cron_job_last_run_cursor_pkey ON public.cron_job_last_run_cursor USING btree (id)` |


## Policies (RLS)

### `cron_job_last_run_cursor_admin_select`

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
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
