# private.marca_de_teste_aplicada

> Registros que a migration 20270347000000 marcou como teste. Serve para desfazer e para dizer aos outros sistemas o que receberam.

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
| 1 | `tabela` | `text` | não |  |  |  |
| 2 | `registro` | `uuid` | não |  |  |  |
| 3 | `marcado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| marca_de_teste_aplicada_pkey | PRIMARY KEY | `PRIMARY KEY (tabela, registro)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| marca_de_teste_aplicada_pkey | btree | tabela, registro | sim | sim |  | `CREATE UNIQUE INDEX marca_de_teste_aplicada_pkey ON private.marca_de_teste_aplicada USING btree (tabela, registro)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
