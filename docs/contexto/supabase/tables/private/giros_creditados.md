# private.giros_creditados

> Cada giro da roleta que o banco ja creditou, unico por venda, marco de sequencia ou batalha. E o que impede creditar de novo. Gravada so por private.creditar_giro.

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
| 2 | `salesperson_id` | `uuid` | não |  |  |  |
| 3 | `origem` | `text` | não |  |  |  |
| 4 | `referencia` | `text` | não |  |  |  |
| 5 | `giros` | `integer` | não |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| giros_creditados_giros_check | CHECK | `CHECK (giros > 0)` |  |  | sim |
| giros_creditados_origem_check | CHECK | `CHECK (origem = ANY (ARRAY['venda'::text, 'sequencia'::text, 'batalha'::text]))` |  |  | sim |
| giros_creditados_origem_referencia_key | UNIQUE | `UNIQUE (origem, referencia)` |  |  | sim |
| giros_creditados_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| giros_creditados_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| giros_creditados_origem_referencia_key | btree | origem, referencia | sim | sim |  | `CREATE UNIQUE INDEX giros_creditados_origem_referencia_key ON private.giros_creditados USING btree (origem, referencia)` |
| giros_creditados_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX giros_creditados_pkey ON private.giros_creditados USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| update_giros_creditados_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

_nenhum_
