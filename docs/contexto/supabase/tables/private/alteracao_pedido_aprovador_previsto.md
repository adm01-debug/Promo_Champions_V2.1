# private.alteracao_pedido_aprovador_previsto

> Quem vai aprovar alteracao de pedido e ainda nao tem conta. Sai daqui sozinho quando a conta chega com o e-mail confirmado.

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
| 1 | `area` | `text` | não |  |  |  |
| 2 | `email` | `text` | não |  |  |  |
| 3 | `registrado_por` | `uuid` | sim |  |  |  |
| 4 | `registrado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| alteracao_pedido_aprovador_previsto_area_check | CHECK | `CHECK (area = ANY (ARRAY['comercial'::text, 'compras'::text, 'financeiro'::text, 'arte_final'::text]))` |  |  | sim |
| alteracao_pedido_aprovador_previsto_email_check | CHECK | `CHECK (email = lower(btrim(email)) AND email ~~ '%_@_%._%'::text)` |  |  | sim |
| alteracao_pedido_aprovador_previsto_pkey | PRIMARY KEY | `PRIMARY KEY (area, email)` |  |  | sim |
| alteracao_pedido_aprovador_previsto_registrado_por_fkey | FOREIGN KEY | `FOREIGN KEY (registrado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| alteracao_pedido_aprovador_previsto_pkey | btree | area, email | sim | sim |  | `CREATE UNIQUE INDEX alteracao_pedido_aprovador_previsto_pkey ON private.alteracao_pedido_aprovador_previsto USING btree (area, email)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
