# private.singu_responsavel_aplicado

> Ultimo aviso de responsavel do Singu aplicado em cada empresa. Serve para ordem (alterado_em) e para nao repetir efeito.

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
| 1 | `singu_empresa_id` | `text` | não |  |  |  |
| 2 | `singu_responsavel_id` | `text` | sim |  |  |  |
| 3 | `vendedor_id` | `uuid` | sim |  |  |  |
| 4 | `alterado_em` | `timestamp with time zone` | não |  |  |  |
| 5 | `evento_id` | `uuid` | não |  |  |  |
| 6 | `aplicado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| singu_responsavel_aplicado_pkey | PRIMARY KEY | `PRIMARY KEY (singu_empresa_id)` |  |  | sim |
| singu_responsavel_aplicado_vendedor_id_fkey | FOREIGN KEY | `FOREIGN KEY (vendedor_id) REFERENCES salespeople(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| singu_responsavel_aplicado_pkey | btree | singu_empresa_id | sim | sim |  | `CREATE UNIQUE INDEX singu_responsavel_aplicado_pkey ON private.singu_responsavel_aplicado USING btree (singu_empresa_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
