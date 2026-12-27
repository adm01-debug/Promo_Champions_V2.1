# public.alteracao_pedido

> Mudanca em pedido formalizado: so vale com as 4 aprovacoes internas e o novo e-mail do cliente.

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
| 2 | `order_id` | `uuid` | não |  |  |  |
| 3 | `itens` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 4 | `prazo_anterior` | `date` | sim |  |  |  |
| 5 | `prazo_novo` | `date` | sim |  |  |  |
| 6 | `outras_mudancas` | `text` | sim |  |  |  |
| 7 | `valor_anterior` | `numeric` | não |  |  |  |
| 8 | `valor_novo` | `numeric` | não |  |  |  |
| 9 | `motivo` | `text` | não |  |  |  |
| 10 | `status` | `text` | não | `'em_aprovacao'::text` |  |  |
| 11 | `solicitado_por` | `uuid` | sim |  |  |  |
| 12 | `solicitado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `aprovada_em` | `timestamp with time zone` | sim |  |  |  |
| 14 | `prova_cliente_id` | `uuid` | sim |  |  |  |
| 15 | `encerrada_por` | `uuid` | sim |  |  |  |
| 16 | `encerrada_em` | `timestamp with time zone` | sim |  |  |  |
| 17 | `prazo_em` | `timestamp with time zone` | sim |  |  | Ate quando as quatro areas decidem: pedido + horas uteis do parametro em vigor naquele momento. |
| 18 | `cobrada_em` | `timestamp with time zone` | sim |  |  | Quando a cobranca de atraso foi enviada (uma por alteracao). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| alteracao_pedido_aplicada_tem_prova_check | CHECK | `CHECK (status <> 'aplicada'::text OR prova_cliente_id IS NOT NULL AND aprovada_em IS NOT NULL)` |  |  | sim |
| alteracao_pedido_encerrada_por_fkey | FOREIGN KEY | `FOREIGN KEY (encerrada_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| alteracao_pedido_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| alteracao_pedido_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| alteracao_pedido_prova_cliente_id_fkey | FOREIGN KEY | `FOREIGN KEY (prova_cliente_id) REFERENCES quote_client_approval_evidence(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| alteracao_pedido_solicitado_por_fkey | FOREIGN KEY | `FOREIGN KEY (solicitado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| alteracao_pedido_status_check | CHECK | `CHECK (status = ANY (ARRAY['em_aprovacao'::text, 'aguardando_cliente'::text, 'aplicada'::text, 'recusada'::text, 'cancelada'::text]))` |  |  | sim |
| alteracao_pedido_valor_check | CHECK | `CHECK (valor_novo >= 0::numeric)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.alteracao_pedido_decisao | alteracao_pedido_decisao_alteracao_id_fkey | alteracao_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| alteracao_pedido_order_idx | btree | order_id, solicitado_em | não | sim |  | `CREATE INDEX alteracao_pedido_order_idx ON public.alteracao_pedido USING btree (order_id, solicitado_em DESC)` |
| alteracao_pedido_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX alteracao_pedido_pkey ON public.alteracao_pedido USING btree (id)` |
| alteracao_pedido_uma_aberta | btree | order_id | sim | sim | `(status = ANY (ARRAY['em_aprovacao'::text, 'aguardando_cliente'::text]))` | `CREATE UNIQUE INDEX alteracao_pedido_uma_aberta ON public.alteracao_pedido USING btree (order_id) WHERE (status = ANY (ARRAY['em_aprovacao'::text, 'aguardando_cliente'::text]))` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_alteracao_pedido_prazo | BEFORE | INSERT | ROW | enabled | private.tg_alteracao_pedido_prazo |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
