# public.comercial_politica_versao

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `politica_id` | `uuid` | não |  |  |  |
| 3 | `tipo` | `text` | não |  |  |  |
| 4 | `numero` | `integer` | não |  |  |  |
| 5 | `situacao` | `text` | não | `'rascunho'::text` |  |  |
| 6 | `vigencia_inicio` | `date` | sim |  |  |  |
| 7 | `vigencia_fim` | `date` | sim |  |  |  |
| 8 | `regras` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 9 | `publicada_por` | `uuid` | sim |  |  |  |
| 10 | `publicada_em` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_by` | `uuid` | sim |  |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_politica_versao_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| comercial_politica_versao_numero_check | CHECK | `CHECK (numero > 0)` |  |  | sim |
| comercial_politica_versao_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| comercial_politica_versao_politica_id_fkey | FOREIGN KEY | `FOREIGN KEY (politica_id) REFERENCES comercial_politica(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| comercial_politica_versao_politica_id_numero_key | UNIQUE | `UNIQUE (politica_id, numero)` |  |  | sim |
| comercial_politica_versao_publicada_por_fkey | FOREIGN KEY | `FOREIGN KEY (publicada_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| comercial_politica_versao_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['rascunho'::text, 'publicada'::text, 'arquivada'::text]))` |  |  | sim |
| comercial_politica_versao_tipo_check | CHECK | `CHECK (tipo = ANY (ARRAY['frete'::text, 'prazo'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.comercial_politica_avaliacao | comercial_politica_avaliacao_versao_id_fkey | versao_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_politica_versao_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_politica_versao_pkey ON public.comercial_politica_versao USING btree (id)` |
| comercial_politica_versao_politica_id_numero_key | btree | politica_id, numero | sim | sim |  | `CREATE UNIQUE INDEX comercial_politica_versao_politica_id_numero_key ON public.comercial_politica_versao USING btree (politica_id, numero)` |


## Policies (RLS)

### `comercial_versao_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `pode_gerir_politica_comercial(auth.uid())` |

### `comercial_versao_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_politica_comercial(auth.uid())` |
| WITH CHECK |  |

### `comercial_versao_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_politica_comercial(auth.uid())` |
| WITH CHECK | `pode_gerir_politica_comercial(auth.uid())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_comercial_versao_imutavel | BEFORE | UPDATE | ROW | enabled | public.bloquear_mudanca_versao_publicada |
| trg_comercial_versao_sem_exclusao | BEFORE | DELETE | ROW | enabled | public.recusar_exclusao_regra_comercial |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
