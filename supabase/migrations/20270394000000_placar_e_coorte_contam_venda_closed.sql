-- Coorte, batalha e aposta passam a contar toda venda ganha.
--
-- `sales.deal_status` é gerada a partir de `status`: 'completed' cobre 'completed',
-- 'won' e 'closed'. Estas quatro funções filtravam `status` e perdiam venda ganha:
--   private.compute_cohort_retention        só 'completed' (relatório de coorte vazio)
--   public.sync_battle_score                'won' e 'completed' (sem 'closed')
--   private.handle_performance_update       idem (apostas, pelo gatilho)
--   private.update_performance_bet_progress idem (apostas, pela rotina)
--
-- Corpos copiados de produção (pg_get_functiondef); muda só o filtro de status.
-- `CREATE OR REPLACE` preserva dono, grants e comentários. Sem backfill: não havia
-- batalha em andamento nem aposta ativa quando a mudança foi escrita.

CREATE OR REPLACE FUNCTION private.compute_cohort_retention(_cohort_id uuid, _periods integer DEFAULT 12)
 RETURNS TABLE(cohort_period text, period_offset integer, customers integer, retention_pct numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _c RECORD;
  _trunc TEXT;
BEGIN
  SELECT * INTO _c FROM public.cohort_analyses
    WHERE id = _cohort_id AND (owner_id = auth.uid() OR is_admin_or_manager(auth.uid()));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cohort não encontrado ou sem permissão';
  END IF;

  _trunc := CASE _c.period_type
    WHEN 'week' THEN 'week'
    WHEN 'quarter' THEN 'quarter'
    ELSE 'month'
  END;

  RETURN QUERY EXECUTE format($f$
    WITH cohorts AS (
      SELECT
        client_name,
        date_trunc(%L, MIN(created_at)) AS first_period
      FROM private.sales_visiveis
      WHERE deal_status = 'completed'
      GROUP BY client_name
    ),
    activity AS (
      SELECT
        c.first_period,
        date_trunc(%L, s.created_at) AS active_period,
        s.client_name
      FROM cohorts c
      JOIN private.sales_visiveis s ON s.client_name = c.client_name
      WHERE s.deal_status = 'completed'
    ),
    cohort_size AS (
      SELECT first_period, COUNT(DISTINCT client_name)::INT AS total
      FROM cohorts GROUP BY first_period
    )
    SELECT
      to_char(a.first_period, 'YYYY-MM-DD') AS cohort_period,
      EXTRACT(epoch FROM (a.active_period - a.first_period))::INT / CASE %L WHEN 'week' THEN 604800 WHEN 'quarter' THEN 7776000 ELSE 2592000 END AS period_offset,
      COUNT(DISTINCT a.client_name)::INT AS customers,
      ROUND(100.0 * COUNT(DISTINCT a.client_name)::NUMERIC / NULLIF(cs.total,0), 1) AS retention_pct
    FROM activity a
    JOIN cohort_size cs ON cs.first_period = a.first_period
    WHERE a.first_period >= now() - ($1 * INTERVAL '1 month')
    GROUP BY a.first_period, a.active_period, cs.total
    ORDER BY a.first_period DESC, period_offset ASC
  $f$, _trunc, _trunc, _trunc) USING _periods;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_battle_score()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE v_battle_id UUID; v_metric TEXT; v_score NUMERIC; BEGIN FOR v_battle_id, v_metric IN SELECT b.id, b.metric FROM public.sales_battles b JOIN public.battle_participants p ON p.battle_id = b.id WHERE b.status = 'active' AND p.salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND (b.starts_at <= NOW() AND b.ends_at >= NOW()) LOOP v_score := 0; IF v_metric = 'revenue' THEN SELECT COALESCE(SUM(amount), 0) INTO v_score FROM private.sales_reais WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND deal_status = 'completed' AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); ELSIF v_metric = 'deals' THEN SELECT COUNT(*) INTO v_score FROM private.sales_reais WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND deal_status = 'completed' AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); ELSIF v_metric = 'calls' THEN SELECT COUNT(*) INTO v_score FROM public.activities WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND activity_type = 'call' AND deleted_at IS NULL AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); ELSIF v_metric = 'meetings' THEN SELECT COUNT(*) INTO v_score FROM public.activities WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND activity_type = 'meeting' AND deleted_at IS NULL AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); END IF; UPDATE public.battle_participants SET current_score = v_score WHERE battle_id = v_battle_id AND salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id); END LOOP; RETURN NEW; END; $function$;

CREATE OR REPLACE FUNCTION private.handle_performance_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_bet RECORD;
    v_xp_change INTEGER;
BEGIN
    -- Only process active bets for the salesperson involved
    FOR v_bet IN 
        SELECT * FROM public.performance_bets 
        WHERE status = 'active' 
        AND salesperson_id = NEW.salesperson_id
    LOOP
        -- Calculate current progress for this specific bet
        IF v_bet.bet_type = 'deals' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM private.sales_reais 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND deal_status = 'completed';
              
        ELSIF v_bet.bet_type = 'revenue' THEN
            SELECT COALESCE(SUM(amount), 0) INTO v_bet.current_value 
            FROM private.sales_reais 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND deal_status = 'completed';
              
        ELSIF v_bet.bet_type = 'calls' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM public.activities 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND activity_type = 'call'
              AND deleted_at IS NULL;
              
        ELSIF v_bet.bet_type = 'meetings' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM public.activities 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND activity_type = 'meeting'
              AND deleted_at IS NULL;
              
        ELSIF v_bet.bet_type = 'activities' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM public.activities 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND deleted_at IS NULL;
        END IF;

        -- Update the current value and check status
        IF v_bet.current_value >= v_bet.target_value THEN
            -- Bet Won
            v_xp_change := (v_bet.xp_wagered * v_bet.xp_multiplier)::INTEGER;
            
            UPDATE public.performance_bets 
            SET current_value = v_bet.current_value,
                status = 'won', 
                resolved_at = now(),
                updated_at = now()
            WHERE id = v_bet.id;
            
            -- Award XP (xp_history → trigger sync_total_xp atualiza salesperson_xp)
            INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
            VALUES (v_bet.salesperson_id, v_xp_change, 'bet_won', v_bet.id::text, 'Vitória em Aposta: ' || COALESCE(v_bet.description, ''));
        ELSE
            UPDATE public.performance_bets 
            SET current_value = v_bet.current_value,
                updated_at = now()
            WHERE id = v_bet.id;
        END IF;
    END LOOP;
    
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.update_performance_bet_progress()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    bet_record RECORD;
    progress_val NUMERIC;
    xp_change INTEGER;
BEGIN
    FOR bet_record IN 
        SELECT * FROM public.performance_bets 
        WHERE status = 'active'
    LOOP
        progress_val := 0;
        
        -- Calculate progress based on bet type
        IF bet_record.bet_type = 'deals' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM private.sales_reais 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND deal_status = 'completed';
              
        ELSIF bet_record.bet_type = 'revenue' THEN
            SELECT COALESCE(SUM(amount), 0) INTO progress_val 
            FROM private.sales_reais 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND deal_status = 'completed';
              
        ELSIF bet_record.bet_type = 'calls' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM public.activities 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND activity_type = 'call'
              AND deleted_at IS NULL;
              
        ELSIF bet_record.bet_type = 'meetings' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM public.activities 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND activity_type = 'meeting'
              AND deleted_at IS NULL;
              
        ELSIF bet_record.bet_type = 'activities' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM public.activities 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND deleted_at IS NULL;
        END IF;

        -- Update the current value
        UPDATE public.performance_bets 
        SET current_value = progress_val,
            updated_at = now()
        WHERE id = bet_record.id;
        
        -- Check if target reached (WON)
        IF progress_val >= bet_record.target_value THEN
            UPDATE public.performance_bets 
            SET status = 'won', resolved_at = now() 
            WHERE id = bet_record.id;
            
            xp_change := (bet_record.xp_wagered * bet_record.xp_multiplier)::INTEGER;
            
            -- Award XP (xp_history → trigger sync_total_xp atualiza salesperson_xp; não somar aqui de novo)
            INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
            VALUES (bet_record.salesperson_id, xp_change, 'bet_won', bet_record.id, 'Ganhou aposta: ' || bet_record.description);
            
        -- Check if expired (LOST)
        ELSIF now() > bet_record.ends_at THEN
            UPDATE public.performance_bets 
            SET status = 'lost', resolved_at = now() 
            WHERE id = bet_record.id;
            
            UPDATE public.salesperson_xp 
            SET total_xp = GREATEST(0, total_xp - bet_record.xp_wagered),
                updated_at = now()
            WHERE salesperson_id = bet_record.salesperson_id;
        END IF;
    END LOOP;
END;
$function$;
