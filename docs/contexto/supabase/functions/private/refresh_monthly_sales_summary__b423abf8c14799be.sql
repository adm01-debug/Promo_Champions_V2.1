CREATE OR REPLACE FUNCTION private.refresh_monthly_sales_summary(p_month text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Bug pré-existente: o INSERT...SELECT abaixo retorna zero linhas quando
    -- o mês ficou sem vendas (DELETE da última venda ou UPDATE cross-month),
    -- então o resumo velho nunca era limpo — linha fantasma permanente.
    IF NOT EXISTS (
        SELECT 1 FROM public.sales
        WHERE to_char(created_at, 'YYYY-MM') = p_month
    ) THEN
        DELETE FROM public.monthly_sales_summary WHERE month = p_month;
        RETURN;
    END IF;

    INSERT INTO public.monthly_sales_summary (month, revenue, deals, won_deals, lost_deals, demo_revenue, demo_deals, demo_won_deals, demo_lost_deals, updated_at)
    SELECT
        to_char(created_at, 'YYYY-MM') as month,
        COALESCE(SUM(amount) FILTER (WHERE NOT eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed'))), 0)::NUMERIC as revenue,
        COUNT(*) FILTER (WHERE NOT eh_teste)::INT as deals,
        COUNT(*) FILTER (WHERE NOT eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed')))::INT as won_deals,
        COUNT(*) FILTER (WHERE NOT eh_teste AND (deal_status::text IN ('lost', 'cancelled') OR status IN ('lost', 'cancelled')))::INT as lost_deals,
        COALESCE(SUM(amount) FILTER (WHERE eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed'))), 0)::NUMERIC as demo_revenue,
        COUNT(*) FILTER (WHERE eh_teste)::INT as demo_deals,
        COUNT(*) FILTER (WHERE eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed')))::INT as demo_won_deals,
        COUNT(*) FILTER (WHERE eh_teste AND (deal_status::text IN ('lost', 'cancelled') OR status IN ('lost', 'cancelled')))::INT as demo_lost_deals,
        now()
    FROM public.sales
    WHERE to_char(created_at, 'YYYY-MM') = p_month
    GROUP BY 1
    ON CONFLICT (month) DO UPDATE
    SET revenue = EXCLUDED.revenue,
        deals = EXCLUDED.deals,
        won_deals = EXCLUDED.won_deals,
        lost_deals = EXCLUDED.lost_deals,
        demo_revenue = EXCLUDED.demo_revenue,
        demo_deals = EXCLUDED.demo_deals,
        demo_won_deals = EXCLUDED.demo_won_deals,
        demo_lost_deals = EXCLUDED.demo_lost_deals,
        updated_at = EXCLUDED.updated_at;
END;
$function$
