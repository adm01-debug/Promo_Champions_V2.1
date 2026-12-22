CREATE OR REPLACE FUNCTION private.settle_performance_bets()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_bet RECORD;
BEGIN
    FOR v_bet IN
        SELECT * FROM public.performance_bets
        WHERE status = 'active' AND (current_value >= target_value OR ends_at < NOW())
        FOR UPDATE
    LOOP
        IF v_bet.current_value >= v_bet.target_value THEN
            UPDATE public.performance_bets
            SET status = 'won', resolved_at = NOW()
            WHERE id = v_bet.id;

            INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
            VALUES (
                v_bet.salesperson_id,
                ROUND(v_bet.xp_wagered * v_bet.xp_multiplier)::INTEGER,
                'bet_won',
                v_bet.id::text,
                'Ganhou aposta: ' || COALESCE(v_bet.description, v_bet.bet_type)
            );
        ELSE
            UPDATE public.performance_bets
            SET status = 'lost', resolved_at = NOW()
            WHERE id = v_bet.id;

            INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
            VALUES (
                v_bet.salesperson_id,
                -v_bet.xp_wagered,
                'bet_lost',
                v_bet.id::text,
                'Perdeu aposta: ' || COALESCE(v_bet.description, v_bet.bet_type)
            );
        END IF;
    END LOOP;
END;
$function$
