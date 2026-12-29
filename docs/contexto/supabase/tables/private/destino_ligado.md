# private.destino_ligado

> Quando cada destino do barramento foi ligado pela ultima vez. Aviso de antes disso nao sai. O kit 0.23.5 trara o seu.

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
| 1 | `destino` | `text` | não |  |  |  |
| 2 | `ligado_em` | `timestamp with time zone` | não |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| destino_ligado_pkey | PRIMARY KEY | `PRIMARY KEY (destino)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| destino_ligado_pkey | btree | destino | sim | sim |  | `CREATE UNIQUE INDEX destino_ligado_pkey ON private.destino_ligado USING btree (destino)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
