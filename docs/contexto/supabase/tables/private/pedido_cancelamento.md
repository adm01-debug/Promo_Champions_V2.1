# private.pedido_cancelamento

> Pedidos de cancelamento e a decisao de cada um. O id e o champions_cancelamento_id que vai para os setores.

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
| 2 | `order_id` | `uuid` | não |  |  |  |
| 3 | `motivo` | `text` | não |  |  |  |
| 4 | `mensagem_cliente` | `text` | não |  |  |  |
| 5 | `solicitado_por` | `uuid` | sim |  |  |  |
| 6 | `solicitado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `material_comprado` | `text` | não |  |  |  |
| 8 | `direto` | `boolean` | não | `false` |  | Cancelado na hora por quem pediu: pedido ainda nao confirmado e sem pagamento. |
| 9 | `status` | `text` | não |  |  |  |
| 10 | `decidido_por` | `uuid` | sim |  |  |  |
| 11 | `decidido_em` | `timestamp with time zone` | sim |  |  |  |
| 12 | `observacao` | `text` | sim |  |  |  |
| 13 | `fase` | `text` | sim |  |  |  |
| 14 | `destino_do_sinal` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| pedido_cancelamento_decidido_por_fkey | FOREIGN KEY | `FOREIGN KEY (decidido_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| pedido_cancelamento_destino_do_sinal_check | CHECK | `CHECK (destino_do_sinal = ANY (ARRAY['devolver'::text, 'credito_cliente'::text]))` |  |  | sim |
| pedido_cancelamento_destino_segue_a_compra | CHECK | `CHECK (status <> 'aprovado'::text OR COALESCE(destino_do_sinal = CASE     WHEN material_comprado = 'nao'::text OR direto AND material_comprado <> 'sim'::text THEN 'devolver'::text     ELSE 'credito_cliente'::text END, false))` |  |  | sim |
| pedido_cancelamento_material_comprado_check | CHECK | `CHECK (material_comprado = ANY (ARRAY['sim'::text, 'nao'::text, 'nao_confirmado'::text]))` |  |  | sim |
| pedido_cancelamento_mensagem_cliente_check | CHECK | `CHECK (length(mensagem_cliente) >= 3 AND length(mensagem_cliente) <= 2000)` |  |  | sim |
| pedido_cancelamento_motivo_check | CHECK | `CHECK (length(motivo) >= 5 AND length(motivo) <= 1000)` |  |  | sim |
| pedido_cancelamento_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| pedido_cancelamento_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| pedido_cancelamento_solicitado_por_fkey | FOREIGN KEY | `FOREIGN KEY (solicitado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| pedido_cancelamento_status_check | CHECK | `CHECK (status = ANY (ARRAY['aguardando_decisao'::text, 'aprovado'::text, 'recusado'::text, 'desistido'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| pedido_cancelamento_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX pedido_cancelamento_pkey ON private.pedido_cancelamento USING btree (id)` |
| pedido_cancelamento_por_pedido | btree | order_id, solicitado_em | não | sim |  | `CREATE INDEX pedido_cancelamento_por_pedido ON private.pedido_cancelamento USING btree (order_id, solicitado_em DESC)` |
| pedido_cancelamento_um_por_vez | btree | order_id | sim | sim | `(status = ANY (ARRAY['aguardando_decisao'::text, 'aprovado'::text]))` | `CREATE UNIQUE INDEX pedido_cancelamento_um_por_vez ON private.pedido_cancelamento USING btree (order_id) WHERE (status = ANY (ARRAY['aguardando_decisao'::text, 'aprovado'::text]))` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
