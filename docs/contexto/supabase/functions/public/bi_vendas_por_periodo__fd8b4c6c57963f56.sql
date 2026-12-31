CREATE OR REPLACE FUNCTION public.bi_vendas_por_periodo(p_desde timestamp with time zone)
 RETURNS TABLE(dia date, semana date, mes date, receita numeric, vendas bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT
    s.created_at::date AS dia,
    date_trunc('week', s.created_at)::date AS semana,
    date_trunc('month', s.created_at)::date AS mes,
    sum(COALESCE(s.amount, 0)) AS receita,
    count(*) AS vendas
  FROM public.sales s
  WHERE s.status IN ('completed', 'won', 'closed')
    AND s.created_at >= p_desde
    AND NOT s.eh_teste
  GROUP BY 1, 2, 3
$function$
