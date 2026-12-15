# public.comercial_politica_avaliacao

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
| 2 | `tipo` | `text` | não |  |  |  |
| 3 | `versao_id` | `uuid` | sim |  |  |  |
| 4 | `referencia_id` | `uuid` | sim |  |  |  |
| 5 | `regra_indice` | `integer` | sim |  |  |  |
| 6 | `fatos` | `jsonb` | não |  |  |  |
| 7 | `resultado` | `jsonb` | não |  |  |  |
| 8 | `solicitado_por` | `uuid` | sim |  |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_politica_avaliacao_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| comercial_politica_avaliacao_solicitado_por_fkey | FOREIGN KEY | `FOREIGN KEY (solicitado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| comercial_politica_avaliacao_tipo_check | CHECK | `CHECK (tipo = ANY (ARRAY['frete'::text, 'prazo'::text]))` |  |  | sim |
| comercial_politica_avaliacao_versao_id_fkey | FOREIGN KEY | `FOREIGN KEY (versao_id) REFERENCES comercial_politica_versao(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.orders | orders_prazo_avaliacao_id_fkey | prazo_avaliacao_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_politica_avaliacao_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_politica_avaliacao_pkey ON public.comercial_politica_avaliacao USING btree (id)` |
| idx_comercial_avaliacao_ref | btree | tipo, referencia_id, created_at | não | sim |  | `CREATE INDEX idx_comercial_avaliacao_ref ON public.comercial_politica_avaliacao USING btree (tipo, referencia_id, created_at DESC)` |


## Policies (RLS)

### `comercial_avaliacao_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((solicitado_por = auth.uid()) OR pode_gerir_politica_comercial(auth.uid()))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_comercial_avaliacao_append_only | BEFORE | DELETE OR UPDATE | ROW | enabled | public.bloquear_mudanca_avaliacao_comercial |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
