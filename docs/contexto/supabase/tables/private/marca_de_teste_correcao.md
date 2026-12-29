# private.marca_de_teste_correcao

> Correcao em andamento. public.admin_marca_de_teste_definir grava ao comecar e tira ao terminar: fora dela, sempre vazia.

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
| 1 | `transacao` | `xid8` | não | `pg_current_xact_id()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| marca_de_teste_correcao_pkey | PRIMARY KEY | `PRIMARY KEY (transacao)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| marca_de_teste_correcao_pkey | btree | transacao | sim | sim |  | `CREATE UNIQUE INDEX marca_de_teste_correcao_pkey ON private.marca_de_teste_correcao USING btree (transacao)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
