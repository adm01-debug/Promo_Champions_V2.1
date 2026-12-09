# public.internal_edge_job_allowlist

> SSOT dos nomes aceitos por public.trigger_internal_edge_job(text). Incluir um job novo aqui, nao na definicao da funcao: a funcao le esta tabela.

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


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `function_name` | `text` | não |  |  |  |
| 2 | `note` | `text` | sim |  |  |  |
| 3 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| internal_edge_job_allowlist_pkey | PRIMARY KEY | `PRIMARY KEY (function_name)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| internal_edge_job_allowlist_pkey | btree | function_name | sim | sim |  | `CREATE UNIQUE INDEX internal_edge_job_allowlist_pkey ON public.internal_edge_job_allowlist USING btree (function_name)` |


## Policies (RLS)

### `internal_edge_job_allowlist_admin_all`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |

### `internal_edge_job_allowlist_read`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
