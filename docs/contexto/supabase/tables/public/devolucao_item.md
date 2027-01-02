# public.devolucao_item

> E491: itens e quantidades da devolucao ou troca (nunca maior que a quantidade do pedido).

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
| 2 | `caso_id` | `uuid` | não |  |  |  |
| 3 | `order_item_id` | `uuid` | não |  |  |  |
| 4 | `quantidade` | `integer` | não |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| devolucao_item_caso_id_fkey | FOREIGN KEY | `FOREIGN KEY (caso_id) REFERENCES devolucao_caso(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| devolucao_item_caso_id_order_item_id_key | UNIQUE | `UNIQUE (caso_id, order_item_id)` |  |  | sim |
| devolucao_item_order_item_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| devolucao_item_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| devolucao_item_quantidade_check | CHECK | `CHECK (quantidade >= 1)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| devolucao_item_caso_id_order_item_id_key | btree | caso_id, order_item_id | sim | sim |  | `CREATE UNIQUE INDEX devolucao_item_caso_id_order_item_id_key ON public.devolucao_item USING btree (caso_id, order_item_id)` |
| devolucao_item_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX devolucao_item_pkey ON public.devolucao_item USING btree (id)` |


## Policies (RLS)

### `Vendedor dono ou gestao le os itens do caso`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM devolucao_caso c   WHERE ((c.id = devolucao_item.caso_id) AND ((c.salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())))))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
