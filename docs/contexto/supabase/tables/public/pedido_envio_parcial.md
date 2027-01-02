# public.pedido_envio_parcial

> Pedido de envio parcial: vendedor solicita, Coordenador Comercial autoriza (decisao do dono, 15/12/2026).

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
| 2 | `order_id` | `uuid` | não |  |  |  |
| 3 | `itens` | `jsonb` | não |  |  |  |
| 4 | `motivo` | `text` | não |  |  |  |
| 5 | `status` | `text` | não | `'pendente'::text` |  |  |
| 6 | `solicitado_por` | `uuid` | sim |  |  |  |
| 7 | `solicitado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `decidido_por` | `uuid` | sim |  |  |  |
| 9 | `decidido_em` | `timestamp with time zone` | sim |  |  |  |
| 10 | `observacao` | `text` | sim |  |  |  |
| 11 | `faturar_parcial` | `boolean` | não | `false` |  | Marca "faturar parcial" declarada por quem pediu. Sem ela a parcial nao e pedida nem autorizada. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| pedido_envio_parcial_autorizado_com_marca | CHECK | `CHECK (status <> 'autorizado'::text OR faturar_parcial) NOT VALID` |  |  | não |
| pedido_envio_parcial_decidido_por_fkey | FOREIGN KEY | `FOREIGN KEY (decidido_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| pedido_envio_parcial_itens_check | CHECK | `CHECK (jsonb_typeof(itens) = 'array'::text AND jsonb_array_length(itens) > 0)` |  |  | sim |
| pedido_envio_parcial_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| pedido_envio_parcial_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| pedido_envio_parcial_solicitado_por_fkey | FOREIGN KEY | `FOREIGN KEY (solicitado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| pedido_envio_parcial_status_check | CHECK | `CHECK (status = ANY (ARRAY['pendente'::text, 'autorizado'::text, 'recusado'::text, 'cancelado'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| pedido_envio_parcial_order_idx | btree | order_id, solicitado_em | não | sim |  | `CREATE INDEX pedido_envio_parcial_order_idx ON public.pedido_envio_parcial USING btree (order_id, solicitado_em DESC)` |
| pedido_envio_parcial_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX pedido_envio_parcial_pkey ON public.pedido_envio_parcial USING btree (id)` |
| pedido_envio_parcial_um_pendente | btree | order_id | sim | sim | `(status = 'pendente'::text)` | `CREATE UNIQUE INDEX pedido_envio_parcial_um_pendente ON public.pedido_envio_parcial USING btree (order_id) WHERE (status = 'pendente'::text)` |


## Policies (RLS)

### `pedido_envio_parcial_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((solicitado_por = ( SELECT auth.uid() AS uid)) OR pode_aprovar_comercial() OR (EXISTS ( SELECT 1    FROM orders o   WHERE ((o.id = pedido_envio_parcial.order_id) AND (o.salesperson_id = get_current_salesperson_id())))))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
