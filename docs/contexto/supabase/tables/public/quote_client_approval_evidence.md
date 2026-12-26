# public.quote_client_approval_evidence

> RN-24: prova (e-mail do cliente) que sustenta a aprovação de um orçamento. Imutável para usuário; override de e-mail gratuito só pela RPC override_quote_approval_free_email.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `quote_id` | `uuid` | não |  |  |  |
| 3 | `source` | `text` | não |  |  |  |
| 4 | `sender_email` | `text` | não |  |  |  |
| 5 | `sender_domain` | `text` | sim | `lower(split_part(btrim(sender_email), '@'::text, 2))` | s |  |
| 6 | `is_free_email` | `boolean` | sim | `is_free_email_domain(lower(split_part(btrim(sender_email), '@'::text, 2)))` | s |  |
| 7 | `sender_name` | `text` | sim |  |  |  |
| 8 | `crm_contact_id` | `uuid` | sim |  |  |  |
| 9 | `singu_contact_id` | `text` | sim |  |  |  |
| 10 | `message_id` | `text` | sim |  |  |  |
| 11 | `in_reply_to` | `text` | sim |  |  |  |
| 12 | `subject` | `text` | sim |  |  |  |
| 13 | `received_at` | `timestamp with time zone` | sim |  |  |  |
| 14 | `auth_dkim` | `text` | sim |  |  |  |
| 15 | `auth_spf` | `text` | sim |  |  |  |
| 16 | `auth_dmarc` | `text` | sim |  |  |  |
| 17 | `storage_path` | `text` | sim |  |  |  |
| 18 | `file_name` | `text` | sim |  |  |  |
| 19 | `mime_type` | `text` | sim |  |  |  |
| 20 | `file_size` | `bigint` | sim |  |  |  |
| 21 | `file_sha256` | `text` | sim |  |  |  |
| 22 | `suggested_classification` | `text` | não | `'indefinida'::text` |  |  |
| 23 | `uploaded_by` | `uuid` | sim | `auth.uid()` |  |  |
| 24 | `override_by` | `uuid` | sim |  |  |  |
| 25 | `override_reason` | `text` | sim |  |  |  |
| 26 | `override_at` | `timestamp with time zone` | sim |  |  |  |
| 27 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 28 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| quote_approval_evidence_arquivo_check | CHECK | `CHECK (source <> 'manual_upload'::text OR storage_path IS NOT NULL AND file_sha256 IS NOT NULL)` |  |  | sim |
| quote_approval_evidence_classificacao_check | CHECK | `CHECK (suggested_classification = ANY (ARRAY['aprovacao'::text, 'recusa'::text, 'duvida'::text, 'indefinida'::text]))` |  |  | sim |
| quote_approval_evidence_email_check | CHECK | `CHECK (btrim(sender_email) ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text)` |  |  | sim |
| quote_approval_evidence_override_check | CHECK | `CHECK (override_by IS NULL AND override_reason IS NULL AND override_at IS NULL OR override_by IS NOT NULL AND override_at IS NOT NULL AND char_length(btrim(override_reason)) >= 10)` |  |  | sim |
| quote_approval_evidence_path_check | CHECK | `CHECK (storage_path IS NULL OR storage_path ~~ (quote_id::text \|\| '/%'::text))` |  |  | sim |
| quote_approval_evidence_sha256_check | CHECK | `CHECK (file_sha256 IS NULL OR file_sha256 ~ '^[0-9a-f]{64}$'::text)` |  |  | sim |
| quote_approval_evidence_source_check | CHECK | `CHECK (source = ANY (ARRAY['fuxico'::text, 'manual_upload'::text]))` |  |  | sim |
| quote_client_approval_evidence_crm_contact_id_fkey | FOREIGN KEY | `FOREIGN KEY (crm_contact_id) REFERENCES account_contacts(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| quote_client_approval_evidence_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| quote_client_approval_evidence_quote_id_fkey | FOREIGN KEY | `FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.alteracao_pedido | alteracao_pedido_prova_cliente_id_fkey | prova_cliente_id | RESTRICT |
| public.quotes | quotes_approval_evidence_id_fkey | approval_evidence_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_quote_approval_evidence_quote | btree | quote_id, created_at | não | sim |  | `CREATE INDEX idx_quote_approval_evidence_quote ON public.quote_client_approval_evidence USING btree (quote_id, created_at DESC)` |
| quote_client_approval_evidence_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX quote_client_approval_evidence_pkey ON public.quote_client_approval_evidence USING btree (id)` |
| uniq_quote_approval_evidence_message | btree | quote_id, message_id | sim | sim | `(message_id IS NOT NULL)` | `CREATE UNIQUE INDEX uniq_quote_approval_evidence_message ON public.quote_client_approval_evidence USING btree (quote_id, message_id) WHERE (message_id IS NOT NULL)` |
| uniq_quote_approval_evidence_sha | btree | quote_id, file_sha256 | sim | sim | `(file_sha256 IS NOT NULL)` | `CREATE UNIQUE INDEX uniq_quote_approval_evidence_sha ON public.quote_client_approval_evidence USING btree (quote_id, file_sha256) WHERE (file_sha256 IS NOT NULL)` |


## Policies (RLS)

### `quote_approval_evidence_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((source = 'manual_upload'::text) AND (is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1    FROM quotes q   WHERE ((q.id = quote_client_approval_evidence.quote_id) AND (q.created_by IS NOT NULL) AND (q.created_by = get_current_salesperson_id()))))))` |

### `quote_approval_evidence_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1    FROM quotes q   WHERE ((q.id = quote_client_approval_evidence.quote_id) AND (q.created_by IS NOT NULL) AND (q.created_by = get_current_salesperson_id())))))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| audit_business_changes | AFTER | DELETE OR UPDATE | ROW | enabled | public.audit_log_row_change |
| trg_quote_approval_evidence_before_insert | BEFORE | INSERT | ROW | enabled | public.tg_quote_approval_evidence_before_insert |
| update_quote_client_approval_evidence_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | INSERT, SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
