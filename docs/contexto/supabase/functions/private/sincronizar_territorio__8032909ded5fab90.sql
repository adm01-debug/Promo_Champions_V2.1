CREATE OR REPLACE FUNCTION private.sincronizar_territorio(p_territory_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_top_salesperson_id UUID;
    v_top_revenue NUMERIC;
    v_top_deals INTEGER;
    v_current_owner_id UUID;
BEGIN
    IF p_territory_id IS NULL THEN
        RETURN;
    END IF;

    SELECT salesperson_id, revenue, deals
      INTO v_top_salesperson_id, v_top_revenue, v_top_deals
    FROM (
        SELECT s.salesperson_id,
               SUM(s.amount) AS revenue,
               COUNT(*)::INTEGER AS deals
          FROM private.sales_reais s
         WHERE s.territory_id = p_territory_id
           AND s.deal_status = 'completed'::public.deal_status
           AND s.salesperson_id IS NOT NULL
         GROUP BY s.salesperson_id
         ORDER BY revenue DESC
         LIMIT 1
    ) sub;

    SELECT current_owner_id INTO v_current_owner_id
      FROM public.territories
     WHERE id = p_territory_id;

    UPDATE public.territories
       SET total_revenue = COALESCE((
             SELECT SUM(s.amount) FROM private.sales_reais s
              WHERE s.territory_id = p_territory_id
                AND s.deal_status = 'completed'::public.deal_status), 0),
           total_deals = COALESCE((
             SELECT COUNT(*) FROM private.sales_reais s
              WHERE s.territory_id = p_territory_id
                AND s.deal_status = 'completed'::public.deal_status), 0),
           updated_at = now()
     WHERE id = p_territory_id;

    -- Sem venda de verdade, o territorio fica sem dono.
    IF v_top_salesperson_id IS NULL AND v_current_owner_id IS NOT NULL THEN
        UPDATE public.territories SET current_owner_id = NULL, conquered_at = NULL WHERE id = p_territory_id;
        UPDATE public.territory_history SET lost_at = now() WHERE territory_id = p_territory_id AND lost_at IS NULL;
    END IF;

    IF v_top_salesperson_id IS NOT NULL
       AND v_top_salesperson_id IS DISTINCT FROM v_current_owner_id THEN
        UPDATE public.territories
           SET current_owner_id = v_top_salesperson_id,
               conquered_at = now()
         WHERE id = p_territory_id;

        INSERT INTO public.territory_history
          (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
        VALUES (p_territory_id, v_top_salesperson_id, COALESCE(v_top_revenue, 0),
                COALESCE(v_top_deals, 0), now());
    END IF;
END;
$function$
