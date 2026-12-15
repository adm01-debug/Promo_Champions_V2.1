# public.cadence_versions

> Histórico de versões das cadências. Só recebe acréscimo: UPDATE e DELETE são bloqueados por gatilho.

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
| 2 | `cadence_id` | `uuid` | não |  |  |  |
| 3 | `version` | `integer` | não |  |  |  |
| 4 | `change_kind` | `text` | não |  |  |  |
| 5 | `snapshot` | `jsonb` | não |  |  |  |
| 6 | `changed_by` | `uuid` | sim |  |  |  |
| 7 | `changed_by_name` | `text` | sim |  |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cadence_versions_cadence_id_fkey | FOREIGN KEY | `FOREIGN KEY (cadence_id) REFERENCES cadences(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| cadence_versions_change_kind_check | CHECK | `CHECK (change_kind = ANY (ARRAY['criacao'::text, 'edicao'::text, 'duplicacao'::text, 'ativacao'::text, 'desativacao'::text]))` |  |  | sim |
| cadence_versions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cadence_versions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX cadence_versions_pkey ON public.cadence_versions USING btree (id)` |
| idx_cadence_versions_cadence | btree | cadence_id, created_at | não | sim |  | `CREATE INDEX idx_cadence_versions_cadence ON public.cadence_versions USING btree (cadence_id, created_at DESC)` |


## Policies (RLS)

### `Admins e gestores leem o historico de cadencias`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_cadencias(auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_cadence_versions_append_only | BEFORE | DELETE OR UPDATE | ROW | enabled | public.bloquear_mudanca_historico_cadencia |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
