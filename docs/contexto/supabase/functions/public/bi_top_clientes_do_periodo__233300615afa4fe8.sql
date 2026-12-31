CREATE OR REPLACE FUNCTION public.bi_top_clientes_do_periodo(p_desde timestamp with time zone, p_ate timestamp with time zone, p_limit integer DEFAULT 10)
 RETURNS TABLE(tipo text, rotulo text, empresa text, receita numeric, pedidos bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH ganhas AS (
    SELECT
      s.client_name,
      s.amount,
      lower(s.client_name) AS nome_normalizado
    FROM public.sales s
    WHERE s.status IN ('completed', 'won', 'closed')
      AND s.created_at >= p_desde
      AND s.created_at <= p_ate
      AND s.client_name IS NOT NULL
      AND NOT s.eh_teste
  ),
  por_cliente AS (
    SELECT
      g.client_name AS rotulo,
      max(NULLIF(c.company, '')) AS empresa,
      sum(COALESCE(g.amount, 0)) AS receita,
      count(*) AS pedidos
    FROM ganhas g
    LEFT JOIN public.clients c ON lower(c.name) = g.nome_normalizado
    GROUP BY g.client_name
  ),
  por_empresa AS (
    SELECT
      COALESCE(max(NULLIF(c.company, '')), 'Sem empresa') AS rotulo,
      NULL::text AS empresa,
      sum(COALESCE(g.amount, 0)) AS receita,
      count(*) AS pedidos
    FROM ganhas g
    LEFT JOIN public.clients c ON lower(c.name) = g.nome_normalizado
    GROUP BY COALESCE(NULLIF(c.company, ''), 'Sem empresa')
  ),
  por_cliente_limitado AS (
    SELECT * FROM por_cliente ORDER BY receita DESC LIMIT p_limit
  ),
  por_empresa_limitado AS (
    SELECT * FROM por_empresa ORDER BY receita DESC LIMIT p_limit
  )
  SELECT 'cliente'::text, pc.rotulo, pc.empresa, pc.receita, pc.pedidos
    FROM por_cliente_limitado pc
  UNION ALL
  SELECT 'empresa'::text, pe.rotulo, pe.empresa, pe.receita, pe.pedidos
    FROM por_empresa_limitado pe
$function$
