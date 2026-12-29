# public.orcamento_mudanca

> Mudanca que o cliente pediu no orcamento enviado. Fica aberta (resolvida_em vazia) ate a proposta ser enviada de novo, aprovada ou recusada.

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
| 2 | `quote_id` | `uuid` | não |  |  |  |
| 3 | `texto` | `text` | não |  |  | O que o cliente pediu, nas palavras dele. |
| 4 | `canal` | `text` | não |  |  | Por onde o cliente respondeu: whatsapp, email, telefone ou reuniao. |
| 5 | `registrado_por` | `uuid` | sim | `auth.uid()` |  |  |
| 6 | `registrado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `task_id` | `uuid` | sim |  |  | Tarefa aberta para o vendedor do orcamento. |
| 8 | `resolvida_em` | `timestamp with time zone` | sim |  |  | Quando o pedido se resolveu. Vazia = em aberto. So o banco grava. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| orcamento_mudanca_canal_check | CHECK | `CHECK (canal = ANY (ARRAY['whatsapp'::text, 'email'::text, 'telefone'::text, 'reuniao'::text]))` |  |  | sim |
| orcamento_mudanca_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| orcamento_mudanca_quote_id_fkey | FOREIGN KEY | `FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| orcamento_mudanca_registrado_por_fkey | FOREIGN KEY | `FOREIGN KEY (registrado_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| orcamento_mudanca_task_id_fkey | FOREIGN KEY | `FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| orcamento_mudanca_texto_check | CHECK | `CHECK (length(btrim(texto)) >= 3 AND length(btrim(texto)) <= 2000)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_orcamento_mudanca_aberta | btree | quote_id | não | sim | `(resolvida_em IS NULL)` | `CREATE INDEX idx_orcamento_mudanca_aberta ON public.orcamento_mudanca USING btree (quote_id) WHERE (resolvida_em IS NULL)` |
| idx_orcamento_mudanca_quote | btree | quote_id, registrado_em | não | sim |  | `CREATE INDEX idx_orcamento_mudanca_quote ON public.orcamento_mudanca USING btree (quote_id, registrado_em DESC)` |
| orcamento_mudanca_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX orcamento_mudanca_pkey ON public.orcamento_mudanca USING btree (id)` |


## Policies (RLS)

### `Quem ve o orcamento ve a mudanca pedida`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM quotes q   WHERE (q.id = orcamento_mudanca.quote_id)))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
