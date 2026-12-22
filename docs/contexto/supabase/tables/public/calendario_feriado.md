# public.calendario_feriado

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `data` | `date` | não |  |  |  |
| 3 | `nome` | `text` | não |  |  |  |
| 4 | `uf` | `text` | sim |  |  |  |
| 5 | `origem` | `text` | não | `'departamento_pessoal'::text` |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| calendario_feriado_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| calendario_feriado_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX calendario_feriado_pkey ON public.calendario_feriado USING btree (id)` |
| uq_calendario_feriado_dia | btree | data | sim | sim |  | `CREATE UNIQUE INDEX uq_calendario_feriado_dia ON public.calendario_feriado USING btree (data, COALESCE(uf, ''::text))` |


## Policies (RLS)

### `calendario_feriado_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |

### `calendario_feriado_write`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
