# private.progressive_goal_sales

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
| 1 | `sale_id` | `uuid` | não |  |  |  |
| 2 | `salesperson_id` | `uuid` | não |  |  |  |
| 3 | `amount` | `numeric` | não |  |  |  |
| 4 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 5 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| progressive_goal_sales_pkey | PRIMARY KEY | `PRIMARY KEY (sale_id)` |  |  | sim |
| progressive_goal_sales_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_progressive_goal_sales_salesperson_id | btree | salesperson_id | não | sim |  | `CREATE INDEX idx_progressive_goal_sales_salesperson_id ON private.progressive_goal_sales USING btree (salesperson_id)` |
| progressive_goal_sales_pkey | btree | sale_id | sim | sim |  | `CREATE UNIQUE INDEX progressive_goal_sales_pkey ON private.progressive_goal_sales USING btree (sale_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| set_updated_at | BEFORE | UPDATE | ROW | enabled | public.handle_updated_at |


## Grants

_nenhum_
