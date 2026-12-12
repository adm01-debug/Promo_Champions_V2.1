# public.app_config

> Configuração de aplicação org-wide (SLA, XP, SLO burn-rate, etc). Chave estável, valor JSONB.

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
| 1 | `key` | `text` | não |  |  | Coluna key da tabela public.app_config. Tipo PostgreSQL: text. Participa da chave primária. Não aceita NULL. |
| 2 | `value` | `jsonb` | não |  |  | Coluna value da tabela public.app_config. Tipo PostgreSQL: jsonb. Não aceita NULL. |
| 3 | `description` | `text` | sim |  |  | Coluna description da tabela public.app_config. Tipo PostgreSQL: text. Aceita NULL. |
| 4 | `updated_at` | `timestamp with time zone` | não | `now()` |  | Coluna updated_at da tabela public.app_config. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| app_config_pkey | PRIMARY KEY | `PRIMARY KEY (key)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| app_config_pkey | btree | key | sim | sim |  | `CREATE UNIQUE INDEX app_config_pkey ON public.app_config USING btree (key)` |


## Policies (RLS)

### `admin manager write app_config`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |

### `authenticated read app_config`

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
| trg_app_config_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
