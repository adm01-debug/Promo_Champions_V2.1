# public.available_spins

> Saldo de giros da roleta de premios. Leitura: o proprio vendedor e admin/gestor. Escrita: SOMENTE pelas funcoes SECURITY DEFINER spin_prize_wheel, maintain_sales_streaks e auto_victory_post. A policy ALL "Own spins manage" foi removida em 20261202150000 porque tinha WITH CHECK nulo e deixava o vendedor gravar o proprio saldo.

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.available_spins. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `salesperson_id` | `uuid` | não |  |  | Coluna salesperson_id da tabela public.available_spins. Tipo PostgreSQL: uuid. Não aceita NULL. Referência FK: public.salespeople(id). |
| 3 | `spins_count` | `integer` | não | `0` |  | Coluna spins_count da tabela public.available_spins. Tipo PostgreSQL: integer. Não aceita NULL. Valor padrão: 0. |
| 4 | `updated_at` | `timestamp with time zone` | não | `now()` |  | Coluna updated_at da tabela public.available_spins. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| available_spins_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| available_spins_salesperson_id_fkey | FOREIGN KEY | `FOREIGN KEY (salesperson_id) REFERENCES salespeople(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| available_spins_salesperson_id_key | UNIQUE | `UNIQUE (salesperson_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| available_spins_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX available_spins_pkey ON public.available_spins USING btree (id)` |
| available_spins_salesperson_id_key | btree | salesperson_id | sim | sim |  | `CREATE UNIQUE INDEX available_spins_salesperson_id_key ON public.available_spins USING btree (salesperson_id)` |


## Policies (RLS)

### `Users can view own or admin can view all spins`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((salesperson_id IN ( SELECT salespeople.id    FROM salespeople   WHERE (salespeople.auth_user_id = auth.uid()))) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| set_updated_at | BEFORE | UPDATE | ROW | enabled | public.handle_updated_at |


## Grants

| role | privilégios |
|---|---|
| anon | REFERENCES, SELECT, TRIGGER |
| authenticated | REFERENCES, SELECT, TRIGGER |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
