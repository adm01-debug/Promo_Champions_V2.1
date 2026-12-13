-- SKU do Promo Gifts no item do orcamento, no item do pedido e no supply_outbox.
-- types-drift: pre-migration (types.ts ja traz quote_items.sku e order_items.sku)
--
-- Causa (corrente pedido -> compra -> lote previsto no Estoki):
--   * O Gifts manda o SKU de cada item do orcamento (`product_sku`,
--     quote-sync-promo-champions) e o Champions so guarda isso no JSON bruto
--     `quotes.items`. `sync_quote_from_webhook` grava `quote_items` sem SKU, e
--     o `product_id` dele casa `products.id` do Champions com o id do produto
--     no Gifts (ids diferentes: receive-catalog-sync cria o produto pelo sku,
--     com id proprio), entao quase nunca acha o produto.
--   * `fn_convert_quote_to_sale` e `convert_quote_to_order` copiam para
--     `order_items` so nome, quantidade e preco. O item do pedido nasce sem SKU
--     e o `supply_outbox` (`pedido.criado`) chega ao Supply sem SKU. No fim, o
--     Estoki recusa o `compra.emitida` com "sem SKU do produto".
--
-- Regra do ecossistema: o catalogo (SKU e variante) e do Promo_Gifts_V4; os
-- outros sistemas guardam o SKU do Gifts. Aqui nao se inventa SKU.
--
-- O que muda:
--   1. `quote_items.sku` e `order_items.sku` (texto, SKU do Gifts, null = nao
--      se sabe).
--   2. BEFORE INSERT em `quote_items`: preenche `sku` com o `product_sku` do
--      item igual (mesmo nome e quantidade) em `quotes.items`; sem ele, com o
--      `products.sku` do produto ligado. Se dois itens iguais trouxerem SKUs
--      diferentes, fica null: SKU errado e pior que SKU nenhum.
--   3. BEFORE INSERT em `order_items`: preenche `sku` com o do `quote_items`
--      do orcamento do pedido (`orders.quote_id`), mesmo nome, quantidade e
--      preco (o que as duas conversoes copiam). Mesma regra de ambiguidade.
--   4. BEFORE INSERT em `supply_outbox`: poe `produto_sku` no payload, a chave
--      que o `receive-os-sync` do Supply ja le (mapping.ts) e que o Estoki
--      aceita.
--   5. Preenche os itens que ja existem com a mesma regra (so onde sku e null).
--
-- Por que gatilho e nao reescrever as funcoes: `sync_quote_from_webhook`,
-- `tg_supply_enqueue_from_order_item` e `aplicar_decisao_credito` estao sendo
-- reescritas em PRs abertas (#1383, #1388). Reescrever aqui faria a ultima
-- migration aplicada apagar a mudanca da outra. Os gatilhos valem para
-- qualquer versao delas e para os dois caminhos de conversao.
--
-- Idempotente (ADD COLUMN IF NOT EXISTS, CREATE OR REPLACE, DROP TRIGGER IF
-- EXISTS, UPDATE so onde sku e null). Reversao: DROP TRIGGER dos 3 gatilhos;
-- as colunas podem ficar.

-- 1. Colunas ------------------------------------------------------------------
ALTER TABLE public.quote_items ADD COLUMN IF NOT EXISTS sku text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS sku text;

COMMENT ON COLUMN public.quote_items.sku IS
  'SKU do Promo Gifts V4 (produto ou variante), vindo de quotes.items[].product_sku ou de products.sku. Null = nao se sabe.';
COMMENT ON COLUMN public.order_items.sku IS
  'SKU do Promo Gifts V4 do item vendido, copiado de quote_items.sku. Viaja ao Supply como payload.produto_sku.';

-- 2. Regras de casamento (usadas pelos gatilhos e pelo preenchimento) ---------
CREATE OR REPLACE FUNCTION public.fn_sku_gifts_do_item_orcamento(
  p_quote_id uuid,
  p_product_id uuid,
  p_product_name text,
  p_quantity integer
)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_skus     text[];
  v_sem_sku  integer;
  v_sku      text;
BEGIN
  SELECT array_agg(DISTINCT NULLIF(btrim(it.item ->> 'product_sku'), ''))
           FILTER (WHERE NULLIF(btrim(it.item ->> 'product_sku'), '') IS NOT NULL),
         count(*) FILTER (WHERE NULLIF(btrim(it.item ->> 'product_sku'), '') IS NULL)
    INTO v_skus, v_sem_sku
    FROM public.quotes q
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]'::jsonb END
    ) AS it(item)
   WHERE q.id = p_quote_id
     AND it.item ->> 'product_name' = p_product_name
     AND (it.item ->> 'quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$'
     AND ROUND((it.item ->> 'quantity')::numeric)::int = p_quantity;

  -- Itens iguais com SKUs diferentes (ou um com e outro sem): nao chuta.
  IF cardinality(v_skus) > 1 OR (cardinality(v_skus) = 1 AND v_sem_sku > 0) THEN
    RETURN NULL;
  END IF;
  IF cardinality(v_skus) = 1 THEN
    RETURN left(v_skus[1], 120);
  END IF;

  IF p_product_id IS NOT NULL THEN
    SELECT NULLIF(btrim(p.sku), '') INTO v_sku FROM public.products p WHERE p.id = p_product_id;
  END IF;
  RETURN left(v_sku, 120);
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_sku_gifts_do_item_pedido(
  p_order_id uuid,
  p_product_name text,
  p_quantity integer,
  p_unit_price numeric
)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE WHEN count(DISTINCT qi.sku) = 1
                   AND count(*) FILTER (WHERE qi.sku IS NULL) = 0
              THEN min(qi.sku) END
    FROM public.orders o
    JOIN public.quote_items qi ON qi.quote_id = o.quote_id
   WHERE o.id = p_order_id
     AND qi.product_name = p_product_name
     AND qi.quantity = p_quantity
     AND qi.unit_price = p_unit_price;
$$;

REVOKE ALL ON FUNCTION public.fn_sku_gifts_do_item_orcamento(uuid, uuid, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_sku_gifts_do_item_pedido(uuid, text, integer, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_sku_gifts_do_item_orcamento(uuid, uuid, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_sku_gifts_do_item_pedido(uuid, text, integer, numeric) TO service_role;

-- 3. Gatilhos -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.tg_quote_items_sku_gifts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NULLIF(btrim(NEW.sku), '') IS NULL THEN
    NEW.sku := public.fn_sku_gifts_do_item_orcamento(NEW.quote_id, NEW.product_id, NEW.product_name, NEW.quantity);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.tg_order_items_sku_gifts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NULLIF(btrim(NEW.sku), '') IS NULL THEN
    NEW.sku := public.fn_sku_gifts_do_item_pedido(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.tg_supply_outbox_produto_sku()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sku text;
BEGIN
  IF NEW.order_item_id IS NOT NULL
     AND NULLIF(btrim(COALESCE(NEW.payload ->> 'produto_sku', '')), '') IS NULL THEN
    SELECT NULLIF(btrim(i.sku), '') INTO v_sku FROM public.order_items i WHERE i.id = NEW.order_item_id;
    IF v_sku IS NOT NULL THEN
      NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || jsonb_build_object('produto_sku', v_sku);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.tg_quote_items_sku_gifts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_order_items_sku_gifts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_supply_outbox_produto_sku() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_quote_items_sku_gifts ON public.quote_items;
CREATE TRIGGER trg_quote_items_sku_gifts
  BEFORE INSERT ON public.quote_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_quote_items_sku_gifts();

DROP TRIGGER IF EXISTS trg_order_items_sku_gifts ON public.order_items;
CREATE TRIGGER trg_order_items_sku_gifts
  BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_order_items_sku_gifts();

DROP TRIGGER IF EXISTS trg_supply_outbox_produto_sku ON public.supply_outbox;
CREATE TRIGGER trg_supply_outbox_produto_sku
  BEFORE INSERT ON public.supply_outbox
  FOR EACH ROW EXECUTE FUNCTION public.tg_supply_outbox_produto_sku();

-- 4. Itens que ja existem (so onde sku e null) --------------------------------
UPDATE public.quote_items qi
   SET sku = public.fn_sku_gifts_do_item_orcamento(qi.quote_id, qi.product_id, qi.product_name, qi.quantity)
 WHERE qi.sku IS NULL;

UPDATE public.order_items oi
   SET sku = public.fn_sku_gifts_do_item_pedido(oi.order_id, oi.product_name, oi.quantity, oi.unit_price)
 WHERE oi.sku IS NULL;

-- 5. Prova --------------------------------------------------------------------
DO $prova$
BEGIN
  IF (SELECT count(*) FROM information_schema.columns
       WHERE table_schema = 'public' AND column_name = 'sku'
         AND table_name IN ('quote_items', 'order_items')) <> 2 THEN
    RAISE EXCEPTION 'sku gifts: coluna sku ausente em quote_items/order_items';
  END IF;
  IF (SELECT count(*) FROM pg_trigger
       WHERE NOT tgisinternal
         AND tgname IN ('trg_quote_items_sku_gifts', 'trg_order_items_sku_gifts', 'trg_supply_outbox_produto_sku')) <> 3 THEN
    RAISE EXCEPTION 'sku gifts: gatilhos ausentes';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
              WHERE n.nspname = 'public'
                AND p.proname IN ('fn_sku_gifts_do_item_orcamento', 'fn_sku_gifts_do_item_pedido',
                                  'tg_quote_items_sku_gifts', 'tg_order_items_sku_gifts', 'tg_supply_outbox_produto_sku')
                AND (has_function_privilege('authenticated', p.oid, 'EXECUTE')
                     OR has_function_privilege('anon', p.oid, 'EXECUTE')
                     OR NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%'))) THEN
    RAISE EXCEPTION 'sku gifts: funcao executavel por cliente ou sem search_path';
  END IF;
  RAISE NOTICE 'sku gifts: colunas, gatilhos e preenchimento aplicados.';
END $prova$;
