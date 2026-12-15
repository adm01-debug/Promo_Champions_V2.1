# public.comercial_alcada_desconto

> Decisao 14/12/2026: alcada de desconto do vendedor. salesperson_id NULL = padrao geral. Nunca se exclui: encerra-se a vigencia.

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
| 2 | `salesperson_id` | `uuid` | sim |  |  |  |
| 3 | `percentual` | `numeric(5,2)` | não |  |  | Percentual maximo que o vendedor concede sozinho. Acima disso o orcamento trava e pede aprovacao ao Coordenador Comercial. |
| 4 | `vigencia_inicio` | `date` | não | `CURRENT_DATE` |  |  |
| 5 | `vigencia_fim` | `date` | sim |  |  |  |
| 6 | `motivo` | `text` | sim |  |  |  |
| 7 | `criado_por` | `uuid` | sim |  |  |  |
| 8 | `criado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_alcada_desconto_criado_por_fkey | FOREIGN KEY | `FOREIGN KEY (criado_por) REFERENCES auth.users(id)` | NO ACTION | NO ACTION | sim |
| comercial_alcada_desconto_percentual_check | CHECK | `CHECK (percentual >= 0::numeric AND percentual <= 100::numeric)` |  |  | sim |
| comercial_alcada_desconto_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| comercial_alcada_desconto_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| comercial_alcada_desconto_vigencia_valida | CHECK | `CHECK (vigencia_fim IS NULL OR vigencia_fim >= vigencia_inicio)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_alcada_desconto_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_alcada_desconto_pkey ON public.comercial_alcada_desconto USING btree (id)` |
| comercial_alcada_desconto_uma_aberta | btree |  | sim | sim | `(vigencia_fim IS NULL)` | `CREATE UNIQUE INDEX comercial_alcada_desconto_uma_aberta ON public.comercial_alcada_desconto USING btree (COALESCE(salesperson_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE (vigencia_fim IS NULL)` |
| comercial_alcada_desconto_vendedor_idx | btree | salesperson_id, vigencia_inicio | não | sim |  | `CREATE INDEX comercial_alcada_desconto_vendedor_idx ON public.comercial_alcada_desconto USING btree (salesperson_id, vigencia_inicio DESC)` |


## Policies (RLS)

### `Alcada vigente e legivel`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| comercial_alcada_desconto_registra | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.comercial_alcada_desconto_registra |
| comercial_alcada_desconto_sobreposicao | BEFORE | INSERT OR UPDATE | ROW | enabled | public.comercial_alcada_desconto_checa_sobreposicao |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
