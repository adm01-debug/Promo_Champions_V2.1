# public.ai_sales_insights

> Tabela public.ai_sales_insights. Estrutura registrada no catálogo do PostgreSQL: id uuid NOT NULL DEFAULT gen_random_uuid(), sale_id uuid NULLABLE, insight_type text NOT NULL, insight_content jsonb NOT NULL, confidence_score double precision NULLABLE DEFAULT 0, created_at timestamp with time zone NOT NULL DEFAULT now(). Relacionamentos FK: sale_id → public.sales(id).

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.ai_sales_insights. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `sale_id` | `uuid` | sim |  |  | Coluna sale_id da tabela public.ai_sales_insights. Tipo PostgreSQL: uuid. Aceita NULL. Referência FK: public.sales(id). |
| 3 | `insight_type` | `text` | não |  |  | Coluna insight_type da tabela public.ai_sales_insights. Tipo PostgreSQL: text. Não aceita NULL. |
| 4 | `insight_content` | `jsonb` | não |  |  | Coluna insight_content da tabela public.ai_sales_insights. Tipo PostgreSQL: jsonb. Não aceita NULL. |
| 5 | `confidence_score` | `double precision` | sim | `0` |  | Coluna confidence_score da tabela public.ai_sales_insights. Tipo PostgreSQL: double precision. Aceita NULL. Valor padrão: 0. |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  | Coluna created_at da tabela public.ai_sales_insights. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| ai_sales_insights_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| ai_sales_insights_sale_id_fkey | FOREIGN KEY | `FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| ai_sales_insights_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX ai_sales_insights_pkey ON public.ai_sales_insights USING btree (id)` |
| idx_ai_sales_insights_sale_id | btree | sale_id | não | sim |  | `CREATE INDEX idx_ai_sales_insights_sale_id ON public.ai_sales_insights USING btree (sale_id)` |


## Policies (RLS)

### `Users can view insights for their sales`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(EXISTS ( SELECT 1    FROM sales   WHERE ((sales.id = ai_sales_insights.sale_id) AND (sales.salesperson_id = auth.uid()))))` |
| WITH CHECK |  |

### `ai_sales_insights_owner_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM sales s   WHERE ((s.id = ai_sales_insights.sale_id) AND ((s.salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())))))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
