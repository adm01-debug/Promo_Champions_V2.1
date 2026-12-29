# private.colaborador_dp_trilha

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
| 1 | `id` | `bigint` | não |  | a |  |
| 2 | `dp_colaborador_id` | `text` | não |  |  |  |
| 3 | `acao` | `text` | não |  |  |  |
| 4 | `auth_user_id` | `uuid` | sim |  |  |  |
| 5 | `salesperson_id` | `uuid` | sim |  |  |  |
| 6 | `motivo` | `text` | sim |  |  |  |
| 7 | `feito_por` | `uuid` | sim |  |  |  |
| 8 | `feito_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| colaborador_dp_trilha_acao_check | CHECK | `CHECK (acao = ANY (ARRAY['confirmado'::text, 'desfeito'::text]))` |  |  | sim |
| colaborador_dp_trilha_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| colaborador_dp_trilha_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX colaborador_dp_trilha_pkey ON private.colaborador_dp_trilha USING btree (id)` |
| colaborador_dp_trilha_por_pessoa | btree | dp_colaborador_id, feito_em | não | sim |  | `CREATE INDEX colaborador_dp_trilha_por_pessoa ON private.colaborador_dp_trilha USING btree (dp_colaborador_id, feito_em DESC)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
