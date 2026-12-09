# public.cadence_ab_assignments

> Tabela public.cadence_ab_assignments. Estrutura registrada no catálogo do PostgreSQL: id uuid NOT NULL DEFAULT gen_random_uuid(), ab_test_id uuid NOT NULL, prospect_cadence_id uuid NOT NULL, variant text NOT NULL, assigned_at timestamp with time zone NOT NULL DEFAULT now(). Relacionamentos FK: ab_test_id → public.cadence_ab_tests(id); prospect_cadence_id → public.prospect_cadences(id).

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.cadence_ab_assignments. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `ab_test_id` | `uuid` | não |  |  | Coluna ab_test_id da tabela public.cadence_ab_assignments. Tipo PostgreSQL: uuid. Não aceita NULL. Referência FK: public.cadence_ab_tests(id). |
| 3 | `prospect_cadence_id` | `uuid` | não |  |  | Coluna prospect_cadence_id da tabela public.cadence_ab_assignments. Tipo PostgreSQL: uuid. Não aceita NULL. Referência FK: public.prospect_cadences(id). |
| 4 | `variant` | `text` | não |  |  | Coluna variant da tabela public.cadence_ab_assignments. Tipo PostgreSQL: text. Não aceita NULL. Validação CHECK: CHECK (variant = ANY (ARRAY['a'::text, 'b'::text])). |
| 5 | `assigned_at` | `timestamp with time zone` | não | `now()` |  | Coluna assigned_at da tabela public.cadence_ab_assignments. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cadence_ab_assignments_ab_test_id_fkey | FOREIGN KEY | `FOREIGN KEY (ab_test_id) REFERENCES cadence_ab_tests(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| cadence_ab_assignments_ab_test_id_prospect_cadence_id_key | UNIQUE | `UNIQUE (ab_test_id, prospect_cadence_id)` |  |  | sim |
| cadence_ab_assignments_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| cadence_ab_assignments_prospect_cadence_id_fkey | FOREIGN KEY | `FOREIGN KEY (prospect_cadence_id) REFERENCES prospect_cadences(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| cadence_ab_assignments_variant_check | CHECK | `CHECK (variant = ANY (ARRAY['a'::text, 'b'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cadence_ab_assignments_ab_test_id_prospect_cadence_id_key | btree | ab_test_id, prospect_cadence_id | sim | sim |  | `CREATE UNIQUE INDEX cadence_ab_assignments_ab_test_id_prospect_cadence_id_key ON public.cadence_ab_assignments USING btree (ab_test_id, prospect_cadence_id)` |
| cadence_ab_assignments_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX cadence_ab_assignments_pkey ON public.cadence_ab_assignments USING btree (id)` |
| idx_ab_assignments_test | btree | ab_test_id, variant | não | sim |  | `CREATE INDEX idx_ab_assignments_test ON public.cadence_ab_assignments USING btree (ab_test_id, variant)` |
| idx_champ_cadence_ab_assignments_cadence_id | btree | prospect_cadence_id | não | sim |  | `CREATE INDEX idx_champ_cadence_ab_assignments_cadence_id ON public.cadence_ab_assignments USING btree (prospect_cadence_id)` |


## Policies (RLS)

### `Admins/managers manage ab assignments`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |

### `Authenticated can view ab assignments`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |

### `cadence_ab_assignments_owner_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(EXISTS ( SELECT 1    FROM (prospect_cadences pc      JOIN cadence_ab_tests t ON ((t.id = cadence_ab_assignments.ab_test_id)))   WHERE ((pc.id = cadence_ab_assignments.prospect_cadence_id) AND (pc.salesperson_id = get_current_salesperson_id()) AND (t.status = 'running'::text) AND (((cadence_ab_assignments.variant = 'a'::text) AND (pc.cadence_id = t.variant_a_id)) OR ((cadence_ab_assignments.variant = 'b'::text) AND (pc.cadence_id = t.variant_b_id))))))` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
