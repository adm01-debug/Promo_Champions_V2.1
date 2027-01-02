# public.devolucao_historico

> E491: quem mudou, quando, de qual situacao para qual.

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
| 3 | `frente` | `text` | sim |  |  |  |
| 4 | `de_situacao` | `text` | sim |  |  |  |
| 5 | `para_situacao` | `text` | não |  |  |  |
| 6 | `quem` | `uuid` | sim |  |  |  |
| 7 | `quando` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `observacao` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| devolucao_historico_caso_id_fkey | FOREIGN KEY | `FOREIGN KEY (caso_id) REFERENCES devolucao_caso(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| devolucao_historico_frente_check | CHECK | `CHECK (frente IS NULL OR (frente = ANY (ARRAY['logistica'::text, 'nota'::text, 'reposicao'::text])))` |  |  | sim |
| devolucao_historico_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| devolucao_historico_quem_fkey | FOREIGN KEY | `FOREIGN KEY (quem) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| devolucao_historico_caso_idx | btree | caso_id, quando | não | sim |  | `CREATE INDEX devolucao_historico_caso_idx ON public.devolucao_historico USING btree (caso_id, quando)` |
| devolucao_historico_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX devolucao_historico_pkey ON public.devolucao_historico USING btree (id)` |


## Policies (RLS)

### `Vendedor dono ou gestao le o historico do caso`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM devolucao_caso c   WHERE ((c.id = devolucao_historico.caso_id) AND ((c.salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())))))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
