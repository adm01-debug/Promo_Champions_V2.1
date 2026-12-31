CREATE OR REPLACE FUNCTION public.bi_vendas_por_status(p_salesperson_ids uuid[] DEFAULT NULL::uuid[], p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone, p_ate timestamp with time zone DEFAULT NULL::timestamp with time zone, p_statuses text[] DEFAULT NULL::text[])
 RETURNS TABLE(vendedor_id uuid, status text, deals bigint, valor numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT s.salesperson_id AS vendedor_id,
         s.status,
         count(*)::bigint AS deals,
         coalesce(sum(s.amount), 0)::numeric AS valor
    FROM public.sales s
   WHERE s.created_at >= coalesce(p_desde, '-infinity'::timestamptz)
     AND s.created_at <= coalesce(p_ate,   'infinity'::timestamptz)
     AND (p_salesperson_ids IS NULL OR s.salesperson_id = ANY (p_salesperson_ids))
     AND (p_statuses        IS NULL OR s.status           = ANY (p_statuses))
     AND NOT s.eh_teste
   GROUP BY s.salesperson_id, s.status;
$function$
