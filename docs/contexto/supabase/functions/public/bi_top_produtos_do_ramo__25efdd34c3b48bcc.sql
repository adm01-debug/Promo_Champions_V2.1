CREATE OR REPLACE FUNCTION public.bi_top_produtos_do_ramo(p_ramo text, p_cliente uuid DEFAULT NULL::uuid, p_days integer DEFAULT 90, p_limit integer DEFAULT 5)
 RETURNS TABLE(product_id uuid, product_name text, total_sales bigint, growth_rate numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT t.product_id, t.product_name, t.total_sales, t.growth_rate
  FROM public.get_industry_top_products(
    ARRAY(
      SELECT c.id
      FROM public.clients c
      WHERE c.ramo_atividade = p_ramo
        AND c.deleted_at IS NULL
        AND (p_cliente IS NULL OR c.id <> p_cliente)
    ),
    p_days,
    p_limit
  ) t
$function$
