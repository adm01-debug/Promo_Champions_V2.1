# private.colaborador_dp

> Pessoas que o Departamento Pessoal mandou e o login de cada uma aqui, quando o administrador confirmou. O DP e o dono dos dados da pessoa.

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
| 1 | `dp_colaborador_id` | `text` | não |  |  |  |
| 2 | `nome` | `text` | sim |  |  |  |
| 3 | `email_corporativo` | `text` | sim |  |  |  |
| 4 | `cargo` | `text` | sim |  |  |  |
| 5 | `ativo` | `boolean` | não |  |  |  |
| 6 | `atualizado_em` | `timestamp with time zone` | não |  |  |  |
| 7 | `evento_id` | `uuid` | não |  |  |  |
| 8 | `auth_user_id` | `uuid` | sim |  |  |  |
| 9 | `confirmado_por` | `uuid` | sim |  |  |  |
| 10 | `confirmado_em` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| colaborador_dp_auth_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| colaborador_dp_auth_user_id_key | UNIQUE | `UNIQUE (auth_user_id)` |  |  | sim |
| colaborador_dp_confirmado_por_fkey | FOREIGN KEY | `FOREIGN KEY (confirmado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| colaborador_dp_pkey | PRIMARY KEY | `PRIMARY KEY (dp_colaborador_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| colaborador_dp_auth_user_id_key | btree | auth_user_id | sim | sim |  | `CREATE UNIQUE INDEX colaborador_dp_auth_user_id_key ON private.colaborador_dp USING btree (auth_user_id)` |
| colaborador_dp_pkey | btree | dp_colaborador_id | sim | sim |  | `CREATE UNIQUE INDEX colaborador_dp_pkey ON private.colaborador_dp USING btree (dp_colaborador_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
