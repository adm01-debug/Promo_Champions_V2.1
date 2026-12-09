-- Apostas de performance: liquidacao pelo admin e correcao de private.settle_performance_bets.
--
-- CAUSA (lida no codigo, 2026-12-09)
--   private.settle_performance_bets() grava XP em public.xp_transactions, tabela que NAO
--   existe (o XP vive em public.xp_history; ver 20261112140200_activities_soft_delete_apostas_placar.sql).
--   Qualquer aposta ganha ou vencida faria a funcao falhar. Alem disso o schema private
--   nao e exposto pela API, entao nenhuma tela chega nela.
--
-- CONSERTO
--   (1) private.settle_performance_bets() passa a creditar/debitar via xp_history, mesmo criterio
--       de private.update_performance_bet_progress(): ganhar = xp_wagered * xp_multiplier
--       (source_type 'bet_won'); perder (vencida sem bater a meta) = -xp_wagered ('bet_lost').
--       O trigger sync_total_xp soma xp_amount em salesperson_xp (1x, sem tocar a tabela a mao).
--   (2) public.admin_settle_performance_bets(): porta de entrada para a tela. SECURITY DEFINER
--       porque o schema private so concede USAGE a service_role; guarda has_role(admin) logo
--       na primeira linha, search_path fixo, sem EXECUTE para anon/public. Devolve
--       {won, lost} com o que foi liquidado nesta chamada.
-- Idempotente (OR REPLACE). Nao apaga dado.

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
$function$;

CREATE OR REPLACE FUNCTION public.admin_settle_performance_bets()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_start timestamptz := now();
    v_won integer;
    v_lost integer;
BEGIN
    IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
        RAISE EXCEPTION 'Apenas admin pode liquidar apostas' USING ERRCODE = '42501';
    END IF;

    PERFORM private.settle_performance_bets();

    -- now() e fixo na transacao: resolved_at = v_start identifica o que esta chamada liquidou.
    SELECT count(*) FILTER (WHERE status = 'won'),
           count(*) FILTER (WHERE status = 'lost')
      INTO v_won, v_lost
      FROM public.performance_bets
     WHERE resolved_at >= v_start;

    RETURN jsonb_build_object('won', COALESCE(v_won, 0), 'lost', COALESCE(v_lost, 0));
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_settle_performance_bets() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_settle_performance_bets() TO authenticated, service_role;
