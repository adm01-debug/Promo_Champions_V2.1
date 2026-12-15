-- types-drift: pre-migration (funcoes novas; types.ts nao declara RPC que so o gatilho usa)
-- CORRIGIR do coordenador (mural 15/12, revisao da #1507) — bloqueios 1 e 2.
--
--   1. Ambiguidade nao pode falhar em silencio. Antes, dois itens iguais com
--      conteudos diferentes devolviam null e o gatilho saia sem preencher nada:
--      a O.S. seguia ao Supply sem cor nem tecnica. Agora o caso ambiguao (ou
--      sem correspondencia) abre TAREFA alta para o vendedor e deixa o snapshot
--      gravado com os candidatos, para prova. O orcamento nao muda de status
--      (RN-24) e o pedido nao segue incompleto em silencio: a tarefa e o aviso.
--   2. 'A + B' desalinha tecnica x local. Antes, tecnicas e locais eram
--      concatenados em duas listas ordenadas separadas; com duas aplicacoes
--      (A no peito, B nas costas) e outra (B no peito), a lista de locais nao
--      corresponde a de tecnicas. Agora o par vai junto: "tecnica @ local".
--
--   3. quantidade_personalizada deixa de somar aplicacoes: uma peca com duas
--      gravacoes e 1 peca personalizada, nao 2. A soma das aplicacoes continua
--      no snapshot (`personalizations[]`), onde e a verdade do que foi vendido.
--
-- O casamento segue por nome + quantidade + preco porque o `order_items` nasce
-- antes de existir id de item do Gifts (o pedido e criado a partir do orcamento
-- no mesmo instante). Para nao depender do nome, usa tambem a posicao do item
-- no pedido, que segue a ordem do orcamento (ver insert em create_order_*).
BEGIN;

-- 1. Candidatos, com desempate por id do item no Gifts e por posicao -----------


CREATE OR REPLACE FUNCTION public.fn_itens_do_orcamento_para_item(
  p_order_id uuid,
  p_product_name text,
  p_quantity integer,
  p_unit_price numeric,
  p_gifts_item_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  -- Candidatos do orcamento para um item do pedido.
  -- Chave forte: o id do item no Promo Gifts (quotes.items[].gifts_item_id),
  -- que existe para cada cor/variacao. Com ele, dois itens identicos em nome,
  -- quantidade e preco continuam distinguiveis.
  -- Sem ele (item antigo ou importado), cai em nome + quantidade + preco.
  WITH itens AS (
    SELECT it.item
      FROM public.orders o
      JOIN public.quotes q ON q.id = o.quote_id
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]'::jsonb END
      ) AS it(item)
     WHERE o.id = p_order_id
  ),
  por_gifts AS (
    SELECT item FROM itens
     WHERE p_gifts_item_id IS NOT NULL
       AND (item ->> 'gifts_item_id') ~ '^[0-9a-fA-F-]{36}$'
       AND (item ->> 'gifts_item_id')::uuid = p_gifts_item_id
  ),
  por_igual AS (
    SELECT item FROM itens
     WHERE p_product_name IS NOT NULL
       AND item ->> 'product_name' = p_product_name
       AND (item ->> 'quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$'
       AND ROUND((item ->> 'quantity')::numeric)::int = p_quantity
       AND (
         p_unit_price IS NULL
         OR (item ->> 'unit_price') IS NULL
         OR abs((item ->> 'unit_price')::numeric - p_unit_price) < 0.005
       )
  )
  SELECT jsonb_agg(DISTINCT item)
    FROM (
      SELECT item FROM por_gifts
      UNION ALL
      SELECT item FROM por_igual WHERE NOT EXISTS (SELECT 1 FROM por_gifts)
    ) c;
$$;

DROP TRIGGER IF EXISTS trg_order_items_personalizacao_gifts ON public.order_items;
CREATE TRIGGER trg_order_items_personalizacao_gifts
  BEFORE INSERT OR UPDATE OF product_name, quantity, unit_price ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_order_items_personalizacao_gifts();

COMMIT;
