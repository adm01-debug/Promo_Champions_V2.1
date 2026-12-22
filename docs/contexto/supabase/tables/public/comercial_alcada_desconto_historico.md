# public.comercial_alcada_desconto_historico

> Append-only: gatilho registra quem mudou o que na alcada de desconto. Sem UPDATE/DELETE.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `alcada_id` | `uuid` | não |  |  |  |
| 3 | `acao` | `text` | não |  |  |  |
| 4 | `salesperson_id` | `uuid` | sim |  |  |  |
| 5 | `percentual` | `numeric(5,2)` | sim |  |  |  |
| 6 | `percentual_anterior` | `numeric(5,2)` | sim |  |  |  |
| 7 | `vigencia_inicio` | `date` | sim |  |  |  |
| 8 | `vigencia_fim` | `date` | sim |  |  |  |
| 9 | `motivo` | `text` | sim |  |  |  |
| 10 | `ator_id` | `uuid` | sim |  |  |  |
| 11 | `registrado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_alcada_desconto_historico_acao_check | CHECK | `CHECK (acao = ANY (ARRAY['criada'::text, 'alterada'::text, 'encerrada'::text, 'exclusao_recusada'::text]))` |  |  | sim |
| comercial_alcada_desconto_historico_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_alcada_desconto_hist_alcada_idx | btree | alcada_id, registrado_em | não | sim |  | `CREATE INDEX comercial_alcada_desconto_hist_alcada_idx ON public.comercial_alcada_desconto_historico USING btree (alcada_id, registrado_em DESC)` |
| comercial_alcada_desconto_historico_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_alcada_desconto_historico_pkey ON public.comercial_alcada_desconto_historico USING btree (id)` |


## Policies (RLS)

### `Historico da alcada so para quem aprova`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_aprovar_comercial()` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
