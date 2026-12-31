CREATE OR REPLACE FUNCTION public.bi_vendas_ganhas_por_cliente(p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone, p_ate timestamp with time zone DEFAULT NULL::timestamp with time zone, p_statuses text[] DEFAULT ARRAY['completed'::text, 'won'::text, 'closed'::text])
 RETURNS TABLE(cliente text, vendedor_id uuid, compras bigint, valor numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT s.client_name AS cliente,
         s.salesperson_id AS vendedor_id,
         count(*)::bigint AS compras,
         coalesce(sum(s.amount), 0)::numeric AS valor
    FROM public.sales s
   WHERE s.closed_at >= coalesce(p_desde, '-infinity'::timestamptz)
     AND s.closed_at <= coalesce(p_ate,   'infinity'::timestamptz)
     AND s.status = ANY (p_statuses)
     AND s.client_name IS NOT NULL
     AND NOT s.eh_teste
   GROUP BY s.client_name, s.salesperson_id;
$function$
