# public.report_embed_rate

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `token_id` | `uuid` | não |  |  |  |
| 3 | `hit_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| report_embed_rate_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| report_embed_rate_token_id_fkey | FOREIGN KEY | `FOREIGN KEY (token_id) REFERENCES report_embed_tokens(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_report_embed_rate_token_ts | btree | token_id, hit_at | não | sim |  | `CREATE INDEX idx_report_embed_rate_token_ts ON public.report_embed_rate USING btree (token_id, hit_at DESC)` |
| report_embed_rate_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX report_embed_rate_pkey ON public.report_embed_rate USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
