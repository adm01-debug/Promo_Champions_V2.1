# public.pedido_fato

> O que os outros setores avisaram sobre o pedido, um registro por aviso e item. So cresce: nao tem updated_at.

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
| 1 | `id` | `bigint` | não |  | a |  |
| 2 | `evento_id` | `uuid` | não |  |  |  |
| 3 | `order_id` | `uuid` | não |  |  |  |
| 4 | `order_item_id` | `uuid` | sim |  |  |  |
| 5 | `tipo` | `text` | não |  |  |  |
| 6 | `etapa` | `text` | sim |  |  |  |
| 7 | `titulo` | `text` | não |  |  |  |
| 8 | `detalhe` | `text` | sim |  |  |  |
| 9 | `quantidade` | `numeric` | sim |  |  |  |
| 10 | `referencia` | `text` | sim |  |  | De que o aviso fala (remessa, ordem, documento). Dois avisos com a mesma referencia sao o mesmo fato: conta o ultimo. |
| 11 | `ocorrido_em` | `timestamp with time zone` | não |  |  |  |
| 12 | `criado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| pedido_fato_etapa_check | CHECK | `CHECK (etapa = ANY (ARRAY['arte_fechada'::text, 'compra_emitida'::text, 'material_aprovado'::text, 'gravado'::text, 'manuseado'::text, 'pronto_para_faturar'::text, 'faturado'::text, 'despachado'::text, 'entregue'::text]))` |  |  | sim |
| pedido_fato_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| pedido_fato_order_item_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| pedido_fato_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| pedido_fato_quantidade_check | CHECK | `CHECK (quantidade >= 0::numeric)` |  |  | sim |
| pedido_fato_uma_vez | UNIQUE | `UNIQUE NULLS NOT DISTINCT (evento_id, order_id, order_item_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| pedido_fato_item_idx | btree | order_item_id | não | sim | `(order_item_id IS NOT NULL)` | `CREATE INDEX pedido_fato_item_idx ON public.pedido_fato USING btree (order_item_id) WHERE (order_item_id IS NOT NULL)` |
| pedido_fato_order_idx | btree | order_id, ocorrido_em | não | sim |  | `CREATE INDEX pedido_fato_order_idx ON public.pedido_fato USING btree (order_id, ocorrido_em)` |
| pedido_fato_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX pedido_fato_pkey ON public.pedido_fato USING btree (id)` |
| pedido_fato_referencia_idx | btree | order_id, tipo, referencia | não | sim | `(referencia IS NOT NULL)` | `CREATE INDEX pedido_fato_referencia_idx ON public.pedido_fato USING btree (order_id, tipo, referencia) WHERE (referencia IS NOT NULL)` |
| pedido_fato_uma_vez | btree | evento_id, order_id, order_item_id | sim | sim |  | `CREATE UNIQUE INDEX pedido_fato_uma_vez ON public.pedido_fato USING btree (evento_id, order_id, order_item_id) NULLS NOT DISTINCT` |


## Policies (RLS)

### `pedido_fato_le_quem_le_o_pedido`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(pode_aprovar_comercial() OR (EXISTS ( SELECT 1    FROM orders o   WHERE (o.id = pedido_fato.order_id))))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| pedido_fato_sinal_pago | AFTER | INSERT | ROW | enabled | private.tg_pedido_fato_sinal_pago |
| trg_devolucao_recebida_do_estoque | AFTER | INSERT | ROW | enabled | private.tg_devolucao_recebida_do_estoque |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
