# public.cadences

> Definição de cadências comerciais e seu tipo de uso.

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Identificador único da cadência. |
| 2 | `name` | `text` | não |  |  | Nome da cadência. |
| 3 | `description` | `text` | sim |  |  | Descrição da cadência. |
| 4 | `is_active` | `boolean` | não | `true` |  | Indica se a cadência está ativa. |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  | Data e hora de criação da cadência. |
| 6 | `updated_at` | `timestamp with time zone` | não | `now()` |  | Data e hora da última atualização da cadência. |
| 7 | `cadence_type` | `cadence_type` | não | `'prospecting'::cadence_type` |  | Tipo de cadência: prospecting ou quote_followup. |
| 8 | `version` | `integer` | não | `1` |  | Contador de versão. Cada edição da cadência ou dos seus passos cria uma versão nova em cadence_versions. |
| 9 | `origem_id` | `uuid` | sim |  |  | Cadência que originou esta por duplicação ou versionamento. |
| 10 | `stop_on_reply` | `boolean` | não | `true` |  | Para a cadência do orçamento quando o cliente responde. |
| 11 | `stop_on_won` | `boolean` | não | `true` |  |  |
| 12 | `stop_on_lost` | `boolean` | não | `true` |  |  |
| 13 | `stop_on_unsubscribe` | `boolean` | não | `true` |  |  |
| 14 | `allowed_start` | `time without time zone` | não | `'08:00:00'::time without time zone` |  |  |
| 15 | `allowed_end` | `time without time zone` | não | `'18:00:00'::time without time zone` |  |  |
| 16 | `allowed_weekdays` | `smallint[]` | não | `'{1,2,3,4,5}'::smallint[]` |  | Dias permitidos para envio: 1 = segunda ... 7 = domingo (ISO). |
| 17 | `timezone` | `text` | não | `'America/Sao_Paulo'::text` |  |  |
| 18 | `arquivada_em` | `timestamp with time zone` | sim |  |  | Quando a cadência foi arquivada. Cadência não é excluída: sai de uso e o histórico fica. |
| 19 | `arquivada_por` | `uuid` | sim |  |  |  |
| 20 | `arquivada_motivo` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cadences_origem_id_fkey | FOREIGN KEY | `FOREIGN KEY (origem_id) REFERENCES cadences(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| cadences_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.cadence_ab_tests | cadence_ab_tests_variant_a_id_fkey | variant_a_id | CASCADE |
| public.cadence_ab_tests | cadence_ab_tests_variant_b_id_fkey | variant_b_id | CASCADE |
| public.cadence_advanced_stats | cadence_advanced_stats_cadence_id_fkey | cadence_id | RESTRICT |
| public.cadence_enrollment_rules | cadence_enrollment_rules_cadence_id_fkey | cadence_id | RESTRICT |
| public.cadence_funnel_rules | cadence_funnel_rules_cadence_id_fkey | cadence_id | RESTRICT |
| public.cadence_steps | cadence_steps_cadence_id_fkey | cadence_id | RESTRICT |
| public.cadence_versions | cadence_versions_cadence_id_fkey | cadence_id | RESTRICT |
| public.cadences | cadences_origem_id_fkey | origem_id | SET NULL |
| public.prospect_cadences | prospect_cadences_cadence_id_fkey | cadence_id | RESTRICT |
| public.quotes | quotes_cadencia_id_fkey | cadencia_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cadences_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX cadences_pkey ON public.cadences USING btree (id)` |
| idx_cadences_type | btree | cadence_type | não | sim |  | `CREATE INDEX idx_cadences_type ON public.cadences USING btree (cadence_type)` |


## Policies (RLS)

### `Authenticated users can read cadences`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |

### `Quem gere cadencias atualiza cadences`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_cadencias(auth.uid())` |
| WITH CHECK | `pode_gerir_cadencias(auth.uid())` |

### `Quem gere cadencias insere cadences`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `pode_gerir_cadencias(auth.uid())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_cadences_incrementa_versao | BEFORE | UPDATE | ROW | enabled | public.incrementar_versao_cadencia |
| trg_cadences_registra_versao | AFTER | INSERT OR UPDATE | ROW | enabled | public.registrar_versao_cadencia |
| trg_cadences_sem_exclusao | BEFORE | DELETE | ROW | enabled | public.recusar_exclusao_cadencia |
| update_cadences_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
