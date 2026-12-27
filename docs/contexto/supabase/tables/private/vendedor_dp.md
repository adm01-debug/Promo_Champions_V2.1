# private.vendedor_dp

> Vendedor do Champions = colaborador do DP. So os eventos do DP gravam.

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
| 1 | `salesperson_id` | `uuid` | não |  |  |  |
| 2 | `dp_colaborador_id` | `text` | não |  |  |  |
| 3 | `evento_id` | `uuid` | não |  |  |  |
| 4 | `ocorrido_em` | `timestamp with time zone` | não |  |  |  |
| 5 | `vinculado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| vendedor_dp_pkey | PRIMARY KEY | `PRIMARY KEY (salesperson_id)` |  |  | sim |
| vendedor_dp_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| vendedor_dp_colaborador_idx | btree | dp_colaborador_id | não | sim |  | `CREATE INDEX vendedor_dp_colaborador_idx ON private.vendedor_dp USING btree (dp_colaborador_id)` |
| vendedor_dp_pkey | btree | salesperson_id | sim | sim |  | `CREATE UNIQUE INDEX vendedor_dp_pkey ON private.vendedor_dp USING btree (salesperson_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
