# public.devolucao_caso

> E491: devolucao ou troca registrada pelo vendedor do pedido; andamento fica nas frentes e no historico.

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
| 2 | `order_id` | `uuid` | não |  |  |  |
| 3 | `client_id` | `uuid` | sim |  |  |  |
| 4 | `salesperson_id` | `uuid` | não |  |  |  |
| 5 | `tipo` | `text` | não |  |  |  |
| 6 | `motivo` | `text` | não |  |  |  |
| 7 | `motivo_codigo` | `text` | não |  |  |  |
| 8 | `coletar` | `boolean` | não | `false` |  |  |
| 9 | `situacao` | `text` | não | `'aberta'::text` |  |  |
| 10 | `desfecho` | `text` | sim |  |  |  |
| 11 | `aberto_por` | `uuid` | não |  |  |  |
| 12 | `aberto_em` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `encerrado_em` | `timestamp with time zone` | sim |  |  |  |
| 14 | `atualizado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `versao` | `integer` | não | `1` |  |  |
| 16 | `chave_envio` | `text` | não |  |  |  |
| 17 | `eh_teste` | `boolean` | não | `false` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| devolucao_caso_aberto_por_fkey | FOREIGN KEY | `FOREIGN KEY (aberto_por) REFERENCES auth.users(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| devolucao_caso_chave_envio_check | CHECK | `CHECK (char_length(btrim(chave_envio)) >= 8)` |  |  | sim |
| devolucao_caso_client_id_fkey | FOREIGN KEY | `FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| devolucao_caso_desfecho_check | CHECK | `CHECK (desfecho IS NULL OR (desfecho = ANY (ARRAY['resolvida'::text, 'recusada'::text, 'cancelada'::text])))` |  |  | sim |
| devolucao_caso_motivo_check | CHECK | `CHECK (char_length(btrim(motivo)) >= 5)` |  |  | sim |
| devolucao_caso_motivo_codigo_check | CHECK | `CHECK (motivo_codigo = ANY (ARRAY['defeito_fabricacao'::text, 'erro_gravacao'::text, 'item_errado'::text, 'quantidade_errada'::text, 'avaria_transporte'::text, 'atraso'::text, 'desistencia'::text, 'outro'::text]))` |  |  | sim |
| devolucao_caso_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| devolucao_caso_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| devolucao_caso_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| devolucao_caso_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['aberta'::text, 'em_andamento'::text, 'concluida'::text, 'cancelada'::text]))` |  |  | sim |
| devolucao_caso_tipo_check | CHECK | `CHECK (tipo = ANY (ARRAY['devolucao'::text, 'troca'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.devolucao_frente | devolucao_frente_caso_id_fkey | caso_id | CASCADE |
| public.devolucao_historico | devolucao_historico_caso_id_fkey | caso_id | CASCADE |
| public.devolucao_item | devolucao_item_caso_id_fkey | caso_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| devolucao_caso_chave_envio_idx | btree | chave_envio | sim | sim |  | `CREATE UNIQUE INDEX devolucao_caso_chave_envio_idx ON public.devolucao_caso USING btree (chave_envio)` |
| devolucao_caso_order_idx | btree | order_id | não | sim |  | `CREATE INDEX devolucao_caso_order_idx ON public.devolucao_caso USING btree (order_id)` |
| devolucao_caso_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX devolucao_caso_pkey ON public.devolucao_caso USING btree (id)` |
| devolucao_caso_salesperson_idx | btree | salesperson_id | não | sim |  | `CREATE INDEX devolucao_caso_salesperson_idx ON public.devolucao_caso USING btree (salesperson_id)` |
| devolucao_caso_um_aberto_por_pedido_tipo_idx | btree | order_id, tipo | sim | sim | `(situacao = ANY (ARRAY['aberta'::text, 'em_andamento'::text]))` | `CREATE UNIQUE INDEX devolucao_caso_um_aberto_por_pedido_tipo_idx ON public.devolucao_caso USING btree (order_id, tipo) WHERE (situacao = ANY (ARRAY['aberta'::text, 'em_andamento'::text]))` |


## Policies (RLS)

### `Vendedor dono ou gestao le o caso de devolucao`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid()))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
