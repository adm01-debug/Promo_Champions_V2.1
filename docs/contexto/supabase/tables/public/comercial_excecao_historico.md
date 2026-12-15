# public.comercial_excecao_historico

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
| 2 | `excecao_id` | `uuid` | não |  |  |  |
| 3 | `acao` | `text` | não |  |  |  |
| 4 | `antes` | `jsonb` | sim |  |  |  |
| 5 | `depois` | `jsonb` | sim |  |  |  |
| 6 | `por` | `uuid` | sim |  |  |  |
| 7 | `em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comercial_excecao_historico_acao_check | CHECK | `CHECK (acao = ANY (ARRAY['decidida'::text, 'alterada'::text, 'excluida'::text]))` |  |  | sim |
| comercial_excecao_historico_excecao_id_fkey | FOREIGN KEY | `FOREIGN KEY (excecao_id) REFERENCES comercial_excecao(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| comercial_excecao_historico_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| comercial_excecao_historico_por_fkey | FOREIGN KEY | `FOREIGN KEY (por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comercial_excecao_historico_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX comercial_excecao_historico_pkey ON public.comercial_excecao_historico USING btree (id)` |
| idx_comercial_excecao_historico | btree | excecao_id, em | não | sim |  | `CREATE INDEX idx_comercial_excecao_historico ON public.comercial_excecao_historico USING btree (excecao_id, em DESC)` |


## Policies (RLS)

### `comercial_excecao_historico_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(pode_gerir_politica_comercial(auth.uid()) OR (EXISTS ( SELECT 1    FROM comercial_excecao e   WHERE ((e.id = comercial_excecao_historico.excecao_id) AND (e.solicitado_por = auth.uid())))))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_comercial_excecao_historico_append_only | BEFORE | DELETE OR UPDATE | ROW | enabled | public.recusar_edicao_historico_excecao |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
