# private.pedido_teste_saida

> Pedido de teste que pode sair para os outros sistemas, quem abriu e ate quando. Um por vez, uma vez na vida.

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
| 1 | `order_id` | `uuid` | não |  |  |  |
| 2 | `order_number` | `text` | não |  |  |  |
| 3 | `aberta_por` | `text` | não |  |  |  |
| 4 | `motivo` | `text` | não |  |  |  |
| 5 | `aberta_em` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `vale_ate` | `timestamp with time zone` | não |  |  |  |
| 7 | `fechada_em` | `timestamp with time zone` | sim |  |  |  |
| 8 | `fechada_por` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| pedido_teste_saida_aberta_por_check | CHECK | `CHECK (length(btrim(aberta_por)) >= 3)` |  |  | sim |
| pedido_teste_saida_motivo_check | CHECK | `CHECK (length(btrim(motivo)) >= 5)` |  |  | sim |
| pedido_teste_saida_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| pedido_teste_saida_pkey | PRIMARY KEY | `PRIMARY KEY (order_id)` |  |  | sim |
| pedido_teste_saida_prazo | CHECK | `CHECK (vale_ate > aberta_em AND vale_ate <= (aberta_em + '24:00:00'::interval))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| pedido_teste_saida_pkey | btree | order_id | sim | sim |  | `CREATE UNIQUE INDEX pedido_teste_saida_pkey ON private.pedido_teste_saida USING btree (order_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_pedido_teste_saida_sem_truncate | BEFORE | TRUNCATE | STATEMENT | enabled | private.tg_pedido_teste_saida_so_fecha |
| trg_pedido_teste_saida_so_fecha | BEFORE | DELETE OR UPDATE | ROW | enabled | private.tg_pedido_teste_saida_so_fecha |


## Grants

_nenhum_
