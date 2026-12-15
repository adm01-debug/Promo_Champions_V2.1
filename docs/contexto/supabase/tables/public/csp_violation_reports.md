# public.csp_violation_reports

> Relatorios de violacao da CSP em modo Report-Only (etapa 35). Uma linha por fingerprint; occurrences conta repeticoes.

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
| 2 | `fingerprint` | `text` | não |  |  | page_url\|directive\|blocked_uri\|source_file — chave de agrupamento calculada na edge function csp-report. |
| 3 | `page_url` | `text` | não |  |  |  |
| 4 | `document_uri` | `text` | sim |  |  |  |
| 5 | `blocked_uri` | `text` | sim |  |  |  |
| 6 | `violated_directive` | `text` | sim |  |  |  |
| 7 | `effective_directive` | `text` | sim |  |  |  |
| 8 | `disposition` | `text` | sim |  |  |  |
| 9 | `source_file` | `text` | sim |  |  |  |
| 10 | `line_number` | `integer` | sim |  |  |  |
| 11 | `sample` | `text` | sim |  |  |  |
| 12 | `user_agent` | `text` | sim |  |  |  |
| 13 | `occurrences` | `integer` | não | `1` |  |  |
| 14 | `first_seen_at` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `last_seen_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| csp_violation_reports_fingerprint_key | UNIQUE | `UNIQUE (fingerprint)` |  |  | sim |
| csp_violation_reports_occurrences_positivas | CHECK | `CHECK (occurrences > 0)` |  |  | sim |
| csp_violation_reports_page_url_preenchida | CHECK | `CHECK (length(btrim(page_url)) > 0)` |  |  | sim |
| csp_violation_reports_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| csp_violation_reports_fingerprint_key | btree | fingerprint | sim | sim |  | `CREATE UNIQUE INDEX csp_violation_reports_fingerprint_key ON public.csp_violation_reports USING btree (fingerprint)` |
| csp_violation_reports_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX csp_violation_reports_pkey ON public.csp_violation_reports USING btree (id)` |
| idx_csp_violation_reports_directive | btree | effective_directive | não | sim |  | `CREATE INDEX idx_csp_violation_reports_directive ON public.csp_violation_reports USING btree (effective_directive)` |
| idx_csp_violation_reports_last_seen | btree | last_seen_at | não | sim |  | `CREATE INDEX idx_csp_violation_reports_last_seen ON public.csp_violation_reports USING btree (last_seen_at DESC)` |


## Policies (RLS)

### `Admins leem relatorios de csp`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
