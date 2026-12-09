# public.prize_wheel_prizes

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `label` | `text` | não |  |  |  |
| 3 | `prize_type` | `text` | não |  |  |  |
| 4 | `prize_value` | `integer` | não |  |  |  |
| 5 | `color` | `text` | não | `'#3B82F6'::text` |  |  |
| 6 | `probability` | `integer` | não | `10` |  |  |
| 7 | `is_active` | `boolean` | não | `true` |  |  |
| 8 | `sort_order` | `integer` | não | `0` |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| prize_wheel_prizes_color_check | CHECK | `CHECK (color ~ '^#[0-9a-fA-F]{6}$'::text)` |  |  | sim |
| prize_wheel_prizes_label_check | CHECK | `CHECK (char_length(btrim(label)) >= 1 AND char_length(btrim(label)) <= 40)` |  |  | sim |
| prize_wheel_prizes_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| prize_wheel_prizes_prize_type_check | CHECK | `CHECK (prize_type = ANY (ARRAY['xp'::text, 'power_up'::text, 'badge'::text]))` |  |  | sim |
| prize_wheel_prizes_probability_check | CHECK | `CHECK (probability >= 0 AND probability <= 100)` |  |  | sim |
| prize_wheel_prizes_value_range | CHECK | `CHECK (prize_type = 'xp'::text AND prize_value >= 1 AND prize_value <= 5000 OR prize_type = 'power_up'::text AND prize_value >= 2 AND prize_value <= 5 OR prize_type = 'badge'::text AND prize_value = 1)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_prize_wheel_prizes_ativos | btree | sort_order, created_at, id | não | sim | `is_active` | `CREATE INDEX idx_prize_wheel_prizes_ativos ON public.prize_wheel_prizes USING btree (sort_order, created_at, id) WHERE is_active` |
| prize_wheel_prizes_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX prize_wheel_prizes_pkey ON public.prize_wheel_prizes USING btree (id)` |


## Policies (RLS)

### `Admin gerencia premios da roleta`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `Autenticado le premios da roleta`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| update_prize_wheel_prizes_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
