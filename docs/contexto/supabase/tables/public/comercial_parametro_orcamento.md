# public.comercial_parametro_orcamento

> Validade padrao/maxima da proposta e pedido minimo. So cresce: a ultima linha vale e as anteriores sao o historico.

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
| 1 | `id` | `bigint` | não |  | a |  |
| 2 | `validade_dias` | `integer` | não |  |  |  |
| 3 | `pedido_minimo` | `numeric(15,2)` | não |  |  |  |
| 4 | `pedido_minimo_modo` | `text` | não |  |  |  |
| 5 | `motivo` | `text` | sim |  |  |  |
| 6 | `criado_por` | `uuid` | sim |  |  |  |
| 7 | `criado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_parametro_orcamento_criado_por_fkey | FOREIGN KEY | `FOREIGN KEY (criado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| comercial_parametro_orcamento_minimo_check | CHECK | `CHECK (pedido_minimo >= 0::numeric)` |  |  | sim |
| comercial_parametro_orcamento_modo_check | CHECK | `CHECK (pedido_minimo_modo = ANY (ARRAY['avisar'::text, 'bloquear'::text]))` |  |  | sim |
| comercial_parametro_orcamento_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| comercial_parametro_orcamento_validade_check | CHECK | `CHECK (validade_dias >= 1 AND validade_dias <= 7)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_parametro_orcamento_criado_por_idx | btree | criado_por | não | sim |  | `CREATE INDEX comercial_parametro_orcamento_criado_por_idx ON public.comercial_parametro_orcamento USING btree (criado_por)` |
| comercial_parametro_orcamento_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_parametro_orcamento_pkey ON public.comercial_parametro_orcamento USING btree (id)` |


## Policies (RLS)

### `comercial_parametro_orcamento_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_aprovar_comercial()` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
