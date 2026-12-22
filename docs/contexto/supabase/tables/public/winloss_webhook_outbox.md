# public.winloss_webhook_outbox

> Fila de eventos de fechamento de venda a entregar por winloss-webhook-dispatcher. Produtor: trigger trg_winloss_enqueue_from_sale. Consumidor: edge function winloss-webhook-drain, agendada em winloss-webhook-drain-1min.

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
| 2 | `sale_id` | `uuid` | não |  |  |  |
| 3 | `event` | `text` | não |  |  |  |
| 4 | `payload` | `jsonb` | não |  |  |  |
| 5 | `status` | `text` | não | `'pending'::text` |  |  |
| 6 | `attempts` | `integer` | não | `0` |  |  |
| 7 | `last_error` | `text` | sim |  |  |  |
| 8 | `next_attempt_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `delivered_at` | `timestamp with time zone` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| winloss_webhook_outbox_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| winloss_webhook_outbox_sale_event_key | UNIQUE | `UNIQUE (sale_id, event)` |  |  | sim |
| winloss_webhook_outbox_sale_id_fkey | FOREIGN KEY | `FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| winloss_webhook_outbox_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'delivered'::text, 'dead'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_winloss_outbox_due | btree | next_attempt_at | não | sim | `(status = 'pending'::text)` | `CREATE INDEX idx_winloss_outbox_due ON public.winloss_webhook_outbox USING btree (next_attempt_at) WHERE (status = 'pending'::text)` |
| idx_winloss_outbox_sale | btree | sale_id | não | sim |  | `CREATE INDEX idx_winloss_outbox_sale ON public.winloss_webhook_outbox USING btree (sale_id)` |
| winloss_webhook_outbox_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX winloss_webhook_outbox_pkey ON public.winloss_webhook_outbox USING btree (id)` |
| winloss_webhook_outbox_sale_event_key | btree | sale_id, event | sim | sim |  | `CREATE UNIQUE INDEX winloss_webhook_outbox_sale_event_key ON public.winloss_webhook_outbox USING btree (sale_id, event)` |


## Policies (RLS)

### `winloss_webhook_outbox_admin_read`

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
| trg_winloss_outbox_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_winloss_outbox_touch_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
