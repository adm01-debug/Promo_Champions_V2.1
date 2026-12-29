# private.pedido_direcao

> Quem e a direcao: decide cancelamento de pedido com material ja comprado. Uma pessoa basta.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `email` | `text` | não |  |  |  |
| 2 | `registrado_por` | `uuid` | sim |  |  |  |
| 3 | `registrado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| pedido_direcao_email_check | CHECK | `CHECK (email = lower(btrim(email)) AND email ~~ '%_@_%._%'::text)` |  |  | sim |
| pedido_direcao_pkey | PRIMARY KEY | `PRIMARY KEY (email)` |  |  | sim |
| pedido_direcao_registrado_por_fkey | FOREIGN KEY | `FOREIGN KEY (registrado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| pedido_direcao_pkey | btree | email | sim | sim |  | `CREATE UNIQUE INDEX pedido_direcao_pkey ON private.pedido_direcao USING btree (email)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
