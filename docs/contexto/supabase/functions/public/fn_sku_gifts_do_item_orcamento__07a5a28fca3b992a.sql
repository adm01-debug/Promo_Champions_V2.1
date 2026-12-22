CREATE OR REPLACE FUNCTION public.fn_sku_gifts_do_item_orcamento(p_quote_id uuid, p_product_id uuid, p_product_name text, p_quantity integer)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
