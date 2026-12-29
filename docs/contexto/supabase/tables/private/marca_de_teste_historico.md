# private.marca_de_teste_historico

> Cada mudanca da marca de teste de um cliente feita pelo administrador: motivo, autor e efeito. Nao se apaga nem se altera.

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `client_id` | `uuid` | não |  |  |  |
| 3 | `de_teste` | `boolean` | não |  |  | Como o cliente ficou: falso = a marca foi tirada. |
| 4 | `motivo` | `text` | não |  |  |  |
| 5 | `feito_por` | `uuid` | não |  |  |  |
| 6 | `feito_em` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `efeito` | `jsonb` | não | `'{}'::jsonb` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| marca_de_teste_historico_motivo_check | CHECK | `CHECK (length(motivo) >= 10 AND length(motivo) <= 500)` |  |  | sim |
| marca_de_teste_historico_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_marca_de_teste_historico_cliente | btree | client_id, feito_em | não | sim |  | `CREATE INDEX idx_marca_de_teste_historico_cliente ON private.marca_de_teste_historico USING btree (client_id, feito_em DESC)` |
| marca_de_teste_historico_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX marca_de_teste_historico_pkey ON private.marca_de_teste_historico USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
