-- O benchmark historico (get_historical_benchmark) para de somar venda de teste.
--
-- CAUSA
-- A funcao soma `amount` e conta linhas de public.sales com `deal_status =
-- 'completed'`, mas nao filtra `eh_teste`. Em producao as 551 vendas fechadas
-- estao TODAS marcadas eh_teste (R$ 3.738.842,84) e existem so 4 vendas reais
-- na tabela. Ou seja: o benchmark e o dashboard que o consome mostram o
-- crescimento de um periodo de ensaio contra outro.
--
-- E o mesmo furo corrigido nas views bi_abc_* (#1987) e nas cinco funcoes de
-- BI (#1992). Essa ficou de fora das duas.
--
-- Consumidor: src/hooks/analytics/useHistoricalBenchmark.ts:90
--   supabase.rpc('get_historical_benchmark', args)
--
-- Nenhuma assinatura muda, nenhuma linha de negocio e alterada: a funcao so
-- passa a enxergar o que ja estava la, sem as vendas de teste.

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
    AND deal_status = 'completed'
    AND NOT eh_teste;

    -- Previous Period
    SELECT COALESCE(SUM(amount), 0), COUNT(*)
    INTO previous_period_revenue, previous_period_deals
    FROM public.sales
    WHERE (p_salesperson_id IS NULL OR salesperson_id = p_salesperson_id)
    AND created_at BETWEEN p_prev_start AND p_prev_end
    AND deal_status = 'completed'
    AND NOT eh_teste;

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

GRANT EXECUTE ON FUNCTION public.get_historical_benchmark(uuid, timestamp with time zone, timestamp with time zone) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_historical_benchmark(uuid, timestamp with time zone, timestamp with time zone) TO service_role;
