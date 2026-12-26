# public.alteracao_pedido_decisao

> Decisao de cada area sobre a alteracao do pedido. Uma por area e uma por pessoa; nao se edita.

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
| 1 | `alteracao_id` | `uuid` | não |  |  |  |
| 2 | `area` | `text` | não |  |  |  |
| 3 | `aprovador` | `uuid` | não |  |  |  |
| 4 | `aprovou` | `boolean` | não |  |  |  |
| 5 | `observacao` | `text` | sim |  |  |  |
| 6 | `decidido_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| alteracao_pedido_decisao_alteracao_id_fkey | FOREIGN KEY | `FOREIGN KEY (alteracao_id) REFERENCES alteracao_pedido(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| alteracao_pedido_decisao_aprovador_fkey | FOREIGN KEY | `FOREIGN KEY (aprovador) REFERENCES auth.users(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| alteracao_pedido_decisao_area_check | CHECK | `CHECK (area = ANY (ARRAY['comercial'::text, 'compras'::text, 'financeiro'::text, 'arte_final'::text]))` |  |  | sim |
| alteracao_pedido_decisao_pkey | PRIMARY KEY | `PRIMARY KEY (alteracao_id, area)` |  |  | sim |
| alteracao_pedido_decisao_uma_por_pessoa | UNIQUE | `UNIQUE (alteracao_id, aprovador)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| alteracao_pedido_decisao_pkey | btree | alteracao_id, area | sim | sim |  | `CREATE UNIQUE INDEX alteracao_pedido_decisao_pkey ON public.alteracao_pedido_decisao USING btree (alteracao_id, area)` |
| alteracao_pedido_decisao_uma_por_pessoa | btree | alteracao_id, aprovador | sim | sim |  | `CREATE UNIQUE INDEX alteracao_pedido_decisao_uma_por_pessoa ON public.alteracao_pedido_decisao USING btree (alteracao_id, aprovador)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
