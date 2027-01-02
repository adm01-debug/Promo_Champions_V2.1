# public.devolucao_frente

> E491: um encaminhamento por frente de cada caso (logistica, nota, reposicao).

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
| 2 | `caso_id` | `uuid` | não |  |  |  |
| 3 | `frente` | `text` | não |  |  |  |
| 4 | `situacao` | `text` | não | `'pendente'::text` |  |  |
| 5 | `responsavel` | `text` | sim |  |  |  |
| 6 | `observacao` | `text` | sim |  |  |  |
| 7 | `atualizado_por` | `uuid` | sim |  |  |  |
| 8 | `atualizado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `versao` | `integer` | não | `1` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| devolucao_frente_atualizado_por_fkey | FOREIGN KEY | `FOREIGN KEY (atualizado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| devolucao_frente_caso_id_fkey | FOREIGN KEY | `FOREIGN KEY (caso_id) REFERENCES devolucao_caso(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| devolucao_frente_caso_id_frente_key | UNIQUE | `UNIQUE (caso_id, frente)` |  |  | sim |
| devolucao_frente_frente_check | CHECK | `CHECK (frente = ANY (ARRAY['logistica'::text, 'nota'::text, 'reposicao'::text]))` |  |  | sim |
| devolucao_frente_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| devolucao_frente_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['pendente'::text, 'em_andamento'::text, 'concluida'::text, 'cancelada'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| devolucao_frente_caso_id_frente_key | btree | caso_id, frente | sim | sim |  | `CREATE UNIQUE INDEX devolucao_frente_caso_id_frente_key ON public.devolucao_frente USING btree (caso_id, frente)` |
| devolucao_frente_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX devolucao_frente_pkey ON public.devolucao_frente USING btree (id)` |


## Policies (RLS)

### `Vendedor dono ou gestao le as frentes do caso`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM devolucao_caso c   WHERE ((c.id = devolucao_frente.caso_id) AND ((c.salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())))))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
