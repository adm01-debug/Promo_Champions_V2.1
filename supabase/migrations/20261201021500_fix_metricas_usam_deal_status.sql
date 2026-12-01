-- Corrige as métricas do banco que filtram a venda ganha pela coluna crua
-- `sales.status` em vez da coluna normalizada `sales.deal_status`.
--
-- CAUSA
-- `sales.deal_status` é uma coluna GENERATED ALWAYS que normaliza o status cru:
--     completed | won | closed            -> 'completed'
--     lost | cancelled                    -> 'lost'
--     qualified / proposal / negotiation  -> idem
--     pending | lead | prospecting | open | in_progress -> 'pending'
--
-- Em produção, lançamento manual nunca foi usado: as 550 vendas ganhas estão
-- gravadas como `won` (464) e `closed` (86), e existem ZERO linhas com
-- `status = 'completed'`. Toda função que filtrava `status = 'completed'`
-- devolvia zero, e as que filtravam `status = 'won'` perdiam as 86 `closed`.
--
-- IMPACTO MEDIDO (em produção, antes desta migration):
--     SELECT sum(amount) FROM sales WHERE status = 'completed'              -> 0,00
--     SELECT sum(amount) FROM sales WHERE deal_status = 'completed'         -> 3.737.843,84
--
-- `get_dashboard_kpis` é consumida por `useDashboardKPIs`
-- (src/components/dashboard/KPIGrid.tsx:83 e
-- src/components/dashboard/widgets/ConversionRateWidget.tsx:13), ou seja, o
-- card principal de receita do dashboard mostrava R$ 0,00.
--
-- Todas as funções abaixo são de leitura (a única que escreve,
-- reconcile_forecast_accuracy, apenas grava o agregado corrigido), então a
-- mudança não altera nenhuma linha de negócio — só passa a enxergar o que já
-- estava lá. Nenhuma assinatura muda.

-- ============================================================================
-- 1. get_dashboard_kpis — receita, nº de vendas, ticket médio do dashboard
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_dashboard_kpis(start_date date, end_date date)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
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

REVOKE ALL ON FUNCTION public.get_dashboard_kpis(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_kpis(date, date) TO authenticated, service_role;

COMMENT ON FUNCTION public.get_dashboard_kpis(date, date) IS
'KPIs do dashboard. SECURITY INVOKER: respeita RLS de sales/daily_metrics. '
'Admins/managers veem o agregado global; vendedores veem apenas seus proprios dados. '
'Venda ganha e definida por deal_status = ''completed'' (cobre completed/won/closed). '
'newClients/conversionRate ficam 0 para roles sem acesso a daily_metrics (esperado).';

-- ============================================================================
-- 2. get_historical_benchmark — comparativo de receita período atual x anterior
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_historical_benchmark(
    p_salesperson_id uuid,
    p_start_date timestamp with time zone,
    p_end_date timestamp with time zone
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $function$
DECLARE
    current_period_revenue NUMERIC;
    previous_period_revenue NUMERIC;
    current_period_deals INTEGER;
    previous_period_deals INTEGER;
    days_diff INTEGER;
    p_prev_start TIMESTAMP WITH TIME ZONE;
    p_prev_end TIMESTAMP WITH TIME ZONE;
BEGIN
    days_diff := (p_end_date::date - p_start_date::date);
    p_prev_start := p_start_date - (days_diff || ' days')::INTERVAL;
    p_prev_end := p_start_date - INTERVAL '1 second';

    -- Current Period
    SELECT COALESCE(SUM(amount), 0), COUNT(*)
    INTO current_period_revenue, current_period_deals
    FROM public.sales
    WHERE (p_salesperson_id IS NULL OR salesperson_id = p_salesperson_id)
    AND created_at BETWEEN p_start_date AND p_end_date
    AND deal_status = 'completed';

    -- Previous Period
    SELECT COALESCE(SUM(amount), 0), COUNT(*)
    INTO previous_period_revenue, previous_period_deals
    FROM public.sales
    WHERE (p_salesperson_id IS NULL OR salesperson_id = p_salesperson_id)
    AND created_at BETWEEN p_prev_start AND p_prev_end
    AND deal_status = 'completed';

    RETURN jsonb_build_object(
        'current', jsonb_build_object('revenue', current_period_revenue, 'deals', current_period_deals),
        'previous', jsonb_build_object('revenue', previous_period_revenue, 'deals', previous_period_deals),
        'growth', jsonb_build_object(
            'revenue_pct', CASE WHEN previous_period_revenue = 0 THEN 100 ELSE ((current_period_revenue - previous_period_revenue) / previous_period_revenue * 100) END,
            'deals_pct', CASE WHEN previous_period_deals = 0 THEN 100 ELSE ((current_period_deals - previous_period_deals)::NUMERIC / previous_period_deals * 100) END
        )
    );
END;
$function$;

-- ============================================================================
-- 3. calculate_asset_efficiency — win rate e receita influenciada por material
--    Consumida por src/hooks/sales/useSalesEnablement.ts
-- ============================================================================
CREATE OR REPLACE FUNCTION public.calculate_asset_efficiency(_asset_id uuid)
RETURNS TABLE(
    total_views bigint,
    deals_influenced bigint,
    win_rate_influenced numeric,
    total_revenue_influenced numeric
)
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(DISTINCT l.id)::BIGINT as total_views,
        COUNT(DISTINCT s.id)::BIGINT as deals_influenced,
        CASE
            WHEN COUNT(DISTINCT l.deal_id) > 0
            THEN (COUNT(DISTINCT CASE WHEN s.deal_status = 'completed' THEN s.id END)::DECIMAL / COUNT(DISTINCT l.deal_id) * 100)
            ELSE 0
        END as win_rate_influenced,
        COALESCE(SUM(CASE WHEN s.deal_status = 'completed' THEN s.amount END), 0) as total_revenue_influenced
    FROM public.asset_usage_logs l
    LEFT JOIN public.sales s ON l.deal_id = s.id
    WHERE l.asset_id = _asset_id;
END;
$function$;

-- ============================================================================
-- 4. get_cadence_metrics — taxa de conversão das cadências
--    Consumida por src/hooks/cadences/useCadenceMetrics.ts
--    Atenção: prospect_cadences.status e cadence_tasks.status são status de
--    cadência/tarefa (active/paused/completed/cancelled/skipped), NÃO de venda:
--    só o filtro sobre `sales` muda.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_cadence_metrics(
    _cadence_id uuid DEFAULT NULL::uuid,
    _days integer DEFAULT 30
)
RETURNS TABLE(
    cadence_id uuid,
    cadence_name text,
    total_enrolled integer,
    active_count integer,
    paused_count integer,
    completed_count integer,
    cancelled_count integer,
    auto_paused_count integer,
    total_tasks integer,
    tasks_completed integer,
    tasks_skipped integer,
    completion_rate numeric,
    reply_rate numeric,
    conversion_rate numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH base AS (
    SELECT c.id, c.name
    FROM public.cadences c
    WHERE _cadence_id IS NULL OR c.id = _cadence_id
  ),
  enrollments AS (
    SELECT
      pc.cadence_id,
      COUNT(*)::INT AS total,
      COUNT(*) FILTER (WHERE pc.status = 'active')::INT AS active,
      COUNT(*) FILTER (WHERE pc.status = 'paused')::INT AS paused,
      COUNT(*) FILTER (WHERE pc.status = 'completed')::INT AS completed,
      COUNT(*) FILTER (WHERE pc.status = 'cancelled')::INT AS cancelled,
      COUNT(*) FILTER (WHERE pc.paused_reason LIKE 'response_detected%')::INT AS auto_paused
    FROM public.prospect_cadences pc
    WHERE pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  ),
  tasks AS (
    SELECT
      pc.cadence_id,
      COUNT(ct.*)::INT AS total_t,
      COUNT(ct.*) FILTER (WHERE ct.status = 'completed')::INT AS completed_t,
      COUNT(ct.*) FILTER (WHERE ct.status = 'skipped')::INT AS skipped_t
    FROM public.cadence_tasks ct
    JOIN public.prospect_cadences pc ON pc.id = ct.prospect_cadence_id
    WHERE pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  ),
  responses AS (
    SELECT
      pc.cadence_id,
      COUNT(DISTINCT pc.sale_id)::INT AS replied
    FROM public.prospect_cadences pc
    JOIN public.channel_interactions ci ON ci.deal_id = pc.sale_id
    WHERE ci.direction = 'inbound'
      AND ci.created_at >= pc.started_at
      AND pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  ),
  conversions AS (
    SELECT
      pc.cadence_id,
      COUNT(DISTINCT pc.sale_id)::INT AS converted
    FROM public.prospect_cadences pc
    JOIN public.sales s ON s.id = pc.sale_id
    WHERE s.deal_status = 'completed'
      AND pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  )
  SELECT
    b.id,
    b.name,
    COALESCE(e.total, 0),
    COALESCE(e.active, 0),
    COALESCE(e.paused, 0),
    COALESCE(e.completed, 0),
    COALESCE(e.cancelled, 0),
    COALESCE(e.auto_paused, 0),
    COALESCE(t.total_t, 0),
    COALESCE(t.completed_t, 0),
    COALESCE(t.skipped_t, 0),
    CASE WHEN COALESCE(t.total_t, 0) > 0
      THEN ROUND((t.completed_t::NUMERIC / t.total_t::NUMERIC) * 100, 1)
      ELSE 0 END,
    CASE WHEN COALESCE(e.total, 0) > 0
      THEN ROUND((COALESCE(r.replied, 0)::NUMERIC / e.total::NUMERIC) * 100, 1)
      ELSE 0 END,
    CASE WHEN COALESCE(e.total, 0) > 0
      THEN ROUND((COALESCE(cv.converted, 0)::NUMERIC / e.total::NUMERIC) * 100, 1)
      ELSE 0 END
  FROM base b
  LEFT JOIN enrollments e ON e.cadence_id = b.id
  LEFT JOIN tasks t ON t.cadence_id = b.id
  LEFT JOIN responses r ON r.cadence_id = b.id
  LEFT JOIN conversions cv ON cv.cadence_id = b.id
  ORDER BY COALESCE(e.total, 0) DESC;
END;
$function$;

-- ============================================================================
-- 5. get_ab_test_results — conversão por variante de cadência
--    Consumida por src/hooks/cadences/useABTests.ts
--    pc.status continua sendo status de cadência; só `sales` muda.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_ab_test_results(_ab_test_id uuid)
RETURNS TABLE(
    variant text,
    cadence_name text,
    enrolled integer,
    completed integer,
    replied integer,
    converted integer,
    reply_rate numeric,
    conversion_rate numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH test AS (
    SELECT id, variant_a_id, variant_b_id FROM public.cadence_ab_tests WHERE id = _ab_test_id
  ),
  base AS (
    SELECT 'a'::TEXT AS variant, (SELECT variant_a_id FROM test) AS cad_id
    UNION ALL
    SELECT 'b'::TEXT AS variant, (SELECT variant_b_id FROM test) AS cad_id
  ),
  stats AS (
    SELECT
      a.variant,
      COUNT(DISTINCT pc.id)::INT AS enrolled,
      COUNT(DISTINCT pc.id) FILTER (WHERE pc.status = 'completed')::INT AS completed,
      COUNT(DISTINCT ci.deal_id)::INT AS replied,
      COUNT(DISTINCT s.id) FILTER (WHERE s.deal_status = 'completed')::INT AS converted
    FROM public.cadence_ab_assignments a
    JOIN public.prospect_cadences pc ON pc.id = a.prospect_cadence_id
    LEFT JOIN public.channel_interactions ci ON ci.deal_id = pc.sale_id AND ci.direction = 'inbound' AND ci.created_at >= pc.started_at
    LEFT JOIN public.sales s ON s.id = pc.sale_id
    WHERE a.ab_test_id = _ab_test_id
    GROUP BY a.variant
  )
  SELECT
    b.variant,
    c.name,
    COALESCE(s.enrolled, 0),
    COALESCE(s.completed, 0),
    COALESCE(s.replied, 0),
    COALESCE(s.converted, 0),
    CASE WHEN COALESCE(s.enrolled, 0) > 0
      THEN ROUND((COALESCE(s.replied, 0)::NUMERIC / s.enrolled::NUMERIC) * 100, 1)
      ELSE 0 END,
    CASE WHEN COALESCE(s.enrolled, 0) > 0
      THEN ROUND((COALESCE(s.converted, 0)::NUMERIC / s.enrolled::NUMERIC) * 100, 1)
      ELSE 0 END
  FROM base b
  LEFT JOIN public.cadences c ON c.id = b.cad_id
  LEFT JOIN stats s ON s.variant = b.variant
  ORDER BY b.variant;
END;
$function$;

-- ============================================================================
-- 6. reconcile_forecast_accuracy — realizado x previsto
--    Gravava 0 em actual_realized_value, zerando a acurácia do forecast.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.reconcile_forecast_accuracy(_days integer DEFAULT 30)
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
    v_target_date DATE := CURRENT_DATE - (_days || ' days')::interval;
BEGIN
    -- Atualiza os snapshots antigos com o valor real realizado no periodo
    UPDATE public.forecast_snapshots fs
    SET actual_realized_value = (
        SELECT COALESCE(SUM(amount), 0)
        FROM public.sales
        WHERE deal_status = 'completed'
        AND created_at BETWEEN fs.snapshot_date AND (fs.snapshot_date + (fs.horizon_days || ' days')::interval)
    )
    WHERE fs.snapshot_date = v_target_date;

    -- Insere na tabela de precisao
    INSERT INTO public.forecast_accuracy (period_start, period_end, forecasted_value, actual_value, deviation_pct)
    SELECT
        snapshot_date,
        (snapshot_date + (horizon_days || ' days')::interval),
        realistic_value,
        actual_realized_value,
        CASE WHEN realistic_value > 0 THEN ABS(actual_realized_value - realistic_value) / realistic_value * 100 ELSE 0 END
    FROM public.forecast_snapshots
    WHERE snapshot_date = v_target_date;
END;
$function$;

-- ============================================================================
-- 7. Índice para os filtros por deal_status + janela de data
--    O índice existente idx_sales_status_is_first_sale cobre a coluna crua.
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_sales_deal_status_created_at
    ON public.sales (deal_status, created_at);
