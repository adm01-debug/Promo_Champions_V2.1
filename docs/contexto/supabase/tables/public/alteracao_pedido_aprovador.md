# public.alteracao_pedido_aprovador

> Quem decide por area a alteracao de pedido formalizado. Sair da lista = ativo false.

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
| 1 | `area` | `text` | não |  |  |  |
| 2 | `user_id` | `uuid` | não |  |  |  |
| 3 | `ativo` | `boolean` | não | `true` |  |  |
| 4 | `alterado_por` | `uuid` | sim |  |  |  |
| 5 | `alterado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| alteracao_pedido_aprovador_alterado_por_fkey | FOREIGN KEY | `FOREIGN KEY (alterado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| alteracao_pedido_aprovador_area_check | CHECK | `CHECK (area = ANY (ARRAY['comercial'::text, 'compras'::text, 'financeiro'::text, 'arte_final'::text]))` |  |  | sim |
| alteracao_pedido_aprovador_pkey | PRIMARY KEY | `PRIMARY KEY (area, user_id)` |  |  | sim |
| alteracao_pedido_aprovador_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| alteracao_pedido_aprovador_pkey | btree | area, user_id | sim | sim |  | `CREATE UNIQUE INDEX alteracao_pedido_aprovador_pkey ON public.alteracao_pedido_aprovador USING btree (area, user_id)` |
| alteracao_pedido_aprovador_user_idx | btree | user_id | não | sim | `ativo` | `CREATE INDEX alteracao_pedido_aprovador_user_idx ON public.alteracao_pedido_aprovador USING btree (user_id) WHERE ativo` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
