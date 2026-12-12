# public.quota_attainment_alerts

> Tabela public.quota_attainment_alerts. Estrutura registrada no catálogo do PostgreSQL: id uuid NOT NULL DEFAULT gen_random_uuid(), prediction_id uuid NOT NULL, salesperson_id uuid NOT NULL, severity text NOT NULL DEFAULT 'info'::text, message text NOT NULL, recommended_action text NULLABLE, acknowledged boolean NOT NULL DEFAULT false, created_at timestamp with time zone NOT NULL DEFAULT now(). Relacionamentos FK: prediction_id → public.quota_attainment_predictions(id); salesperson_id → public.salespeople(id).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.quota_attainment_alerts. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `prediction_id` | `uuid` | não |  |  | Coluna prediction_id da tabela public.quota_attainment_alerts. Tipo PostgreSQL: uuid. Não aceita NULL. Referência FK: public.quota_attainment_predictions(id). |
| 3 | `salesperson_id` | `uuid` | não |  |  | Coluna salesperson_id da tabela public.quota_attainment_alerts. Tipo PostgreSQL: uuid. Não aceita NULL. Referência FK: public.salespeople(id). |
| 4 | `severity` | `text` | não | `'info'::text` |  | Coluna severity da tabela public.quota_attainment_alerts. Tipo PostgreSQL: text. Não aceita NULL. Valor padrão: 'info'::text. Validação CHECK: CHECK (severity = ANY (ARRAY['info'::text, 'warning'::text, 'critical'::text])). |
| 5 | `message` | `text` | não |  |  | Coluna message da tabela public.quota_attainment_alerts. Tipo PostgreSQL: text. Não aceita NULL. |
| 6 | `recommended_action` | `text` | sim |  |  | Coluna recommended_action da tabela public.quota_attainment_alerts. Tipo PostgreSQL: text. Aceita NULL. |
| 7 | `acknowledged` | `boolean` | não | `false` |  | Coluna acknowledged da tabela public.quota_attainment_alerts. Tipo PostgreSQL: boolean. Não aceita NULL. Valor padrão: false. |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  | Coluna created_at da tabela public.quota_attainment_alerts. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| quota_attainment_alerts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| quota_attainment_alerts_prediction_id_fkey | FOREIGN KEY | `FOREIGN KEY (prediction_id) REFERENCES quota_attainment_predictions(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| quota_attainment_alerts_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| quota_attainment_alerts_severity_check | CHECK | `CHECK (severity = ANY (ARRAY['info'::text, 'warning'::text, 'critical'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_qaa_salesperson | btree | salesperson_id, created_at | não | sim |  | `CREATE INDEX idx_qaa_salesperson ON public.quota_attainment_alerts USING btree (salesperson_id, created_at DESC)` |
| idx_qaa_unack | btree | acknowledged, created_at | não | sim |  | `CREATE INDEX idx_qaa_unack ON public.quota_attainment_alerts USING btree (acknowledged, created_at DESC)` |
| idx_quota_attainment_alerts_prediction_id | btree | prediction_id | não | sim |  | `CREATE INDEX idx_quota_attainment_alerts_prediction_id ON public.quota_attainment_alerts USING btree (prediction_id)` |
| quota_attainment_alerts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX quota_attainment_alerts_pkey ON public.quota_attainment_alerts USING btree (id)` |


## Policies (RLS)

### `Admin/manager write alerts`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))` |
| WITH CHECK | `(has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))` |

### `Dono ou gestor veem alertas de atingimento de meta`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid()))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
