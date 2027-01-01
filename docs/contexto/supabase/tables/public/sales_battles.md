# public.sales_battles

> Disputas comerciais temporárias entre vendedores, acompanhadas por métrica e pontuação.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Identificador único da disputa. |
| 2 | `title` | `text` | não |  |  | Título da disputa. |
| 3 | `battle_type` | `text` | não | `'1v1'::text` |  | Tipo ou formato da disputa, conforme definido pela aplicação. |
| 4 | `metric` | `text` | não | `'calls'::text` |  | Métrica usada para acompanhar a disputa. |
| 5 | `target_value` | `integer` | sim | `0` |  | Valor-alvo da métrica, quando definido. |
| 6 | `starts_at` | `timestamp with time zone` | não | `now()` |  | Data e hora de início da disputa. |
| 7 | `ends_at` | `timestamp with time zone` | não |  |  | Data e hora de encerramento da disputa. |
| 8 | `status` | `text` | não | `'active'::text` |  | Estado atual da disputa. |
| 9 | `winner_id` | `uuid` | sim |  |  | Vendedor vencedor da disputa, quando definido. |
| 10 | `xp_reward` | `integer` | não | `100` |  | Quantidade de XP oferecida como recompensa. |
| 11 | `created_by` | `uuid` | sim |  |  | Vendedor que criou a disputa, quando identificado. |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  | Data e hora de criação da disputa. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| sales_battles_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES salespeople(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| sales_battles_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| sales_battles_winner_id_fkey | FOREIGN KEY | `FOREIGN KEY (winner_id) REFERENCES salespeople(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.battle_participants | battle_participants_battle_id_fkey | battle_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_sales_battles_created_by | btree | created_by | não | sim |  | `CREATE INDEX idx_sales_battles_created_by ON public.sales_battles USING btree (created_by)` |
| idx_sales_battles_winner_id | btree | winner_id | não | sim |  | `CREATE INDEX idx_sales_battles_winner_id ON public.sales_battles USING btree (winner_id)` |
| sales_battles_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX sales_battles_pkey ON public.sales_battles USING btree (id)` |


## Policies (RLS)

### `Admins can manage battles`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK |  |

### `Authenticated can read sales_battles`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.uid() IS NOT NULL)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| tr_notify_battle_victory | AFTER | UPDATE | ROW | enabled | public.fn_notify_victory |
| tr_premia_vencedor_batalha | AFTER | UPDATE | ROW | enabled | private.premiar_vencedor_da_batalha |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
