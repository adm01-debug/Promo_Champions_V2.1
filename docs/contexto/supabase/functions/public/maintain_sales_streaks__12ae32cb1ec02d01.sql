CREATE OR REPLACE FUNCTION public.maintain_sales_streaks()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_last_date DATE;
    v_current_streak INTEGER;
BEGIN
    SELECT last_sale_date, current_streak INTO v_last_date, v_current_streak
    FROM public.sales_streaks
    WHERE salesperson_id = NEW.salesperson_id;

    IF NOT FOUND THEN
        INSERT INTO public.sales_streaks (salesperson_id, current_streak, longest_streak, last_sale_date)
        VALUES (NEW.salesperson_id, 1, 1, CURRENT_DATE);
    ELSE
        IF v_last_date = CURRENT_DATE - 1 THEN
            UPDATE public.sales_streaks
            SET current_streak = current_streak + 1,
                last_sale_date = CURRENT_DATE,
                longest_streak = GREATEST(longest_streak, current_streak + 1)
            WHERE salesperson_id = NEW.salesperson_id
              AND last_sale_date = CURRENT_DATE - 1
            RETURNING current_streak INTO v_current_streak;

            IF v_current_streak % 7 = 0 THEN
                PERFORM private.creditar_giro(
                    NEW.salesperson_id,
                    'sequencia',
                    NEW.salesperson_id::text || ':' || to_char(CURRENT_DATE, 'YYYY-MM-DD'),
                    1
                );
            END IF;
        ELSIF v_last_date = CURRENT_DATE THEN
            NULL; -- already logged today, nothing to change
        ELSE
            UPDATE public.sales_streaks
            SET current_streak = 1,
                last_sale_date = CURRENT_DATE
            WHERE salesperson_id = NEW.salesperson_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$function$
