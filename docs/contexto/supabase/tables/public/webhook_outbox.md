# public.webhook_outbox

> Fila dos nove eventos de negocio dos webhooks genericos de saida, a entregar por dispatch-webhook. Produtores: triggers trg_webhook_outbox_from_sale/_client/_task/_approval. Consumidor: edge function webhook-outbox-drain, agendada em webhook-outbox-drain-5min.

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
| 2 | `event` | `text` | não |  |  |  |
| 3 | `payload` | `jsonb` | não |  |  |  |
| 4 | `source_table` | `text` | não |  |  |  |
| 5 | `source_id` | `uuid` | não |  |  |  |
| 6 | `status` | `text` | não | `'pending'::text` |  |  |
| 7 | `attempts` | `integer` | não | `0` |  |  |
| 8 | `last_error` | `text` | sim |  |  |  |
| 9 | `next_attempt_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `delivered_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| webhook_outbox_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| webhook_outbox_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'delivered'::text, 'dead'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_webhook_outbox_due | btree | next_attempt_at | não | sim | `(status = 'pending'::text)` | `CREATE INDEX idx_webhook_outbox_due ON public.webhook_outbox USING btree (next_attempt_at) WHERE (status = 'pending'::text)` |
| idx_webhook_outbox_origem | btree | source_table, source_id | não | sim |  | `CREATE INDEX idx_webhook_outbox_origem ON public.webhook_outbox USING btree (source_table, source_id)` |
| uniq_webhook_outbox_evento_unico | btree | source_table, source_id, event | sim | sim | `((event <> 'deal.updated'::text) AND (event <> 'deal.stage_changed'::text))` | `CREATE UNIQUE INDEX uniq_webhook_outbox_evento_unico ON public.webhook_outbox USING btree (source_table, source_id, event) WHERE ((event <> 'deal.updated'::text) AND (event <> 'deal.stage_changed'::text))` |
| webhook_outbox_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX webhook_outbox_pkey ON public.webhook_outbox USING btree (id)` |


## Policies (RLS)

### `webhook_outbox_admin_read`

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
| trg_webhook_outbox_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_webhook_outbox_touch_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
