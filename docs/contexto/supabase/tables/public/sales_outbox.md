# public.sales_outbox

> Fila de entrega de vendas aprovadas do Promo Champions ao Promo Finance (edge sales-dispatch).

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
| 2 | `event` | `text` | não | `'venda.aprovada'::text` |  |  |
| 3 | `order_id` | `uuid` | não |  |  |  |
| 4 | `payload` | `jsonb` | não |  |  |  |
| 5 | `status` | `text` | não | `'pending'::text` |  | pending \| processing \| delivered \| dead \| quarentena (espera decisao) \| historico (venda antiga ou de teste, guardada sem enviar ao Financeiro). |
| 6 | `attempts` | `integer` | não | `0` |  |  |
| 7 | `last_error` | `text` | sim |  |  |  |
| 8 | `next_attempt_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `delivered_at` | `timestamp with time zone` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| sales_outbox_order_event_key | UNIQUE | `UNIQUE (order_id, event)` |  |  | sim |
| sales_outbox_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| sales_outbox_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| sales_outbox_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'delivered'::text, 'dead'::text, 'quarentena'::text, 'historico'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_sales_outbox_due | btree | next_attempt_at | não | sim | `(status = 'pending'::text)` | `CREATE INDEX idx_sales_outbox_due ON public.sales_outbox USING btree (next_attempt_at) WHERE (status = 'pending'::text)` |
| sales_outbox_order_event_key | btree | order_id, event | sim | sim |  | `CREATE UNIQUE INDEX sales_outbox_order_event_key ON public.sales_outbox USING btree (order_id, event)` |
| sales_outbox_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX sales_outbox_pkey ON public.sales_outbox USING btree (id)` |


## Policies (RLS)

### `sales_outbox_admin_read`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_sales_outbox_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_sales_outbox_touch_updated_at |
| trg_sales_outbox_vendedor | BEFORE | INSERT | ROW | enabled | private.tg_fila_vendedor_e_teste |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
