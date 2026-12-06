CREATE OR REPLACE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_territory_id UUID;
    v_top_salesperson_id UUID;
    v_top_revenue NUMERIC;
    v_top_deals INTEGER;
    v_current_owner_id UUID;
BEGIN
    -- Venda sem território não conquista nada.
    IF NEW.territory_id IS NULL THEN
        RETURN NEW;
    END IF;

    v_territory_id := NEW.territory_id;

    -- Atualiza os totais do território
    UPDATE public.territories
    SET total_revenue = total_revenue + NEW.amount,
        total_deals = total_deals + 1,
        updated_at = now()
    WHERE id = v_territory_id
    RETURNING current_owner_id INTO v_current_owner_id;

    -- Vendedor com a maior receita ganha no território. `deal_status` cobre
    -- completed/won/closed; `status` cru deixava as vendas `closed` de fora.
    SELECT salesperson_id, revenue, deals
      INTO v_top_salesperson_id, v_top_revenue, v_top_deals
    FROM (
        SELECT salesperson_id,
               SUM(amount) AS revenue,
               COUNT(*)::INTEGER AS deals
        FROM public.sales
        WHERE territory_id = v_territory_id
          AND deal_status = 'completed'::public.deal_status
        GROUP BY salesperson_id
        ORDER BY revenue DESC
        LIMIT 1
    ) sub;

    -- Só registra quando o dono muda de fato
    IF v_top_salesperson_id IS NOT NULL AND (v_current_owner_id IS NULL OR v_top_salesperson_id <> v_current_owner_id) THEN
        UPDATE public.territories
        SET current_owner_id = v_top_salesperson_id,
            conquered_at = now()
        WHERE id = v_territory_id;

        INSERT INTO public.territory_history (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
        VALUES (v_territory_id, v_top_salesperson_id, COALESCE(v_top_revenue, 0), COALESCE(v_top_deals, 0), now());
    END IF;

    RETURN NEW;
END;
$function$
