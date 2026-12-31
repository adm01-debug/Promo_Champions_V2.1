-- Mesmo defeito da 20270391 (F0369), agora nas funcoes de BI.
--
-- Medido em producao em 31/12/2026: das 551 vendas ganhas, todas sao eh_teste
-- (R$ 3.738.842,84). As views da curva ABC ja foram corrigidas; ficaram de
-- fora cinco funcoes com chamador ativo:
--
--   bi_vendas_por_periodo          -> useSalesChartData
--   bi_vendas_ganhas_por_cliente   -> useSalesInsights, useCloserMetrics
--   bi_vendas_por_status           -> useSalespeople, useCloserMetrics
--   bi_top_clientes_do_periodo     -> useBITopClients
--   get_dashboard_kpis             -> useDashboardKPIs (filtra deal_status)
--
-- Todas liam public.sales sem o filtro. O filtro entra em cada uma; o resto do
-- corpo fica igual ao que esta em producao. Muda so DDL de funcao: nenhum dado
-- e tocado. Desfazer em
-- supabase/volta/20270396000000_bi_funcoes_sem_venda_de_teste.volta.sql.

CREATE OR REPLACE FUNCTION public.bi_vendas_por_periodo(p_desde timestamp with time zone)
RETURNS TABLE(dia date, semana date, mes date, receita numeric, vendas bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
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
$function$;

CREATE OR REPLACE FUNCTION public.bi_vendas_ganhas_por_cliente(
  p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_ate timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_statuses text[] DEFAULT ARRAY['completed'::text, 'won'::text, 'closed'::text])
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
$function$;

CREATE OR REPLACE FUNCTION public.bi_vendas_por_status(
  p_salesperson_ids uuid[] DEFAULT NULL::uuid[],
  p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_ate timestamp with time zone DEFAULT NULL::timestamp with time zone,
  p_statuses text[] DEFAULT NULL::text[])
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
$function$;

CREATE OR REPLACE FUNCTION public.bi_top_clientes_do_periodo(
  p_desde timestamp with time zone,
  p_ate timestamp with time zone,
  p_limit integer DEFAULT 10)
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
$function$;

CREATE OR REPLACE FUNCTION public.get_dashboard_kpis(start_date date, end_date date)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $function$
DECLARE
    result jsonb;
BEGIN
    -- Require an authenticated caller; RLS handles row visibility.
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
    END IF;

    WITH period_sales AS (
        SELECT amount, is_first_sale
        FROM public.sales
        WHERE created_at >= start_date::timestamp AT TIME ZONE 'UTC'
          AND created_at < (end_date + interval '1 day')::timestamp AT TIME ZONE 'UTC'
          AND deal_status = 'completed'
          AND NOT eh_teste
    ),
    period_metrics AS (
        SELECT new_clients, conversion_rate
        FROM public.daily_metrics
        WHERE date >= start_date
          AND date <= end_date
    )
    SELECT jsonb_build_object(
        'totalRevenue', COALESCE(SUM(amount), 0),
        'totalSales', COUNT(*),
        'firstSaleRevenue', COALESCE(SUM(CASE WHEN is_first_sale THEN amount ELSE 0 END), 0),
        'recurringRevenue', COALESCE(SUM(CASE WHEN NOT is_first_sale THEN amount ELSE 0 END), 0),
        'newClients', (SELECT COALESCE(SUM(new_clients), 0) FROM period_metrics),
        'conversionRate', (SELECT COALESCE(AVG(conversion_rate), 0) FROM period_metrics),
        'avgTicket', CASE WHEN COUNT(*) > 0 THEN COALESCE(SUM(amount), 0) / COUNT(*) ELSE 0 END
    ) INTO result
    FROM period_sales;

    RETURN result;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.bi_vendas_por_periodo(timestamp with time zone) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bi_vendas_ganhas_por_cliente(timestamp with time zone, timestamp with time zone, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bi_vendas_por_status(uuid[], timestamp with time zone, timestamp with time zone, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bi_top_clientes_do_periodo(timestamp with time zone, timestamp with time zone, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_kpis(date, date) TO authenticated;