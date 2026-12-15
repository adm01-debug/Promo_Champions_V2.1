CREATE OR REPLACE FUNCTION public.bi_compras_por_fornecedor(p_limit integer DEFAULT 10)
 RETURNS TABLE(fornecedor text, receita numeric, produtos bigint, itens bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH por_pedido AS (
    SELECT
      so.id,
      so.supplier_id,
      COALESCE(so.total_amount, 0) AS total_amount,
      count(DISTINCT soi.product_id) AS produtos,
      COALESCE(sum(soi.quantity), 0) AS itens
    FROM public.supplier_orders so
    LEFT JOIN public.supplier_order_items soi ON soi.order_id = so.id
    GROUP BY so.id, so.supplier_id, so.total_amount
  )
  SELECT
    COALESCE(sup.name, 'Sem fornecedor') AS fornecedor,
    sum(pp.total_amount) AS receita,
    sum(pp.produtos) AS produtos,
    sum(pp.itens) AS itens
  FROM por_pedido pp
  LEFT JOIN public.suppliers sup ON sup.id = pp.supplier_id
  GROUP BY COALESCE(sup.name, 'Sem fornecedor')
  ORDER BY receita DESC
  LIMIT p_limit
$function$
