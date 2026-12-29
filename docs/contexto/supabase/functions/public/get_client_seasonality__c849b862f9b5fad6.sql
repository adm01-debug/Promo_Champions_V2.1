CREATE OR REPLACE FUNCTION public.get_client_seasonality(_client_id uuid, _months integer DEFAULT 24)
 RETURNS TABLE(year double precision, month double precision, quotes_count bigint, total_revenue numeric, avg_ticket numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        EXTRACT(YEAR FROM q.created_at)::double precision as year,
        EXTRACT(MONTH FROM q.created_at)::double precision as month,
        COUNT(q.id)::BIGINT as quotes_count,
        SUM(q.total_value)::NUMERIC as total_revenue,
        AVG(q.total_value)::NUMERIC as avg_ticket
    FROM private.quotes_visiveis q
    WHERE q.client_id = _client_id
    AND q.created_at >= NOW() - (_months || ' months')::INTERVAL
    GROUP BY 1, 2
    ORDER BY 1 DESC, 2 DESC;
END;
$function$
