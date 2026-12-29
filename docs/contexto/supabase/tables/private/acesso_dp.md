# private.acesso_dp

> Avisos de acesso do Departamento Pessoal e o que o Champions fez com cada um.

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
| 1 | `evento_id` | `uuid` | não |  |  |  |
| 2 | `dp_colaborador_id` | `text` | não |  |  |  |
| 3 | `acao` | `text` | não |  |  |  |
| 4 | `vale_de` | `timestamp with time zone` | não |  |  |  |
| 5 | `motivo` | `text` | sim |  |  |  |
| 6 | `ocorrido_em` | `timestamp with time zone` | não |  |  |  |
| 7 | `recebido_em` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `aplicado_em` | `timestamp with time zone` | sim |  |  |  |
| 9 | `salesperson_id` | `uuid` | sim |  |  |  |
| 10 | `auth_user_id` | `uuid` | sim |  |  |  |
| 11 | `resultado` | `text` | sim |  |  |  |
| 12 | `origem` | `text` | não | `'acesso'::text` |  | acesso: o DP mandou retirar ou devolver o Champions. cadastro: a pessoa foi desligada ou voltou. par: o administrador desfez um par errado. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| acesso_dp_acao_check | CHECK | `CHECK (acao = ANY (ARRAY['revogar'::text, 'provisionar'::text]))` |  |  | sim |
| acesso_dp_origem_check | CHECK | `CHECK (origem = ANY (ARRAY['acesso'::text, 'cadastro'::text, 'par'::text]))` |  |  | sim |
| acesso_dp_pkey | PRIMARY KEY | `PRIMARY KEY (evento_id)` |  |  | sim |
| acesso_dp_resultado_check | CHECK | `CHECK (resultado = ANY (ARRAY['bloqueado'::text, 'liberado'::text, 'sem_conta'::text, 'superado'::text, 'unico_administrador'::text, 'retirada_vale'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| acesso_dp_a_aplicar | btree | vale_de | não | sim | `(aplicado_em IS NULL)` | `CREATE INDEX acesso_dp_a_aplicar ON private.acesso_dp USING btree (vale_de) WHERE (aplicado_em IS NULL)` |
| acesso_dp_pkey | btree | evento_id | sim | sim |  | `CREATE UNIQUE INDEX acesso_dp_pkey ON private.acesso_dp USING btree (evento_id)` |
| acesso_dp_por_colaborador | btree | dp_colaborador_id, vale_de | não | sim |  | `CREATE INDEX acesso_dp_por_colaborador ON private.acesso_dp USING btree (dp_colaborador_id, vale_de DESC)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
