-- Check-in diario da Race Arena: recompensa de XP por marco de sequencia.
--
-- HOJE (lido em register_race_daily_checkin, 2026-12-09)
--   O check-in grava a linha em race_user_daily_checkins e devolve streak + delta de posicao,
--   mas reward_granted nunca e usado (sempre false) e nenhum XP e concedido.
--   XP no sistema entra por INSERT em public.xp_history (o trigger sync_total_xp soma em
--   salesperson_xp); o cliente nao tem policy de escrita ali, por isso a concessao fica
--   dentro desta funcao SECURITY DEFINER.
--
-- REGRA NOVA (precisa bater com src/hooks/race/checkinStreak.ts, MARCOS_DO_CHECKIN)
--   Marcos de sequencia: 3 dias = 10 XP, 7 = 30, 14 = 75, 30 = 200.
--   Concede 1x por dia/season: so no primeiro check-in do dia (already_checked_in = false)
--   e so se a linha ainda estiver com reward_granted = false (idempotente sob chamada repetida).
--   O XP vai para o vendedor do PROPRIO usuario logado (get_current_salesperson_id()), nunca
--   para o _salesperson_id recebido do cliente.
--   Retorno ganha reward_xp (XP concedido nesta chamada; 0 se nenhum).
--
-- O resto da funcao e identico a versao em producao. Idempotente (OR REPLACE).

CREATE OR REPLACE FUNCTION public.register_race_daily_checkin(_season_id uuid, _salesperson_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  today_br DATE := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  yesterday_br DATE := today_br - INTERVAL '1 day';
  prev_streak INTEGER := 0;
  new_streak INTEGER := 1;
  today_snap RECORD;
  prev_snap RECORD;
  result JSONB;
  already_checked_in BOOLEAN;
  v_reward_xp INTEGER := 0;
  v_granted BOOLEAN := false;
  v_my_sp UUID;
BEGIN
  PERFORM private.snapshot_race_daily(_season_id);

  SELECT EXISTS (
    SELECT 1 FROM public.race_user_daily_checkins
    WHERE user_id = auth.uid() AND season_id = _season_id AND checkin_date = today_br
  ) INTO already_checked_in;

  SELECT streak_days INTO prev_streak
  FROM public.race_user_daily_checkins
  WHERE user_id = auth.uid() AND season_id = _season_id AND checkin_date = yesterday_br
  LIMIT 1;

  IF prev_streak IS NULL THEN prev_streak := 0; END IF;
  new_streak := prev_streak + 1;

  INSERT INTO public.race_user_daily_checkins (user_id, season_id, streak_days)
  VALUES (auth.uid(), _season_id, new_streak)
  ON CONFLICT (user_id, season_id, checkin_date) DO UPDATE SET streak_days = EXCLUDED.streak_days;

  -- Recompensa por marco de sequencia (ver cabecalho).
  IF NOT already_checked_in THEN
    v_reward_xp := CASE new_streak WHEN 3 THEN 10 WHEN 7 THEN 30 WHEN 14 THEN 75 WHEN 30 THEN 200 ELSE 0 END;
    v_my_sp := public.get_current_salesperson_id();
    IF v_reward_xp > 0 AND v_my_sp IS NOT NULL THEN
      UPDATE public.race_user_daily_checkins
         SET reward_granted = true
       WHERE user_id = auth.uid() AND season_id = _season_id AND checkin_date = today_br
         AND reward_granted = false
      RETURNING true INTO v_granted;

      IF v_granted THEN
        INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
        VALUES (v_my_sp, v_reward_xp, 'race_checkin_streak', _season_id::text,
                'Check-in diario da Arena: ' || new_streak || ' dias seguidos');
      ELSE
        v_reward_xp := 0;
      END IF;
    ELSE
      v_reward_xp := 0;
    END IF;
  END IF;

  SELECT * INTO today_snap FROM public.race_daily_snapshots
  WHERE season_id = _season_id AND salesperson_id = _salesperson_id AND snapshot_date = today_br
  LIMIT 1;

  SELECT * INTO prev_snap FROM public.race_daily_snapshots
  WHERE season_id = _season_id AND salesperson_id = _salesperson_id AND snapshot_date < today_br
  ORDER BY snapshot_date DESC
  LIMIT 1;

  result := jsonb_build_object(
    'already_checked_in_today', already_checked_in,
    'streak_days', new_streak,
    'previous_streak', prev_streak,
    'reward_xp', v_reward_xp,
    'today', CASE WHEN today_snap IS NOT NULL THEN jsonb_build_object(
      'rank', today_snap.rank,
      'progress', today_snap.progress,
      'total_sales', today_snap.total_sales,
      'deals_count', today_snap.deals_count
    ) ELSE NULL END,
    'previous', CASE WHEN prev_snap IS NOT NULL THEN jsonb_build_object(
      'date', prev_snap.snapshot_date,
      'rank', prev_snap.rank,
      'progress', prev_snap.progress,
      'total_sales', prev_snap.total_sales,
      'deals_count', prev_snap.deals_count
    ) ELSE NULL END,
    'delta', CASE WHEN today_snap IS NOT NULL AND prev_snap IS NOT NULL THEN jsonb_build_object(
      'rank', prev_snap.rank - today_snap.rank,
      'progress', today_snap.progress - prev_snap.progress,
      'total_sales', today_snap.total_sales - prev_snap.total_sales,
      'deals_count', today_snap.deals_count - prev_snap.deals_count
    ) ELSE NULL END
  );

  RETURN result;
END;
$function$;
