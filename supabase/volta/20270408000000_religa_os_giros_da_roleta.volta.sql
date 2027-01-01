-- Desfaz a 20270408000000: a venda ganha, a sequencia de 7 dias e a batalha
-- voltam a nao creditar giro nem XP. Nao mexe em dado: os saldos ficam e a
-- tabela private.giros_creditados tambem, para reaplicar sem creditar em dobro.
BEGIN;

DROP TRIGGER IF EXISTS tr_premia_venda_criada_como_ganha ON public.sales;
DROP FUNCTION IF EXISTS private.premiar_venda_criada_como_ganha();
DROP TRIGGER IF EXISTS tr_premia_vencedor_batalha ON public.sales_battles;
DROP FUNCTION IF EXISTS private.premiar_vencedor_da_batalha();

CREATE OR REPLACE FUNCTION public.auto_victory_post()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF TG_TABLE_NAME = 'sales' THEN
        IF NEW.deal_status = 'completed' AND NEW.amount >= 5000 THEN
            INSERT INTO public.victory_feed (salesperson_id, title, description, value, event_type)
            VALUES (
                NEW.salesperson_id,
                'Fechamento Épico! 🚀',
                'Selou um deal de ' || NEW.product_name || ' para ' || NEW.client_name,
                NEW.amount,
                'sale'
            );
            -- NOTE: salespeople.available_spins does not exist in this schema;
            -- prize-wheel-spin reward is disabled here until that reward
            -- mechanism is (re)wired to an actual column/table.
        END IF;
    ELSIF TG_TABLE_NAME = 'sales_battles' THEN
        IF NEW.status = 'completed' AND NEW.winner_id IS NOT NULL THEN
            INSERT INTO public.victory_feed (salesperson_id, title, description, event_type)
            VALUES (
                NEW.winner_id,
                'Campeão da Arena! 🏆',
                'Venceu a batalha: ' || NEW.title,
                'achievement'
            );
            -- NOTE: salespeople.xp / available_spins do not exist in this schema;
            -- XP + spin reward is disabled here until that reward mechanism is
            -- (re)wired to an actual column/table (e.g. xp_transactions, as
            -- private.handle_performance_update already does for bets).
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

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
            WHERE salesperson_id = NEW.salesperson_id;
            -- NOTE: salespeople.available_spins does not exist in this schema;
            -- the 7-day-streak spin reward is disabled here until that reward
            -- mechanism is (re)wired to an actual column/table.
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
$function$;

DROP FUNCTION IF EXISTS private.creditar_giro(uuid, text, text, integer);

COMMIT;
