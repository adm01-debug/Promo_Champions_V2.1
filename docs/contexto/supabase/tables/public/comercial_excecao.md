# public.comercial_excecao

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `tipo` | `text` | não |  |  |  |
| 3 | `referencia_id` | `uuid` | sim |  |  |  |
| 4 | `motivo` | `text` | não |  |  |  |
| 5 | `decisao` | `text` | sim |  |  |  |
| 6 | `decidido_por` | `uuid` | sim |  |  |  |
| 7 | `decidido_em` | `timestamp with time zone` | sim |  |  |  |
| 8 | `observacao` | `text` | sim |  |  |  |
| 9 | `solicitado_por` | `uuid` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `valor_referencia` | `numeric(15,2)` | sim |  |  | So no tipo pedido_minimo: valor do orcamento, em reais, quando a excecao foi pedida. A aprovacao vale desse valor para cima. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_excecao_decidido_por_fkey | FOREIGN KEY | `FOREIGN KEY (decidido_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| comercial_excecao_decisao_check | CHECK | `CHECK (decisao = ANY (ARRAY['pendente'::text, 'aprovada'::text, 'recusada'::text]))` |  |  | sim |
| comercial_excecao_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| comercial_excecao_solicitado_por_fkey | FOREIGN KEY | `FOREIGN KEY (solicitado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| comercial_excecao_tipo_check | CHECK | `CHECK (tipo = ANY (ARRAY['frete'::text, 'prazo'::text, 'desconto'::text, 'pedido_minimo'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.comercial_excecao_historico | comercial_excecao_historico_excecao_id_fkey | excecao_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_excecao_minimo_uma_pendente | btree | referencia_id | sim | sim | `((tipo = 'pedido_minimo'::text) AND (COALESCE(decisao, 'pendente'::text) = 'pendente'::text))` | `CREATE UNIQUE INDEX comercial_excecao_minimo_uma_pendente ON public.comercial_excecao USING btree (referencia_id) WHERE ((tipo = 'pedido_minimo'::text) AND (COALESCE(decisao, 'pendente'::text) = 'pendente'::text))` |
| comercial_excecao_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_excecao_pkey ON public.comercial_excecao USING btree (id)` |


## Policies (RLS)

### `comercial_excecao_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((solicitado_por = auth.uid()) AND (COALESCE(decisao, 'pendente'::text) = 'pendente'::text))` |

### `comercial_excecao_minimo_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((tipo = 'pedido_minimo'::text) AND pode_decidir_pedido_minimo())` |
| WITH CHECK |  |

### `comercial_excecao_minimo_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((tipo = 'pedido_minimo'::text) AND pode_decidir_pedido_minimo())` |
| WITH CHECK | `((tipo = 'pedido_minimo'::text) AND pode_decidir_pedido_minimo())` |

### `comercial_excecao_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((solicitado_por = auth.uid()) OR pode_gerir_politica_comercial(auth.uid()))` |
| WITH CHECK |  |

### `comercial_excecao_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_politica_comercial(auth.uid())` |
| WITH CHECK | `pode_gerir_politica_comercial(auth.uid())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_comercial_excecao_carimba_decisor | BEFORE | INSERT OR UPDATE | ROW | enabled | public.carimbar_decisor_excecao |
| trg_comercial_excecao_historico | AFTER | DELETE OR UPDATE | ROW | enabled | public.registrar_historico_excecao |
| trg_comercial_excecao_minimo_avisa | AFTER | INSERT OR UPDATE | ROW | enabled | private.tg_excecao_pedido_minimo_avisa |
| trg_comercial_excecao_minimo_confere | BEFORE | INSERT OR UPDATE | ROW | enabled | private.tg_excecao_pedido_minimo_confere |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
