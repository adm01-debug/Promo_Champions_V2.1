# public.ab_tests

> Registro de decisões de testes: hipótese, métrica, aprendizado e decisão (adotar/descartar/repetir), ligado a experiments ou cadence_ab_tests.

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
| 1 | `id` | `uuid` | não | `uuid_generate_v4()` |  | Coluna id da tabela public.ab_tests. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: uuid_generate_v4(). |
| 2 | `created_at` | `timestamp with time zone` | sim | `now()` |  | Coluna created_at da tabela public.ab_tests. Tipo PostgreSQL: timestamp with time zone. Aceita NULL. Valor padrão: now(). |
| 3 | `title` | `text` | sim |  |  |  |
| 4 | `hypothesis` | `text` | sim |  |  |  |
| 5 | `primary_metric` | `text` | sim |  |  |  |
| 6 | `experiment_id` | `uuid` | sim |  |  |  |
| 7 | `cadence_ab_test_id` | `uuid` | sim |  |  |  |
| 8 | `decision` | `text` | sim |  |  |  |
| 9 | `learnings` | `text` | sim |  |  |  |
| 10 | `decided_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `decided_by` | `uuid` | sim |  |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| ab_tests_cadence_ab_test_id_fkey | FOREIGN KEY | `FOREIGN KEY (cadence_ab_test_id) REFERENCES cadence_ab_tests(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| ab_tests_decided_by_fkey | FOREIGN KEY | `FOREIGN KEY (decided_by) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| ab_tests_decisao_completa_check | CHECK | `CHECK (decision IS NULL OR length(btrim(COALESCE(learnings, ''::text))) >= 10 AND decided_at IS NOT NULL) NOT VALID` |  |  | não |
| ab_tests_decision_check | CHECK | `CHECK (decision IS NULL OR (decision = ANY (ARRAY['adotar'::text, 'descartar'::text, 'repetir'::text]))) NOT VALID` |  |  | não |
| ab_tests_experiment_id_fkey | FOREIGN KEY | `FOREIGN KEY (experiment_id) REFERENCES experiments(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| ab_tests_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| ab_tests_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX ab_tests_pkey ON public.ab_tests USING btree (id)` |
| idx_ab_tests_cadence_ab_test | btree | cadence_ab_test_id | não | sim | `(cadence_ab_test_id IS NOT NULL)` | `CREATE INDEX idx_ab_tests_cadence_ab_test ON public.ab_tests USING btree (cadence_ab_test_id) WHERE (cadence_ab_test_id IS NOT NULL)` |
| idx_ab_tests_decided_by | btree | decided_by | não | sim |  | `CREATE INDEX idx_ab_tests_decided_by ON public.ab_tests USING btree (decided_by)` |
| idx_ab_tests_experiment | btree | experiment_id | não | sim | `(experiment_id IS NOT NULL)` | `CREATE INDEX idx_ab_tests_experiment ON public.ab_tests USING btree (experiment_id) WHERE (experiment_id IS NOT NULL)` |


## Policies (RLS)

### `Admins and managers can manage ab_tests`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | public |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_ab_tests_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
