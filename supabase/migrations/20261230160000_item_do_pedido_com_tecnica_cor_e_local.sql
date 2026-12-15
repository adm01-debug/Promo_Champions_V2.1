-- Item do pedido completo: tecnica, cor, local e quantidade personalizada (TAREFA 179 [2]).
-- types-drift: pre-migration (types.ts ja declara as colunas novas; sobra nenhuma).
--
-- Causa (medida em producao em 2026-12-17):
--   * `quote-sync-promo-champions`/`sync_quote_from_webhook` guardam o orcamento
--     como veio do Promo Gifts: `quotes.items` traz, por item, `color_name`,
--     `product_sku`, `gifts_item_id` e `personalizations[]` com
--     `technique_name`, `location_name`, `colors_count`, `positions_count` e
--     `personalized_quantity`.
--   * `quote_items` e `order_items` so recebem nome, quantidade e preco (o SKU
--     entrou em `20261219730000_sku_gifts_no_item_do_pedido.sql`). A tecnica,
--     a cor e o local de aplicacao ficam presos no JSON bruto.
--   * `tg_supply_enqueue_from_order_item` monta o `pedido.criado` para o Supply
--     com `produto`, `quantidade` e `empresa` apenas. A OS chega a producao sem
--     saber o que gravar, em que cor e em que local -- o Estoki ja recusava
--     "sem SKU do produto"; sem tecnica/local/cor nao ha como emitir o lote.
--
-- Regra do ecossistema: catalogo, cor e tecnica sao do Promo_Gifts_V4. Aqui nao
-- se inventa tecnica nem cor: copia-se o que o orcamento trouxe. Quando dois
-- itens iguais (mesmo nome, quantidade e preco) trazem personalizacoes
-- diferentes, nao se chuta -- os campos ficam null e o snapshot completo vai
-- inteiro em `personalizacao` para conferencia humana.
--
-- O que muda:
--   1. `order_items` ganha `color_name`, `tecnica`, `local_aplicacao`,
--      `quantidade_personalizada`, `personalizacao` (jsonb, snapshot integral),
--      `gifts_item_id` (item do Gifts de origem) e `total_price` (subtotal do item).
--   2. `tg_order_items_personalizacao_gifts` (BEFORE INSERT em `order_items`):
--      preenche os campos acima a partir do item igual em `quotes.items` do
--      orcamento do pedido. Tecnica e local com mais de uma aplicacao viram
--      "A + B" (ordem alfabetica); quantidade personalizada e a soma.
--   3. `tg_supply_outbox_personalizacao` (BEFORE INSERT em `supply_outbox`):
--      poe `tecnica`, `cor`, `local` e `quantidade_personalizada` no payload do
--      `pedido.criado`, para a OS do Supply nascer completa. Chaves so entram
--      quando o dado existe (payload de quem nao tem nada fica igual).
--   4. Preenche o que ja existe: itens de pedido com `color_name` null, e
--      payloads ainda na fila (`pending`/`processing`) sem `tecnica`.
--
-- Idempotente (ADD COLUMN IF NOT EXISTS, CREATE OR REPLACE, DROP TRIGGER IF
-- EXISTS, UPDATE so onde o campo esta null). Reversao: DROP dos 2 gatilhos; as
-- colunas e o que ja foi preenchido podem ficar (nao atrapalham nada).

-- 1. Colunas ------------------------------------------------------------------
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS color_name text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS tecnica text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS local_aplicacao text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS quantidade_personalizada integer;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS personalizacao jsonb;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS gifts_item_id uuid;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS total_price numeric;

COMMENT ON COLUMN public.order_items.color_name IS
  'Cor escolhida no orcamento (quotes.items[].color_name, vinda do Gifts). Null = nao se sabe.';
COMMENT ON COLUMN public.order_items.tecnica IS
  'Tecnica de personalizacao (quotes.items[].personalizations[].technique_name). Mais de uma aplicacao: "A + B" em ordem alfabetica.';
COMMENT ON COLUMN public.order_items.local_aplicacao IS
  'Local de aplicacao (quotes.items[].personalizations[].location_name). Mais de um: "A + B" em ordem alfabetica.';
COMMENT ON COLUMN public.order_items.quantidade_personalizada IS
  'Soma de personalized_quantity das personalizacoes do item. Null = nao se sabe.';
COMMENT ON COLUMN public.order_items.personalizacao IS
  'Snapshot integral de quotes.items[].personalizations (tecnica, local, cores, posicoes, quantidade). Prova do que foi vendido.';
COMMENT ON COLUMN public.order_items.gifts_item_id IS
  'Id do item no Promo Gifts (quotes.items[].gifts_item_id), para rastrear a peca ate a origem.';
COMMENT ON COLUMN public.order_items.total_price IS
  'Subtotal do item no orcamento (quotes.items[].subtotal).';

-- 2. Casamento com o item igual do orcamento ----------------------------------
CREATE OR REPLACE FUNCTION public.fn_personalizacao_do_item_pedido(
  p_order_id uuid,
  p_product_name text,
  p_quantity integer,
  p_unit_price numeric
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  -- Devolve o item do orcamento que casa nome + quantidade + preco. Se houver
  -- mais de um item igual com conteudos diferentes, devolve null: tecnica ou
  -- cor errada e pior que nenhuma.
  WITH candidatos AS (
    SELECT it.item
      FROM public.orders o
      JOIN public.quotes q ON q.id = o.quote_id
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]'::jsonb END
      ) AS it(item)
     WHERE o.id = p_order_id
       AND p_product_name IS NOT NULL
       AND it.item ->> 'product_name' = p_product_name
       AND (it.item ->> 'quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$'
       AND ROUND((it.item ->> 'quantity')::numeric)::int = p_quantity
       AND (
         p_unit_price IS NULL
         OR (it.item ->> 'unit_price') IS NULL
         OR abs((it.item ->> 'unit_price')::numeric - p_unit_price) < 0.005
       )
  )
  SELECT CASE WHEN count(DISTINCT item::text) = 1 THEN min(item::text)::jsonb END
    FROM candidatos;
$$;

REVOKE ALL ON FUNCTION public.fn_personalizacao_do_item_pedido(uuid, text, integer, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_personalizacao_do_item_pedido(uuid, text, integer, numeric) TO service_role;

-- 3. Gatilhos -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.tg_order_items_personalizacao_gifts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_snap   jsonb;
  v_pers   jsonb;
  v_qtd    numeric;
BEGIN
  v_snap := public.fn_personalizacao_do_item_pedido(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price);
  IF v_snap IS NULL THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(NEW.color_name), '') IS NULL THEN
    NEW.color_name := NULLIF(btrim(v_snap ->> 'color_name'), '');
  END IF;

  IF NEW.gifts_item_id IS NULL AND (v_snap ->> 'gifts_item_id') ~ '^[0-9a-fA-F-]{36}$' THEN
    NEW.gifts_item_id := (v_snap ->> 'gifts_item_id')::uuid;
  END IF;

  IF NEW.total_price IS NULL AND (v_snap ->> 'subtotal') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    NEW.total_price := (v_snap ->> 'subtotal')::numeric;
  END IF;

  v_pers := CASE WHEN jsonb_typeof(v_snap -> 'personalizations') = 'array'
                 THEN v_snap -> 'personalizations' ELSE '[]'::jsonb END;

  IF NEW.personalizacao IS NULL AND jsonb_array_length(v_pers) > 0 THEN
    NEW.personalizacao := v_pers;
  END IF;

  IF NULLIF(btrim(NEW.tecnica), '') IS NULL THEN
    SELECT string_agg(DISTINCT NULLIF(btrim(p ->> 'technique_name'), ''), ' + ' ORDER BY NULLIF(btrim(p ->> 'technique_name'), ''))
      INTO NEW.tecnica
      FROM jsonb_array_elements(v_pers) AS p;
  END IF;

  IF NULLIF(btrim(NEW.local_aplicacao), '') IS NULL THEN
    SELECT string_agg(DISTINCT NULLIF(btrim(p ->> 'location_name'), ''), ' + ' ORDER BY NULLIF(btrim(p ->> 'location_name'), ''))
      INTO NEW.local_aplicacao
      FROM jsonb_array_elements(v_pers) AS p;
  END IF;

  IF NEW.quantidade_personalizada IS NULL THEN
    SELECT sum((p ->> 'personalized_quantity')::numeric)
      INTO v_qtd
      FROM jsonb_array_elements(v_pers) AS p
     WHERE (p ->> 'personalized_quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$';
    IF v_qtd IS NOT NULL THEN
      NEW.quantidade_personalizada := ROUND(v_qtd)::int;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.tg_supply_outbox_personalizacao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item public.order_items%ROWTYPE;
  v_novo jsonb := '{}'::jsonb;
BEGIN
  IF NEW.order_item_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_item FROM public.order_items WHERE id = NEW.order_item_id;
  IF v_item.id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(v_item.tecnica), '') IS NOT NULL
     AND NULLIF(btrim(COALESCE(NEW.payload ->> 'tecnica', '')), '') IS NULL THEN
    v_novo := v_novo || jsonb_build_object('tecnica', v_item.tecnica);
  END IF;

  IF NULLIF(btrim(v_item.color_name), '') IS NOT NULL
     AND NULLIF(btrim(COALESCE(NEW.payload ->> 'cor', '')), '') IS NULL THEN
    v_novo := v_novo || jsonb_build_object('cor', v_item.color_name);
  END IF;

  IF NULLIF(btrim(v_item.local_aplicacao), '') IS NOT NULL
     AND NULLIF(btrim(COALESCE(NEW.payload ->> 'local', '')), '') IS NULL THEN
    v_novo := v_novo || jsonb_build_object('local', v_item.local_aplicacao);
  END IF;

  IF v_item.quantidade_personalizada IS NOT NULL
     AND (NEW.payload ->> 'quantidade_personalizada') IS NULL THEN
    v_novo := v_novo || jsonb_build_object('quantidade_personalizada', v_item.quantidade_personalizada);
  END IF;

  IF v_novo <> '{}'::jsonb THEN
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || v_novo;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.tg_order_items_personalizacao_gifts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_supply_outbox_personalizacao() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_order_items_personalizacao_gifts ON public.order_items;
CREATE TRIGGER trg_order_items_personalizacao_gifts
  BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_order_items_personalizacao_gifts();

DROP TRIGGER IF EXISTS trg_supply_outbox_personalizacao ON public.supply_outbox;
CREATE TRIGGER trg_supply_outbox_personalizacao
  BEFORE INSERT ON public.supply_outbox
  FOR EACH ROW EXECUTE FUNCTION public.tg_supply_outbox_personalizacao();

-- 4. O que ja existe (so onde o campo esta null) ------------------------------
UPDATE public.order_items oi
   SET color_name              = COALESCE(oi.color_name,
                                         NULLIF(btrim(public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) ->> 'color_name'), '')),
       total_price             = COALESCE(oi.total_price,
                                  CASE WHEN (public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) ->> 'subtotal') ~ '^-?[0-9]+(\.[0-9]+)?$'
                                       THEN (public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) ->> 'subtotal')::numeric END),
       personalizacao          = COALESCE(oi.personalizacao,
                                  CASE WHEN jsonb_typeof(public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations') = 'array'
                                       THEN public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations' END),
       tecnica                 = COALESCE(NULLIF(btrim(oi.tecnica), ''),
                                  (SELECT string_agg(DISTINCT NULLIF(btrim(p ->> 'technique_name'), ''), ' + '
                                                     ORDER BY NULLIF(btrim(p ->> 'technique_name'), ''))
                                     FROM jsonb_array_elements(
                                       CASE WHEN jsonb_typeof(public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations') = 'array'
                                            THEN public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations'
                                            ELSE '[]'::jsonb END) AS p)),
       local_aplicacao         = COALESCE(NULLIF(btrim(oi.local_aplicacao), ''),
                                  (SELECT string_agg(DISTINCT NULLIF(btrim(p ->> 'location_name'), ''), ' + '
                                                     ORDER BY NULLIF(btrim(p ->> 'location_name'), ''))
                                     FROM jsonb_array_elements(
                                       CASE WHEN jsonb_typeof(public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations') = 'array'
                                            THEN public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations'
                                            ELSE '[]'::jsonb END) AS p)),
       quantidade_personalizada = COALESCE(oi.quantidade_personalizada,
                                  (SELECT ROUND(sum((p ->> 'personalized_quantity')::numeric))::int
                                     FROM jsonb_array_elements(
                                       CASE WHEN jsonb_typeof(public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations') = 'array'
                                            THEN public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) -> 'personalizations'
                                            ELSE '[]'::jsonb END) AS p
                                    WHERE (p ->> 'personalized_quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$'))
  FROM public.orders o
 WHERE o.id = oi.order_id
   AND public.fn_personalizacao_do_item_pedido(o.id, oi.product_name, oi.quantity, oi.unit_price) IS NOT NULL
   AND (oi.color_name IS NULL OR oi.tecnica IS NULL OR oi.local_aplicacao IS NULL
        OR oi.quantidade_personalizada IS NULL OR oi.personalizacao IS NULL);

UPDATE public.supply_outbox so
   SET payload = COALESCE(so.payload, '{}'::jsonb)
                 || CASE WHEN NULLIF(btrim(i.tecnica), '') IS NOT NULL THEN jsonb_build_object('tecnica', i.tecnica) ELSE '{}'::jsonb END
                 || CASE WHEN NULLIF(btrim(i.color_name), '') IS NOT NULL THEN jsonb_build_object('cor', i.color_name) ELSE '{}'::jsonb END
                 || CASE WHEN NULLIF(btrim(i.local_aplicacao), '') IS NOT NULL THEN jsonb_build_object('local', i.local_aplicacao) ELSE '{}'::jsonb END
                 || CASE WHEN i.quantidade_personalizada IS NOT NULL THEN jsonb_build_object('quantidade_personalizada', i.quantidade_personalizada) ELSE '{}'::jsonb END
  FROM public.order_items i
 WHERE i.id = so.order_item_id
   AND so.status IN ('pending', 'processing')
   AND (NULLIF(btrim(i.tecnica), '') IS NOT NULL OR NULLIF(btrim(i.color_name), '') IS NOT NULL
        OR NULLIF(btrim(i.local_aplicacao), '') IS NOT NULL OR i.quantidade_personalizada IS NOT NULL)
   AND (NULLIF(btrim(COALESCE(so.payload ->> 'tecnica', '')), '') IS NULL
        OR NULLIF(btrim(COALESCE(so.payload ->> 'cor', '')), '') IS NULL
        OR NULLIF(btrim(COALESCE(so.payload ->> 'local', '')), '') IS NULL
        OR (so.payload ->> 'quantidade_personalizada') IS NULL);

-- 5. Prova --------------------------------------------------------------------
DO $prova$
DECLARE
  v_faltando text;
BEGIN
  SELECT string_agg(c, ', ') INTO v_faltando
    FROM unnest(ARRAY['color_name','tecnica','local_aplicacao','quantidade_personalizada',
                     'personalizacao','gifts_item_id','total_price']) AS c
   WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns
                      WHERE table_schema = 'public' AND table_name = 'order_items'
                        AND column_name = c);
  IF v_faltando IS NOT NULL THEN
    RAISE EXCEPTION 'item completo: coluna(s) ausente(s) em order_items: %', v_faltando;
  END IF;

  IF (SELECT count(*) FROM pg_trigger
       WHERE NOT tgisinternal
         AND tgname IN ('trg_order_items_personalizacao_gifts', 'trg_supply_outbox_personalizacao')) <> 2 THEN
    RAISE EXCEPTION 'item completo: gatilhos ausentes';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
              WHERE n.nspname = 'public'
                AND p.proname IN ('fn_personalizacao_do_item_pedido',
                                  'tg_order_items_personalizacao_gifts', 'tg_supply_outbox_personalizacao')
                AND (has_function_privilege('authenticated', p.oid, 'EXECUTE')
                     OR has_function_privilege('anon', p.oid, 'EXECUTE')
                     OR NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%'))) THEN
    RAISE EXCEPTION 'item completo: funcao executavel por cliente ou sem search_path';
  END IF;

  RAISE NOTICE 'item completo: colunas, gatilhos e preenchimento aplicados.';
END $prova$;
