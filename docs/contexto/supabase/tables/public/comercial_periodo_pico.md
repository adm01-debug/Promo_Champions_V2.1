# public.comercial_periodo_pico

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
| 2 | `nome` | `text` | não |  |  |  |
| 3 | `inicio` | `date` | não |  |  |  |
| 4 | `fim` | `date` | não |  |  |  |
| 5 | `folga_dias` | `integer` | não | `0` |  |  |
| 6 | `ativo` | `boolean` | não | `true` |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_periodo_pico_check | CHECK | `CHECK (fim >= inicio)` |  |  | sim |
| comercial_periodo_pico_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_periodo_pico_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_periodo_pico_pkey ON public.comercial_periodo_pico USING btree (id)` |


## Policies (RLS)

### `comercial_pico_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `pode_gerir_politica_comercial(auth.uid())` |

### `comercial_pico_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_politica_comercial(auth.uid())` |
| WITH CHECK |  |

### `comercial_pico_update`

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
| trg_comercial_pico_sem_exclusao | BEFORE | DELETE | ROW | enabled | public.recusar_exclusao_regra_comercial |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
