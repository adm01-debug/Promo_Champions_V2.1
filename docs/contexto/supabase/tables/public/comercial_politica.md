# public.comercial_politica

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
| 2 | `tipo` | `text` | não |  |  |  |
| 3 | `nome` | `text` | não |  |  |  |
| 4 | `situacao` | `text` | não | `'rascunho'::text` |  |  |
| 5 | `created_by` | `uuid` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `arquivada_em` | `timestamp with time zone` | sim |  |  |  |
| 9 | `arquivada_por` | `uuid` | sim |  |  |  |
| 10 | `arquivada_motivo` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_politica_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| comercial_politica_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| comercial_politica_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['rascunho'::text, 'arquivada'::text]))` |  |  | sim |
| comercial_politica_tipo_check | CHECK | `CHECK (tipo = ANY (ARRAY['frete'::text, 'prazo'::text]))` |  |  | sim |
| comercial_politica_tipo_nome_key | UNIQUE | `UNIQUE (tipo, nome)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.comercial_politica_versao | comercial_politica_versao_politica_id_fkey | politica_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_politica_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_politica_pkey ON public.comercial_politica USING btree (id)` |
| comercial_politica_tipo_nome_key | btree | tipo, nome | sim | sim |  | `CREATE UNIQUE INDEX comercial_politica_tipo_nome_key ON public.comercial_politica USING btree (tipo, nome)` |


## Policies (RLS)

### `comercial_politica_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `pode_gerir_politica_comercial(auth.uid())` |

### `comercial_politica_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_politica_comercial(auth.uid())` |
| WITH CHECK |  |

### `comercial_politica_update`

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
| trg_comercial_politica_sem_exclusao | BEFORE | DELETE | ROW | enabled | public.recusar_exclusao_regra_comercial |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
