# public.feed_reactions

> Reações de vendedores a eventos publicados no feed.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Identificador único da reação. |
| 2 | `feed_item_id` | `uuid` | não |  |  | Evento do feed ao qual a reação foi adicionada. |
| 3 | `salesperson_id` | `uuid` | não |  |  | Vendedor que adicionou a reação. |
| 4 | `reaction` | `text` | não | `'🔥'::text` |  | Emoji ou conteúdo textual usado como reação. |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  | Data e hora em que a reação foi criada. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| feed_reactions_feed_item_id_fkey | FOREIGN KEY | `FOREIGN KEY (feed_item_id) REFERENCES victory_feed(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| feed_reactions_feed_item_id_salesperson_id_key | UNIQUE | `UNIQUE (feed_item_id, salesperson_id)` |  |  | sim |
| feed_reactions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| feed_reactions_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| feed_reactions_feed_item_id_salesperson_id_key | btree | feed_item_id, salesperson_id | sim | sim |  | `CREATE UNIQUE INDEX feed_reactions_feed_item_id_salesperson_id_key ON public.feed_reactions USING btree (feed_item_id, salesperson_id)` |
| feed_reactions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX feed_reactions_pkey ON public.feed_reactions USING btree (id)` |
| idx_champ_feed_reactions_salesperson_id | btree | salesperson_id | não | sim |  | `CREATE INDEX idx_champ_feed_reactions_salesperson_id ON public.feed_reactions USING btree (salesperson_id)` |
| idx_feed_reactions_feed_item_id | btree | feed_item_id | não | sim |  | `CREATE INDEX idx_feed_reactions_feed_item_id ON public.feed_reactions USING btree (feed_item_id)` |


## Policies (RLS)

### `Authenticated can delete own reactions`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(salesperson_id = get_current_salesperson_id())` |
| WITH CHECK |  |

### `Authenticated can read feed_reactions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.uid() IS NOT NULL)` |
| WITH CHECK |  |

### `Users can insert own feed_reactions`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(salesperson_id = get_current_salesperson_id())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_badges_reacao | AFTER | INSERT | ROW | enabled | private.trg_badges_reacao |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
