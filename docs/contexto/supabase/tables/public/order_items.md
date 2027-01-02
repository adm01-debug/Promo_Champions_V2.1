# public.order_items

> Tabela public.order_items. Estrutura registrada no catálogo do PostgreSQL: id uuid NOT NULL DEFAULT gen_random_uuid(), order_id uuid NOT NULL, product_name text NOT NULL, quantity integer NOT NULL DEFAULT 1, unit_price numeric(12,2) NOT NULL DEFAULT 0, created_at timestamp with time zone NOT NULL DEFAULT now(). Relacionamentos FK: order_id → public.orders(id).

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.order_items. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `order_id` | `uuid` | não |  |  | Coluna order_id da tabela public.order_items. Tipo PostgreSQL: uuid. Não aceita NULL. Referência FK: public.orders(id). |
| 3 | `product_name` | `text` | não |  |  | Coluna product_name da tabela public.order_items. Tipo PostgreSQL: text. Não aceita NULL. |
| 4 | `quantity` | `integer` | não | `1` |  | Coluna quantity da tabela public.order_items. Tipo PostgreSQL: integer. Não aceita NULL. Valor padrão: 1. |
| 5 | `unit_price` | `numeric(12,2)` | não | `0` |  | Coluna unit_price da tabela public.order_items. Tipo PostgreSQL: numeric(12,2). Não aceita NULL. Valor padrão: 0. |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  | Coluna created_at da tabela public.order_items. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |
| 7 | `sku` | `text` | sim |  |  | SKU do Promo Gifts V4 do item vendido, copiado de quote_items.sku. Viaja ao Supply como payload.produto_sku. |
| 8 | `color_name` | `text` | sim |  |  |  |
| 9 | `tecnica` | `text` | sim |  |  | Tecnicas do orcamento em pares com o local: "Laser @ Peito + Silk @ Costas". |
| 10 | `local_aplicacao` | `text` | sim |  |  | Locais distintos do orcamento: "Costas + Peito". |
| 11 | `quantidade_personalizada` | `integer` | sim |  |  | Pecas personalizadas (a quantidade do item), nao a soma das gravacoes. |
| 12 | `personalizacao` | `jsonb` | sim |  |  | Snapshot do orcamento. Quando o item nao casa, guarda os candidatos (lista). |
| 13 | `gifts_item_id` | `uuid` | sim |  |  |  |
| 14 | `total_price` | `numeric` | sim |  |  |  |
| 15 | `gifts_produto_id` | `text` | sim |  |  | Produto no Gifts, dono do cadastro. Copiado do item do orcamento. |
| 16 | `gifts_variante_id` | `text` | sim |  |  | Variante do produto no Gifts. |
| 17 | `tamanho` | `text` | sim |  |  | Tamanho vendido, como veio do Gifts. |
| 18 | `ncm` | `text` | sim |  |  | NCM do produto, como veio do Gifts. |
| 19 | `fornecimento` | `text` | sim |  |  | liso: Compras compra ja. fabricado: espera a O.S. fechada. Vem do Gifts ou o vendedor informa. |
| 20 | `eh_frete` | `boolean` | não | `false` |  | Linha de frete do orcamento do Gifts (gifts_tipo = frete): soma em valor_frete e nao vai como produto. |
| 21 | `gravacao_externa` | `boolean` | sim |  |  | true = vem gravado do fornecedor; false = nada vem gravado; vazio = parte de cada um (ver personalizacao) ou nao informado. |
| 22 | `gravacao_definida_por` | `uuid` | sim |  |  | Quem definiu na tela. Vazio = veio do orcamento. |
| 23 | `gravacao_definida_em` | `timestamp with time zone` | sim |  |  |  |
| 24 | `cortesia` | `boolean` | não | `false` |  | Brinde dado de graca de proposito. Vem do orcamento. |
| 25 | `pessoas` | `jsonb` | sim |  |  | Nomes do kit personalizado deste item: [{"nome","modelo","tamanho"}]. Vazio quando o item nao tem lista. |
| 26 | `grade_tamanhos` | `text` | sim |  |  | Grade de tamanhos combinada com o cliente para este item (ex.: P, M, G ou "8 ao 12 anos"). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| order_items_fornecimento_check | CHECK | `CHECK (fornecimento = ANY (ARRAY['liso'::text, 'fabricado'::text]))` |  |  | sim |
| order_items_gravacao_definida_por_fkey | FOREIGN KEY | `FOREIGN KEY (gravacao_definida_por) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| order_items_order_id_fkey | FOREIGN KEY | `FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| order_items_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.devolucao_item | devolucao_item_order_item_id_fkey | order_item_id | RESTRICT |
| public.pedido_fato | pedido_fato_order_item_id_fkey | order_item_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_order_items_order | btree | order_id | não | sim |  | `CREATE INDEX idx_order_items_order ON public.order_items USING btree (order_id)` |
| order_items_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX order_items_pkey ON public.order_items USING btree (id)` |


## Policies (RLS)

### `Admins and managers manage order_items`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_manager(auth.uid())` |
| WITH CHECK | `is_admin_or_manager(auth.uid())` |

### `Users insert own order items`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | public |
| USING |  |
| WITH CHECK | `(EXISTS ( SELECT 1    FROM orders o   WHERE ((o.id = order_items.order_id) AND (o.user_id = auth.uid()))))` |

### `Users view own order items`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(EXISTS ( SELECT 1    FROM orders o   WHERE ((o.id = order_items.order_id) AND ((o.user_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)))))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_order_items_guarda_formalizado | BEFORE | INSERT OR DELETE OR UPDATE | ROW | enabled | private.tg_order_items_guarda_formalizado |
| trg_order_items_linha_do_gifts | BEFORE | INSERT | ROW | enabled | private.tg_order_items_linha_do_gifts |
| trg_order_items_personalizacao_gifts | BEFORE | INSERT OR UPDATE | ROW | enabled | public.tg_order_items_personalizacao_gifts |
| trg_order_items_quem_grava | BEFORE | INSERT OR UPDATE | ROW | enabled | private.tg_order_items_quem_grava |
| trg_order_items_setores | BEFORE | INSERT | ROW | enabled | private.tg_order_items_setores |
| trg_order_items_sku_gifts | BEFORE | INSERT | ROW | enabled | public.tg_order_items_sku_gifts |
| trg_order_items_valor | BEFORE | INSERT OR UPDATE | ROW | enabled | private.tg_order_items_valor |
| trg_supply_enqueue_from_order_item | AFTER | INSERT | ROW | enabled | public.tg_supply_enqueue_from_order_item |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
